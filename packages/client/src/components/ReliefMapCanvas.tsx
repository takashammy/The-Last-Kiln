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
import {
  getCitySprite,
  getUnitSprite,
  hasDedicatedMapBackdrop,
} from '../assets/assetManifest';
import {
  buildProjectedRoutePath,
  evalQuadBezier,
  getSlabTrapezoidCorners,
  MAP_HEIGHT,
  MAP_WIDTH,
  projectMapPoint,
  projectPolygonPoints,
} from '../lib/mapProjection25D';
import { useGameStore } from '../store/gameStore';

const ROUTE_COLORS: Record<string, string> = {
  copper: '#D47B47',
  tin: '#D8E3E1',
  grain: '#E4BA5E',
  timber: '#A87C4F',
  silver: '#D6CFC0',
  bronze: '#C79948',
};

// Procedural sandstone landmass polygons in logical 1000 x 560 coordinates
const LAND_POLYGONS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  // Greece / Peloponnese
  [
    [0, 110], [140, 120], [215, 170], [205, 245], [175, 295], [110, 285], [70, 330], [0, 310],
  ],
  // Crete
  [
    [185, 372], [255, 365], [325, 376], [315, 396], [250, 395], [190, 394],
  ],
  // Anatolia, Levant & Mesopotamia
  [
    [290, 0], [1000, 0], [1000, 560], [725, 560], [708, 455], [692, 385],
    [682, 308], [652, 248], [560, 228], [440, 232], [345, 205], [295, 140],
  ],
  // Alashiya (Cyprus)
  [
    [486, 335], [518, 316], [566, 318], [586, 306], [562, 344], [520, 353],
  ],
  // Egypt & North Africa
  [
    [0, 560], [0, 475], [245, 480], [430, 492], [495, 478], [565, 495], [645, 500], [685, 560],
  ],
];

const MOUNTAIN_LINES: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[360, 155], [460, 142], [585, 175], [685, 160], [795, 125]],
  [[430, 95], [525, 80], [635, 102]],
  [[745, 250], [735, 330], [742, 420]],
];

const RIVER_LINES: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[790, 60], [788, 140], [815, 210], [865, 280], [945, 350]],
  [[510, 560], [510, 492]],
  [[510, 520], [482, 486]],
  [[510, 520], [542, 490]],
];

type HoveredTarget =
  | { kind: 'node'; id: NodeId }
  | { kind: 'route'; id: TradeRouteId }
  | null;

