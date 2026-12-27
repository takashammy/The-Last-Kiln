import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getEffectiveRoutePiracy,
  getRoutePartnerNode,
  isRouteUsableByPlayer,
  type MapNodeState,
  type NodeId,
  type TradeRouteId,
  type TradeRouteState,
} from '@last-kiln/sim';
import { useGameStore } from '../store/gameStore';

const ROUTE_COLORS: Record<string, string> = {
  copper: '#D47B47',
  tin: '#D8E3E1',
  grain: '#E4BA5E',
  timber: '#A87C4F',
  silver: '#D6CFC0',
  bronze: '#C79948',
};

type HoveredTarget =
  | { kind: 'node'; id: NodeId }
  | { kind: 'route'; id: TradeRouteId }
  | null;

function evalQuadBezier(
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  t: number,
): { x: number; y: number } {
  const u = 1 - t;
  return {
    x: u * u * x0 + 2 * u * t * cx + t * t * x1,
    y: u * u * y0 + 2 * u * t * cy + t * t * y1,
  };
}

export function ReliefMapCanvas({ interactive = true }: { interactive?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const game = useGameStore((s) => s.game);
  const selectedRouteId = useGameStore((s) => s.selectedRouteId);
  const highlightedNodes = useGameStore((s) => s.highlightedNodes);
  const archivistClarity = useGameStore((s) => s.archivistClarity);
  const setSelectedRoute = useGameStore((s) => s.setSelectedRoute);

  const [hovered, setHovered] = useState<HoveredTarget>(null);
  const [motionPaused, setMotionPaused] = useState(false);

  const literacyTier = game.pillars.literacy.tier;
  const routes = Object.values(game.routes);
  const nodes = Object.values(game.nodes);

  // Determine directly adjacent nodes for Tier 2/1 fog-of-war visibility
  const adjacentNodeIds = useMemo(() => {
    const set = new Set<NodeId>([game.homeNode]);
    for (const r of Object.values(game.routes)) {
      const partner = getRoutePartnerNode(r, game.homeNode);
      if (partner) set.add(partner);
    }
    return set;
  }, [game.homeNode, game.routes]);

  // Escape dismisses hovered/focused inspection tooltip cleanly (WCAG 1.4.13)
  useEffect(() => {
    if (!hovered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHovered(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hovered]);

  // Lightweight Canvas 2D drifting ash embers + burning-city smoke + Tier 1 beacon glow
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion =
      motionPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const W = 1000;
    const H = 560;
    canvas.width = W;
    canvas.height = H;

    const particleCount = Math.min(54, 14 + Math.floor(game.globalCollapseIndex * 0.45));
    const particles = Array.from({ length: particleCount }, (_, i) => ({
      x: (i * 97) % W,
      y: (i * 53) % H,
      r: 1.1 + (i % 3) * 0.65,
      vx: -0.22 - (i % 4) * 0.08,
      vy: -0.15 - (i % 3) * 0.09,
      ember: i % 3 === 0,
    }));

    const burningNodes = Object.values(game.nodes).filter(
      (n) => n.status === 'fallen' || n.status === 'besieged',
    );

    let rafId = 0;
    let tick = 0;

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      tick += 1;

      // Smoke & fire halos over fallen / besieged kingdoms
      for (const n of burningNodes) {
        const pulse = reduceMotion ? 1 : 1 + Math.sin(tick * 0.04 + n.x) * 0.09;
        const grad = ctx.createRadialGradient(n.x, n.y - 6, 4, n.x, n.y - 12, 50 * pulse);
        if (n.status === 'fallen') {
          grad.addColorStop(0, 'rgba(32, 20, 15, 0.72)');
          grad.addColorStop(0.55, 'rgba(181, 74, 40, 0.28)');
          grad.addColorStop(1, 'rgba(32, 20, 15, 0)');
        } else {
          grad.addColorStop(0, 'rgba(232, 128, 56, 0.48)');
          grad.addColorStop(1, 'rgba(232, 128, 56, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(n.x, n.y - 10, 50 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // Drifting bronze-age kiln ash & glowing embers
      for (const p of particles) {
        if (!reduceMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -10) p.x = W + 10;
          if (p.y < -10) p.y = H + 10;
        }
        ctx.fillStyle = p.ember
          ? 'rgba(232, 146, 56, 0.5)'
          : 'rgba(243, 237, 224, 0.24)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduceMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [game.globalCollapseIndex, game.nodes, motionPaused]);

  const handleNodeSelect = (nodeId: NodeId) => {
    if (!interactive || nodeId === game.homeNode) return;
    const connecting = routes.find(
      (r) =>
        isRouteUsableByPlayer(game, r) &&
        ((r.from === game.homeNode && r.to === nodeId) ||
          (r.to === game.homeNode && r.from === nodeId)),
    );
    if (connecting) {
      setSelectedRoute(connecting.id);
    }
  };

  // Build hover/focus brass inspection content degraded by Literacy Tier
  const hoveredNode: MapNodeState | null =
    hovered?.kind === 'node' ? game.nodes[hovered.id] : null;
  const hoveredRoute: TradeRouteState | null =
    hovered?.kind === 'route' ? game.routes[hovered.id] : null;
  const showFog = literacyTier <= 2 && !archivistClarity;

  return (
    <div className="relief-map-frame" data-motion-paused={motionPaused}>
      <svg
        className="relief-map-svg"
        viewBox="0 0 1000 560"
        role="img"
        aria-label="Eastern Mediterranean Late Bronze Age Relief Map showing kingdoms, inlaid copper-tin trade routes, in-transit ships, and Sea Peoples waves"
      >
        <defs>
          <linearGradient id="sea-patina" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#285952" />
            <stop offset="60%" stopColor="#1e4942" />
            <stop offset="100%" stopColor="#183a35" />
          </linearGradient>
          <linearGradient id="limestone-land" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E4D7BE" />
            <stop offset="55%" stopColor="#D3C1A1" />
            <stop offset="100%" stopColor="#BEAA85" />
          </linearGradient>
          <radialGradient id="fog-veil" cx="62%" cy="52%" r="64%">
            <stop offset="35%" stopColor="rgba(42, 26, 18, 0)" />
            <stop offset="78%" stopColor={literacyTier === 1 ? 'rgba(34, 20, 14, 0.56)' : 'rgba(54, 42, 30, 0.34)'} />
            <stop offset="100%" stopColor={literacyTier === 1 ? 'rgba(26, 14, 9, 0.82)' : 'rgba(42, 32, 22, 0.54)'} />
          </radialGradient>
          <filter id="relief-shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#132623" floodOpacity="0.55" />
          </filter>
        </defs>

        {/* Oxidized Verdigris Mediterranean Sea Basin */}
        <rect x="0" y="0" width="1000" height="560" fill="url(#sea-patina)" />

        {/* Subtle Engraved Bathymetry / Rhumb Lines */}
        <g stroke="rgba(234, 226, 209, 0.08)" strokeWidth="1" fill="none">
          <circle cx="525" cy="330" r="130" strokeDasharray="4 6" />
          <circle cx="525" cy="330" r="245" strokeDasharray="4 8" />
          <line x1="0" y1="330" x2="1000" y2="330" />
          <line x1="525" y1="0" x2="525" y2="560" />
        </g>

        {/* Embossed Limestone Landmasses */}
        <g fill="url(#limestone-land)" stroke="#8F7A59" strokeWidth="2" filter="url(#relief-shadow)">
          <path d="M0 110 L140 120 L215 170 L205 245 L175 295 L110 285 L70 330 L0 310 Z" />
          <path d="M185 372 Q255 362 325 376 Q315 398 250 396 Q190 396 185 372 Z" />
          <path d="M290 0 L1000 0 L1000 560 L725 560 L708 455 L692 385 L682 308 L652 248 L560 228 L440 232 L345 205 L295 140 Z" />
          <path d="M486 335 Q518 312 566 318 L586 306 L562 344 Q520 356 486 335 Z" />
          <path d="M0 560 L0 475 L245 480 L430 492 L495 478 L565 495 L645 500 L685 560 Z" />
        </g>

        {/* Engraved Mountain Contours & Rivers */}
        <g stroke="rgba(92, 81, 69, 0.28)" strokeWidth="1.2" fill="none">
          <path d="M360 155 Q460 135 585 175 Q685 160 795 125" strokeDasharray="6 4" />
          <path d="M430 95 Q525 75 635 102" />
          <path d="M745 250 Q730 330 742 420" strokeDasharray="4 4" />
          <path d="M790 60 Q785 140 815 210 Q865 280 945 350" stroke="#2F6A60" strokeWidth="2.4" opacity="0.6" />
          <path d="M510 560 L510 492 M510 520 L482 486 M510 520 L542 490" stroke="#2F6A60" strokeWidth="3" opacity="0.7" />
        </g>

        {/* Inlaid Metallic Trade Artery Threads */}
        {routes.map((route) => {
          const from = game.nodes[route.from];
          const to = game.nodes[route.to];
          const usable = isRouteUsableByPlayer(game, route);
          const isSelected = selectedRouteId === route.id;
          const isHovered = hovered?.kind === 'route' && hovered.id === route.id;
          const isSnapped = route.status === 'snapped';
          const hasOrder = Boolean(route.order);
          const color = isSnapped
            ? '#3E6B62'
            : ROUTE_COLORS[route.primaryResource] ?? '#C79948';
          const d = `M ${from.x} ${from.y} Q ${route.curveX} ${route.curveY} ${to.x} ${to.y}`;
          const mid = evalQuadBezier(from.x, from.y, route.curveX, route.curveY, to.x, to.y, 0.5);
          const piracyPct = Math.round(getEffectiveRoutePiracy(game, route) * 100);

          return (
            <g key={route.id}>
              {/* Wide hit target for pointer hover & click */}
              <path
                d={d}
                fill="none"
                stroke="transparent"
                strokeWidth="22"
                style={{ cursor: interactive && usable ? 'pointer' : 'help' }}
                onMouseEnter={() => setHovered({ kind: 'route', id: route.id })}
                onMouseLeave={() => setHovered(null)}
                onClick={() => {
                  if (interactive && usable) setSelectedRoute(route.id);
                }}
              />

              {/* Base inlaid metallic wire */}
              <path
                d={d}
                fill="none"
                stroke={color}
                strokeWidth={isSelected || isHovered ? 5 : hasOrder ? 4 : isSnapped ? 2 : 2.8}
                strokeDasharray={isSnapped ? '5 8' : route.kind === 'sea' ? 'none' : '8 4'}
                opacity={isSnapped ? 0.5 : usable ? 0.96 : 0.45}
                style={{ pointerEvents: 'none' }}
              />

              {/* Animated shimmer pulse along active/ordered trade threads */}
              {!isSnapped && (hasOrder || isSelected || usable) && (
                <path
                  d={d}
                  fill="none"
                  stroke="#FFF7E3"
                  strokeWidth={hasOrder ? 2.4 : 1.4}
                  strokeDasharray="6 18"
                  className={hasOrder ? 'trade-flow-pulse-fast' : 'trade-flow-pulse'}
                  opacity={hasOrder ? 0.9 : 0.42}
                  style={{ pointerEvents: 'none' }}
                />
              )}

              {/* Midpoint interactive badge */}
              {usable && interactive && (
                <g
                  transform={`translate(${mid.x}, ${mid.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${route.label}: ${hasOrder ? 'Order staged' : `${piracyPct}% piracy risk`}. Select route.`}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setHovered({ kind: 'route', id: route.id })}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered({ kind: 'route', id: route.id })}
                  onBlur={() => setHovered(null)}
                  onClick={() => setSelectedRoute(route.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setSelectedRoute(route.id);
                    if (e.key === ' ') e.preventDefault();
                  }}
                  onKeyUp={(e) => {
                    if (e.key === ' ') setSelectedRoute(route.id);
                  }}
                >
                  <rect
                    x="-28"
                    y="-12"
                    width="56"
                    height="24"
                    rx="3"
                    fill={isSelected ? '#1B1714' : hasOrder ? '#B54A28' : '#F3EDE0'}
                    stroke={isSelected || isHovered ? '#E7D1A0' : '#A6772E'}
                    strokeWidth={isHovered ? 2 : 1.4}
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill={isSelected || hasOrder ? '#F3EDE0' : '#1B1714'}
                    fontSize="9.5"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight="600"
                  >
                    {hasOrder
                      ? route.order!.mode === 'aid'
                        ? 'AID'
                        : route.order!.receiveResource?.slice(0, 3).toUpperCase()
                      : literacyTier >= 3 || archivistClarity
                        ? `${piracyPct}%`
                        : route.escortAssigned > 0
                          ? 'ESC'
                          : 'LANE'}
                  </text>
                  {route.escortAssigned > 0 && (
                    <>
                      <circle cx="24" cy="-10" r="6" fill="#28466E" stroke="#F3EDE0" strokeWidth="1" />
                      <text x="24" y="-7" textAnchor="middle" fill="#F3EDE0" fontSize="8" fontWeight="700">
                        {route.escortAssigned}
                      </text>
                    </>
                  )}
                </g>
              )}
            </g>
          );
        })}

        {/* In-Transit Cargo Packet Markers Moving Along Trade Routes */}
        {game.inTransit.map((ship, idx) => {
          const r = game.routes[ship.routeId];
          if (!r) return null;
          const origin = game.nodes[ship.from];
          const dest = game.nodes[ship.to];
          const remaining = Math.max(0, ship.arrivesOnTurn - game.turn);
          const progress = Math.min(0.84, Math.max(0.24, 1 - remaining / Math.max(1, r.transitTurns + 1)));
          const pt = evalQuadBezier(origin.x, origin.y, r.curveX, r.curveY, dest.x, dest.y, progress);
          return (
            <g key={ship.id} transform={`translate(${pt.x}, ${pt.y - idx * 3})`} style={{ pointerEvents: 'none' }}>
              <circle cx="0" cy="0" r="5.5" fill="#E89238" stroke="#1B1714" strokeWidth="1.4" />
              <circle cx="0" cy="0" r="2.2" fill="#FFF7E3" />
            </g>
          );
        })}

        {/* Incoming Sea Peoples Wave Markers */}
        {game.seaPeoplesWaves.map((wave, idx) => {
          const target = game.nodes[wave.targetNode];
          const wx = Math.max(95, Math.min(395, target.x - 245 - idx * 55));
          const wy = Math.min(435, Math.max(255, target.y + 92 + idx * 32));
          const turnsAway = Math.max(0, wave.arrivesOnTurn - game.turn);
          return (
            <g key={wave.id} transform={`translate(${wx}, ${wy})`}>
              <line
                x1="0"
                y1="0"
                x2={target.x - wx}
                y2={target.y - wy}
                stroke="#D9683A"
                strokeWidth="1.6"
                strokeDasharray="4 4"
                opacity="0.82"
              />
              <polygon
                points="0,-13 13,10 -13,10"
                fill="#8E2420"
                stroke="#F3EDE0"
                strokeWidth="1.5"
              />
              <text
                x="0"
                y="6"
                textAnchor="middle"
                fill="#F3EDE0"
                fontSize="9"
                fontWeight="700"
                fontFamily="Cinzel, serif"
              >
                !
              </text>
              <rect x="-48" y="13" width="96" height="17" rx="2" fill="rgba(27,23,20,0.9)" />
              <text
                x="0"
                y="24.5"
                textAnchor="middle"
                fill="#E89238"
                fontSize="8.5"
                fontFamily="IBM Plex Mono, monospace"
              >
                {literacyTier === 1 && !archivistClarity
                  ? `${wave.group.toUpperCase()} (NEAR)`
                  : `${wave.group.toUpperCase()} (${turnsAway === 0 ? 'NOW' : `T+${turnsAway}`})`}
              </text>
            </g>
          );
        })}

        {/* Kingdom & City Engraved Medallions */}
        {nodes.map((node: MapNodeState) => {
          const isHighlighted = highlightedNodes.includes(node.id);
          const isHovered = hovered?.kind === 'node' && hovered.id === node.id;
          const isFallen = node.status === 'fallen';
          const isFogged = showFog && !adjacentNodeIds.has(node.id);
          const fill = node.isPlayer
            ? '#B54A28'
            : isFallen
              ? '#2A221D'
              : node.status === 'besieged'
                ? '#8E2420'
                : node.status === 'strained'
                  ? '#A6772E'
                  : '#2F6A60';

          return (
            <g
              key={node.id}
              transform={`translate(${node.x}, ${node.y})`}
              role={interactive && !node.isPlayer ? 'button' : undefined}
              tabIndex={interactive && !node.isPlayer ? 0 : undefined}
              aria-label={`${node.name}: ${isFogged ? 'obscured by archive decay fog' : node.status}`}
              style={{ cursor: interactive && !node.isPlayer ? 'pointer' : 'default', opacity: isFogged ? 0.56 : 1 }}
              onMouseEnter={() => setHovered({ kind: 'node', id: node.id })}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered({ kind: 'node', id: node.id })}
              onBlur={() => setHovered(null)}
              onClick={() => handleNodeSelect(node.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleNodeSelect(node.id);
                if (e.key === ' ') e.preventDefault();
              }}
              onKeyUp={(e) => {
                if (e.key === ' ') handleNodeSelect(node.id);
              }}
            >
              {(isHighlighted || isHovered) && (
                <circle
                  cx="0"
                  cy="0"
                  r="25"
                  fill="none"
                  stroke="#E89238"
                  strokeWidth="2.8"
                  strokeDasharray="5 3"
                />
              )}
              <circle
                cx="0"
                cy="0"
                r={node.isPlayer ? 16 : 12.5}
                fill={fill}
                stroke={node.isPlayer ? '#F3EDE0' : '#1B1714'}
                strokeWidth={node.isPlayer ? 2.5 : 1.8}
              />
              {node.isPlayer && <circle cx="0" cy="0" r="6" fill="#E7D1A0" />}
              {isFallen && <path d="M-5 -5 L5 5 M5 -5 L-5 5" stroke="#D9683A" strokeWidth="2.2" />}

              <rect
                x="-54"
                y={node.isPlayer ? 20 : 16}
                width="108"
                height="20"
                rx="2"
                fill="rgba(27, 23, 20, 0.88)"
                stroke={isHighlighted || isHovered ? '#E89238' : 'rgba(199, 153, 72, 0.5)'}
                strokeWidth="1"
              />
              <text
                x="0"
                y={node.isPlayer ? 33 : 29}
                textAnchor="middle"
                fill={isFallen ? '#C87B52' : '#F3EDE0'}
                fontSize="10"
                fontFamily="Cinzel, Georgia, serif"
                fontWeight="700"
              >
                {node.name}
              </text>

              {!node.isPlayer && (
                <text
                  x="0"
                  y="-24"
                  textAnchor="middle"
                  fill={isFallen ? '#D9683A' : '#F3EDE0'}
                  fontSize="8.5"
                  fontFamily="IBM Plex Mono, monospace"
                  style={{ paintOrder: 'stroke', stroke: '#1B1714', strokeWidth: 3 }}
                >
                  {isFogged
                    ? 'FOG / UNKNOWN'
                    : isFallen
                      ? 'ASH / FALLEN'
                      : literacyTier >= 3 || archivistClarity
                        ? `${node.status.toUpperCase()} (${node.stability}%)`
                        : node.status === 'besieged'
                          ? 'SMOKE'
                          : 'BEACON'}
                </text>
              )}
            </g>
          );
        })}

        {/* Diegetic Literacy Tier 2 / Tier 1 Fog-of-War & Limestone Crack Veil */}
        {showFog && (
          <g style={{ pointerEvents: 'none' }}>
            <rect x="0" y="0" width="1000" height="560" fill="url(#fog-veil)" />
            <path
              d="M0 140 L185 178 L250 132 L345 204 M710 0 L682 145 L745 215 M880 560 L820 410 L875 340"
              stroke="#241611"
              strokeWidth={literacyTier === 1 ? '2.2' : '1.3'}
              fill="none"
              opacity={literacyTier === 1 ? 0.65 : 0.35}
              strokeDasharray="6 3"
            />
          </g>
        )}

        {/* Map Compass & Cartouche */}
        <g transform="translate(18, 18)">
          <rect width="248" height="44" rx="2" fill="rgba(27, 23, 20, 0.84)" stroke="#A6772E" strokeWidth="1" />
          <text x="12" y="19" fill="#E7D1A0" fontSize="11" fontFamily="Cinzel, serif" fontWeight="700" letterSpacing="1.2">
            EASTERN MEDITERRANEAN
          </text>
          <text x="12" y="34" fill="#CFC1A7" fontSize="9" fontFamily="IBM Plex Mono, monospace">
            {game.turn >= game.seedProfile.tinCollapseTurn
              ? 'EASTERN TIN CARAVANS SEVERED'
              : showFog
                ? `ARCHIVE FOG (TIER ${literacyTier}) • ${game.yearBce} BCE`
                : `INLAID RELIEF • ${game.yearBce} BCE`}
          </text>
        </g>
      </svg>

      <canvas ref={canvasRef} className="ash-canvas" aria-hidden="true" />

      {/* Interactive Brass Inspection Tooltip Card (Hoverable & Esc-Dismissible) */}
      {(hoveredNode || hoveredRoute) && (
        <div
          className="map-inspect-card"
          role="tooltip"
          style={
            hoveredNode && hoveredNode.x > 700
              ? { insetInlineEnd: 'auto', insetInlineStart: '12px', insetBlockStart: '70px' }
              : undefined
          }
          onMouseLeave={() => setHovered(null)}
        >
          {hoveredNode && (
            <>
              <div className="decree-kicker" style={{ color: '#E89238' }}>
                {hoveredNode.region.toUpperCase()}
              </div>
              <strong className="display-font" style={{ fontSize: '0.92rem', color: '#F3EDE0' }}>
                {hoveredNode.name} — {hoveredNode.title}
              </strong>
              {showFog && !adjacentNodeIds.has(hoveredNode.id) ? (
                <p style={{ fontSize: '0.78rem', color: '#DDD2BC', marginBlockStart: '4px' }}>
                  Archive scribal links severed. Only distant coastal smoke or sailor rumor reaches the throne.
                </p>
              ) : (
                <div style={{ fontSize: '0.76rem', color: '#DDD2BC', marginBlockStart: '4px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <div>
                    Status: <strong>{hoveredNode.status.toUpperCase()}</strong>
                    {(literacyTier >= 3 || archivistClarity) && ` • Stability ${hoveredNode.stability}% • Trust ${hoveredNode.trust}%`}
                  </div>
                  <div>
                    Exports: <strong>{hoveredNode.exports.join(', ').toUpperCase()}</strong> • Needs:{' '}
                    {hoveredNode.needs.join(', ')}
                  </div>
                  {interactive && !hoveredNode.isPlayer && (
                    <div style={{ color: '#E7D1A0', fontStyle: 'italic' }}>
                      Click medallion to open connecting trade artery
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {hoveredRoute && (
            <>
              <div className="decree-kicker" style={{ color: '#E89238' }}>
                {hoveredRoute.kind === 'sea' ? 'MARITIME LANE' : 'OVERLAND CARAVAN'} • {hoveredRoute.status.toUpperCase()}
              </div>
              <strong className="display-font" style={{ fontSize: '0.92rem', color: '#F3EDE0' }}>
                {hoveredRoute.label}
              </strong>
              <div style={{ fontSize: '0.76rem', color: '#DDD2BC', marginBlockStart: '4px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <div>
                  Primary Cargo: <strong>{hoveredRoute.primaryResource.toUpperCase()}</strong> • Transit:{' '}
                  {hoveredRoute.transitTurns} Season{hoveredRoute.transitTurns > 1 ? 's' : ''}
                </div>
                <div>
                  {literacyTier >= 3 || archivistClarity
                    ? `Piracy / Bandit Attrition: ${Math.round(getEffectiveRoutePiracy(game, hoveredRoute) * 100)}% • Escorts: ${hoveredRoute.escortAssigned}`
                    : `Escorts Assigned: ${hoveredRoute.escortAssigned} • Exact piracy unrecorded`}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      <div className="map-legend">
        <span>
          <strong>Inlaid Threads:</strong> Copper (Orange) • Tin (Silver) • Grain (Gold) • Snapped (Verdigris)
        </span>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
          <span className="tabular">
            In Transit: <strong>{game.inTransit.length}</strong>
          </span>
          {interactive && (
            <button
              type="button"
              className="btn-subtle"
              style={{ minBlockSize: '24px', padding: '2px 8px', fontSize: '0.7rem' }}
              onClick={() => setMotionPaused((p) => !p)}
            >
              {motionPaused ? 'Resume Ash' : 'Pause Ash'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