export function ReliefMapCanvas({ interactive = true }: { interactive?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const game = useGameStore((s) => s.game);
  const selectedRouteId = useGameStore((s) => s.selectedRouteId);
  const highlightedNodes = useGameStore((s) => s.highlightedNodes);
  const archivistClarity = useGameStore((s) => s.archivistClarity);
  const setSelectedRoute = useGameStore((s) => s.setSelectedRoute);

  const [hovered, setHovered] = useState<HoveredTarget>(null);
  const [motionPaused, setMotionPaused] = useState(false);
  const [tilted25D, setTilted25D] = useState(interactive);

  const isTilted = interactive && tilted25D;
  const dedicatedMapBackdrop = hasDedicatedMapBackdrop();
  const slab = useMemo(() => getSlabTrapezoidCorners(isTilted), [isTilted]);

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

  // Lightweight Canvas 2D drifting ash embers + projected burning-city smoke halos
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion =
      motionPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    canvas.width = MAP_WIDTH;
    canvas.height = MAP_HEIGHT;

    const particleCount = Math.min(54, 14 + Math.floor(game.globalCollapseIndex * 0.45));
    const particles = Array.from({ length: particleCount }, (_, i) => ({
      x: (i * 97) % MAP_WIDTH,
      y: (i * 53) % MAP_HEIGHT,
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
      ctx.clearRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
      tick += 1;

      // Smoke & fire halos projected pixel-exact onto tilted or flat city coordinates
      for (const n of burningNodes) {
        const pt = projectMapPoint(n.x, n.y, isTilted);
        const pulse = reduceMotion ? 1 : 1 + Math.sin(tick * 0.04 + n.x) * 0.09;
        const radius = 50 * pt.scale * pulse;
        const grad = ctx.createRadialGradient(pt.x, pt.y - 6, 4, pt.x, pt.y - 12, radius);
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
        ctx.arc(pt.x, pt.y - 10, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Drifting bronze-age kiln ash & glowing embers
      for (const p of particles) {
        if (!reduceMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -10) p.x = MAP_WIDTH + 10;
          if (p.y < -10) p.y = MAP_HEIGHT + 10;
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
  }, [game.globalCollapseIndex, game.nodes, motionPaused, isTilted]);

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

  const hoveredNode: MapNodeState | null =
    hovered?.kind === 'node' ? game.nodes[hovered.id] : null;
  const hoveredRoute: TradeRouteState | null =
    hovered?.kind === 'route' ? game.routes[hovered.id] : null;
  const showFog = literacyTier <= 2 && !archivistClarity;
  const compassSprite = getUnitSprite('compass_rose');

  return (
    <div
      className="relief-map-frame"
      data-motion-paused={motionPaused}
      data-tilted-25d={isTilted}
    >
      <svg
        className="relief-map-svg"
        viewBox="0 0 1000 560"
        role="img"
        aria-label="Eastern Mediterranean Late Bronze Age Relief Map showing kingdoms, inlaid copper-tin trade routes, in-transit ships, and Sea Peoples waves"
      >
        <defs>
          <linearGradient id="tabletop-recess" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B2E22" />
            <stop offset="100%" stopColor="#241B14" />
          </linearGradient>
          <linearGradient id="slab-front-bevel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9C8461" />
            <stop offset="50%" stopColor="#C8B28E" />
            <stop offset="100%" stopColor="#7C6547" />
          </linearGradient>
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
            <feDropShadow dx="1" dy="4" stdDeviation="3.5" floodColor="#132623" floodOpacity="0.58" />
          </filter>
          <clipPath id="map-slab-clip">
            <polygon points={slab.polygonPoints} />
          </clipPath>
        </defs>

        {/* Dark Recessed Museum Table Surround when 14° Diorama Tilt is active */}
        {isTilted && (
          <>
            <rect x="0" y="0" width="1000" height="560" fill="url(#tabletop-recess)" />
            {/* Cast shadow underneath the beveled limestone slab */}
            <polygon
              points={`${slab.bl.x + 8},${slab.bl.y + 18} ${slab.br.x + 4},${slab.br.y + 18} ${slab.br.x - 4},${slab.br.y + 26} ${slab.bl.x + 12},${slab.bl.y + 26}`}
              fill="rgba(10, 7, 5, 0.55)"
            />
            {/* Sculpted front sandstone thickness bevel */}
            <polygon
              points={slab.frontBevelPoints}
              fill="url(#slab-front-bevel)"
              stroke="#5A4630"
              strokeWidth="1.5"
            />
          </>
        )}

        {/* Clipped Relief Slab Surface */}
        <g clipPath="url(#map-slab-clip)">
          {dedicatedMapBackdrop ? (
            (() => {
              const slabW = slab.br.x - slab.bl.x;
              const slabH = slab.bl.y - slab.tl.y;
              return (
                <image
                  href={dedicatedMapBackdrop}
                  x={slab.bl.x - slabW * 0.16}
                  y={slab.tl.y - slabH * 0.36}
                  width={slabW * 1.32}
                  height={slabH * 1.56}
                  preserveAspectRatio="none"
                />
              );
            })()
          ) : (
            <>
              {/* Oxidized Verdigris Mediterranean Sea Basin */}
              <polygon points={slab.polygonPoints} fill="url(#sea-patina)" />

              {/* Subtle Engraved Bathymetry / Rhumb Lines */}
              <g stroke="rgba(234, 226, 209, 0.08)" strokeWidth="1" fill="none">
                {(() => {
                  const center = projectMapPoint(525, 330, isTilted);
                  return (
                    <>
                      <ellipse cx={center.x} cy={center.y} rx={130 * center.scale} ry={115 * center.scale} strokeDasharray="4 6" />
                      <ellipse cx={center.x} cy={center.y} rx={245 * center.scale} ry={215 * center.scale} strokeDasharray="4 8" />
                    </>
                  );
                })()}
              </g>

              {/* Embossed Limestone Landmasses projected cleanly onto slab */}
              <g fill="url(#limestone-land)" stroke="#8F7A59" strokeWidth="2" filter="url(#relief-shadow)">
                {LAND_POLYGONS.map((poly, idx) => (
                  <polygon key={idx} points={projectPolygonPoints(poly, isTilted)} />
                ))}
              </g>

              {/* Engraved Mountain Contours & Rivers */}
              <g stroke="rgba(92, 81, 69, 0.3)" strokeWidth="1.2" fill="none">
                {MOUNTAIN_LINES.map((line, idx) => (
                  <polyline
                    key={`m-${idx}`}
                    points={projectPolygonPoints(line, isTilted)}
                    strokeDasharray="6 4"
                  />
                ))}
                {RIVER_LINES.map((line, idx) => (
                  <polyline
                    key={`r-${idx}`}
                    points={projectPolygonPoints(line, isTilted)}
                    stroke="#2F6A60"
                    strokeWidth={idx === 0 ? 2.4 : 3}
                    opacity="0.65"
                  />
                ))}
              </g>
            </>
          )}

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
            const d = buildProjectedRoutePath(
              from.x,
              from.y,
              route.curveX,
              route.curveY,
              to.x,
              to.y,
              isTilted,
            );
            const midRaw = evalQuadBezier(from.x, from.y, route.curveX, route.curveY, to.x, to.y, 0.5);
            const mid = projectMapPoint(midRaw.x, midRaw.y, isTilted);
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

                {/* Recessed shadow groove beneath metal wire */}
                <path
                  d={d}
                  fill="none"
                  stroke="rgba(19, 28, 26, 0.45)"
                  strokeWidth={isSelected || isHovered ? 7 : 4.5}
                  transform="translate(1.5, 2)"
                  style={{ pointerEvents: 'none' }}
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
                    transform={`translate(${mid.x}, ${mid.y}) scale(${mid.scale})`}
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

          {/* In-Transit Cargo Packet / Unit Tokens Moving Along Trade Routes */}
          {game.inTransit.map((ship, idx) => {
            const r = game.routes[ship.routeId];
            if (!r) return null;
            const origin = game.nodes[ship.from];
            const dest = game.nodes[ship.to];
            const remaining = Math.max(0, ship.arrivesOnTurn - game.turn);
            const progress = Math.min(0.84, Math.max(0.24, 1 - remaining / Math.max(1, r.transitTurns + 1)));
            const ptRaw = evalQuadBezier(origin.x, origin.y, r.curveX, r.curveY, dest.x, dest.y, progress);
            const pt = projectMapPoint(ptRaw.x, ptRaw.y - idx * 3, isTilted);
            const unitSprite = getUnitSprite(r.kind === 'sea' ? 'merchant_barge' : 'tin_caravan');

            return (
              <g
                key={ship.id}
                transform={`translate(${pt.x}, ${pt.y}) scale(${pt.scale})`}
                style={{ pointerEvents: 'none' }}
              >
                <ellipse cx="2" cy="5" rx="9" ry="4" fill="rgba(16, 12, 9, 0.45)" />
                {unitSprite ? (
                  <image href={unitSprite} x="-18" y="-22" width="36" height="36" />
                ) : (
                  <>
                    <circle cx="0" cy="0" r="6" fill="#E89238" stroke="#1B1714" strokeWidth="1.5" />
                    <circle cx="0" cy="0" r="2.3" fill="#FFF7E3" />
                  </>
                )}
              </g>
            );
          })}

          {/* Incoming Sea Peoples Wave Markers */}
          {game.seaPeoplesWaves.map((wave, idx) => {
            const target = game.nodes[wave.targetNode];
            const wxRaw = Math.max(95, Math.min(395, target.x - 245 - idx * 55));
            const wyRaw = Math.min(435, Math.max(255, target.y + 92 + idx * 32));
            const wPt = projectMapPoint(wxRaw, wyRaw, isTilted);
            const tPt = projectMapPoint(target.x, target.y, isTilted);
            const turnsAway = Math.max(0, wave.arrivesOnTurn - game.turn);
            const raiderSprite = getUnitSprite(`raider_${wave.group}`);

            return (
              <g key={wave.id} transform={`translate(${wPt.x}, ${wPt.y})`}>
                <line
                  x1="0"
                  y1="0"
                  x2={tPt.x - wPt.x}
                  y2={tPt.y - wPt.y}
                  stroke="#D9683A"
                  strokeWidth="1.6"
                  strokeDasharray="4 4"
                  opacity="0.82"
                />
                <ellipse cx="3" cy="9" rx={14 * wPt.scale} ry={6 * wPt.scale} fill="rgba(15, 10, 8, 0.5)" />
                {raiderSprite ? (
                  <image
                    href={raiderSprite}
                    x={-22 * wPt.scale}
                    y={-28 * wPt.scale}
                    width={44 * wPt.scale}
                    height={44 * wPt.scale}
                  />
                ) : (
                  <>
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
                  </>
                )}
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

          {/* Kingdom & City Miniatures (Auto-Upgrades to 2.5D Sprites When Ingested!) */}
          {nodes.map((node: MapNodeState) => {
            const pt = projectMapPoint(node.x, node.y, isTilted);
            const isHighlighted = highlightedNodes.includes(node.id);
            const isHovered = hovered?.kind === 'node' && hovered.id === node.id;
            const isFallen = node.status === 'fallen';
            const isFogged = showFog && !adjacentNodeIds.has(node.id);
            const citySprite = getCitySprite(node.id, node.status);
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
                transform={`translate(${pt.x}, ${pt.y}) scale(${pt.scale})`}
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
                {/* 45-degree contact shadow anchoring miniature onto the limestone slab */}
                <ellipse
                  cx="3"
                  cy={citySprite ? 8 : 6}
                  rx={node.isPlayer ? 22 : 17}
                  ry={node.isPlayer ? 9 : 7}
                  fill="rgba(18, 14, 10, 0.48)"
                />

                {(isHighlighted || isHovered) && (
                  <circle
                    cx="0"
                    cy="0"
                    r="26"
                    fill="none"
                    stroke="#E89238"
                    strokeWidth="2.8"
                    strokeDasharray="5 3"
                  />
                )}

                {citySprite ? (
                  <image href={citySprite} x="-32" y="-42" width="64" height="64" />
                ) : (
                  <>
                    {/* Sculpted 2.5D stone pedestal + royal medallion fallback */}
                    <ellipse cx="0" cy="4" rx={node.isPlayer ? 17 : 13.5} ry={node.isPlayer ? 10 : 8} fill="#7B674B" stroke="#1B1714" strokeWidth="1.4" />
                    <circle
                      cx="0"
                      cy="-2"
                      r={node.isPlayer ? 15.5 : 12}
                      fill={fill}
                      stroke={node.isPlayer ? '#F3EDE0' : '#1B1714'}
                      strokeWidth={node.isPlayer ? 2.4 : 1.8}
                    />
                    {node.isPlayer && <circle cx="0" cy="-2" r="5.5" fill="#E7D1A0" />}
                    {isFallen && <path d="M-5 -7 L5 3 M5 -7 L-5 3" stroke="#D9683A" strokeWidth="2.2" />}
                  </>
                )}

                <rect
                  x="-54"
                  y={node.isPlayer ? 19 : 15}
                  width="108"
                  height="20"
                  rx="2"
                  fill="rgba(27, 23, 20, 0.9)"
                  stroke={isHighlighted || isHovered ? '#E89238' : 'rgba(199, 153, 72, 0.55)'}
                  strokeWidth="1"
                />
                <text
                  x="0"
                  y={node.isPlayer ? 32 : 28}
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
                    y={citySprite ? -48 : -29}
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

          {/* Optional Ingested Compass Rose Ornament */}
          {compassSprite && (
            <image href={compassSprite} x="24" y="425" width="90" height="90" opacity="0.82" style={{ pointerEvents: 'none' }} />
          )}

          {/* Diegetic Literacy Tier 2 / Tier 1 Fog-of-War & Limestone Crack Veil */}
          {showFog && (
            <g style={{ pointerEvents: 'none' }}>
              <polygon points={slab.polygonPoints} fill="url(#fog-veil)" />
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
        </g>

        {/* Outer Carved Bronze-Trimmed Slab Rim */}
        <polygon
          points={slab.polygonPoints}
          fill="none"
          stroke={isTilted ? '#C79948' : 'transparent'}
          strokeWidth={isTilted ? 2.5 : 0}
          style={{ pointerEvents: 'none' }}
        />

        {/* Map Compass & Cartouche */}
        <g transform={isTilted ? 'translate(76, 44)' : 'translate(18, 18)'}>
          <rect width="248" height="44" rx="2" fill="rgba(27, 23, 20, 0.86)" stroke="#A6772E" strokeWidth="1" />
          <text x="12" y="19" fill="#E7D1A0" fontSize="11" fontFamily="Cinzel, serif" fontWeight="700" letterSpacing="1.2">
            EASTERN MEDITERRANEAN
          </text>
          <text x="12" y="34" fill="#CFC1A7" fontSize="9" fontFamily="IBM Plex Mono, monospace">
            {game.turn >= game.seedProfile.tinCollapseTurn
              ? 'EASTERN TIN CARAVANS SEVERED'
              : showFog
                ? `ARCHIVE FOG (TIER ${literacyTier}) • ${game.yearBce} BCE`
                : isTilted
                  ? `14° RELIEF TABLE • ${game.yearBce} BCE`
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
        <div className="map-controls-bar">
          <span className="tabular">
            In Transit: <strong>{game.inTransit.length}</strong>
          </span>
          {interactive && (
            <>
              <button
                type="button"
                id="btn-map-tilt-toggle"
                className="btn-subtle"
                aria-pressed={tilted25D}
                style={{ minBlockSize: '24px', padding: '2px 8px', fontSize: '0.7rem' }}
                onClick={() => setTilted25D((t) => !t)}
              >
                {tilted25D ? '14° Diorama' : 'Flat Map'}
              </button>
              <button
                type="button"
                id="btn-map-ash-toggle"
                className="btn-subtle"
                style={{ minBlockSize: '24px', padding: '2px 8px', fontSize: '0.7rem' }}
                onClick={() => setMotionPaused((p) => !p)}
              >
                {motionPaused ? 'Resume Ash' : 'Pause Ash'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
