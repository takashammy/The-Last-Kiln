import { useEffect, useRef } from 'react';
import {
  getEffectiveRoutePiracy,
  isRouteUsableByPlayer,
  type MapNodeState,
  type TradeRouteId,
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

export function ReliefMapCanvas({ interactive = true }: { interactive?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const game = useGameStore((s) => s.game);
  const selectedRouteId = useGameStore((s) => s.selectedRouteId);
  const highlightedNodes = useGameStore((s) => s.highlightedNodes);
  const setSelectedRoute = useGameStore((s) => s.setSelectedRoute);

  const literacyTier = game.pillars.literacy.tier;

  // Lightweight Canvas 2D drifting ash embers + smoke plumes over burning cities
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const W = 1000;
    const H = 560;
    canvas.width = W;
    canvas.height = H;

    const particleCount = Math.min(48, 12 + Math.floor(game.globalCollapseIndex * 0.4));
    const particles = Array.from({ length: particleCount }, (_, i) => ({
      x: (i * 97) % W,
      y: (i * 53) % H,
      r: 1.1 + (i % 3) * 0.65,
      vx: -0.22 - (i % 4) * 0.08,
      vy: -0.15 - (i % 3) * 0.09,
      ember: i % 4 === 0,
    }));

    const burningNodes = Object.values(game.nodes).filter(
      (n) => n.status === 'fallen' || n.status === 'besieged',
    );

    let rafId = 0;
    let tick = 0;

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      tick += 1;

      // Smoke halos over fallen / besieged kingdoms
      for (const n of burningNodes) {
        const pulse = 1 + Math.sin(tick * 0.04 + n.x) * 0.08;
        const grad = ctx.createRadialGradient(n.x, n.y - 6, 4, n.x, n.y - 12, 46 * pulse);
        if (n.status === 'fallen') {
          grad.addColorStop(0, 'rgba(38, 26, 20, 0.62)');
          grad.addColorStop(0.55, 'rgba(181, 74, 40, 0.24)');
          grad.addColorStop(1, 'rgba(38, 26, 20, 0)');
        } else {
          grad.addColorStop(0, 'rgba(217, 104, 58, 0.42)');
          grad.addColorStop(1, 'rgba(217, 104, 58, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(n.x, n.y - 10, 46 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // Drifting bronze-age kiln ash & embers
      for (const p of particles) {
        if (!reduceMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -10) p.x = W + 10;
          if (p.y < -10) p.y = H + 10;
        }
        ctx.fillStyle = p.ember
          ? 'rgba(232, 146, 56, 0.45)'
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
  }, [game.globalCollapseIndex, game.nodes]);

  const routes = Object.values(game.routes);
  const nodes = Object.values(game.nodes);

  return (
    <div className="relief-map-frame">
      <svg
        className="relief-map-svg"
        viewBox="0 0 1000 560"
        role="img"
        aria-label="Eastern Mediterranean Late Bronze Age Relief Map showing kingdoms, copper-tin trade routes, and Sea Peoples movements"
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

        {/* Embossed Limestone Landmasses: Greece/Aegean, Anatolia, Levant/Mesopotamia, Cyprus, Nile Delta */}
        <g fill="url(#limestone-land)" stroke="#8F7A59" strokeWidth="2" filter="url(#relief-shadow)">
          {/* Peloponnese & Aegean Peninsula (Mycenae) */}
          <path d="M0 110 L140 120 L215 170 L205 245 L175 295 L110 285 L70 330 L0 310 Z" />
          {/* Crete */}
          <path d="M185 372 Q255 362 325 376 Q315 398 250 396 Q190 396 185 372 Z" />
          {/* Anatolia & Upper Mesopotamia / Levant Arc */}
          <path d="M290 0 L1000 0 L1000 560 L725 560 L708 455 L692 385 L682 308 L652 248 L560 228 L440 232 L345 205 L295 140 Z" />
          {/* Alashiya (Cyprus) */}
          <path d="M486 335 Q518 312 566 318 L586 306 L562 344 Q520 356 486 335 Z" />
          {/* Nile Delta & Libyan Coast */}
          <path d="M0 560 L0 475 L245 480 L430 492 L495 478 L565 495 L645 500 L685 560 Z" />
        </g>

        {/* Engraved Mountain Relief Contours (Taurus & Lebanon ranges) */}
        <g stroke="rgba(92, 81, 69, 0.28)" strokeWidth="1.2" fill="none">
          <path d="M360 155 Q460 135 585 175 Q685 160 795 125" strokeDasharray="6 4" />
          <path d="M430 95 Q525 75 635 102" />
          <path d="M745 250 Q730 330 742 420" strokeDasharray="4 4" />
          {/* Euphrates & Nile rivers */}
          <path d="M790 60 Q785 140 815 210 Q865 280 945 350" stroke="#2F6A60" strokeWidth="2.4" opacity="0.6" />
          <path d="M510 560 L510 492 M510 520 L482 486 M510 520 L542 490" stroke="#2F6A60" strokeWidth="3" opacity="0.7" />
        </g>

        {/* Inlaid Metallic Trade Artery Threads */}
        {routes.map((route) => {
          const from = game.nodes[route.from];
          const to = game.nodes[route.to];
          const usable = isRouteUsableByPlayer(game, route);
          const isSelected = selectedRouteId === route.id;
          const isSnapped = route.status === 'snapped';
          const hasOrder = Boolean(route.order);
          const color = isSnapped
            ? '#3E6B62'
            : ROUTE_COLORS[route.primaryResource] ?? '#C79948';
          const d = `M ${from.x} ${from.y} Q ${route.curveX} ${route.curveY} ${to.x} ${to.y}`;
          const midX = (from.x + 2 * route.curveX + to.x) / 4;
          const midY = (from.y + 2 * route.curveY + to.y) / 4;
          const piracyPct = Math.round(getEffectiveRoutePiracy(game, route) * 100);

          return (
            <g key={route.id}>
              {/* Wide invisible hit target for easy click/tap selection */}
              {interactive && usable && (
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="22"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedRoute(route.id as TradeRouteId)}
                />
              )}

              {/* Metallic inlaid wire */}
              <path
                d={d}
                fill="none"
                stroke={color}
                strokeWidth={isSelected ? 5 : hasOrder ? 4 : isSnapped ? 2 : 2.8}
                strokeDasharray={isSnapped ? '5 8' : route.kind === 'sea' ? 'none' : '8 4'}
                opacity={isSnapped ? 0.52 : usable ? 0.96 : 0.45}
                style={{ cursor: interactive && usable ? 'pointer' : 'default' }}
                onClick={() => {
                  if (interactive && usable) setSelectedRoute(route.id as TradeRouteId);
                }}
              />

              {/* Midpoint interactive badge for player-connected routes */}
              {usable && interactive && (
                <g
                  transform={`translate(${midX}, ${midY})`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedRoute(route.id as TradeRouteId)}
                >
                  <rect
                    x="-28"
                    y="-12"
                    width="56"
                    height="24"
                    rx="3"
                    fill={isSelected ? '#1B1714' : hasOrder ? '#B54A28' : '#F3EDE0'}
                    stroke={isSelected ? '#E7D1A0' : '#A6772E'}
                    strokeWidth="1.4"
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
                      : literacyTier >= 3
                        ? `${piracyPct}%`
                        : route.escortAssigned > 0
                          ? 'ESC'
                          : 'LANE'}
                  </text>
                  {route.escortAssigned > 0 && (
                    <circle cx="24" cy="-10" r="6" fill="#28466E" stroke="#F3EDE0" strokeWidth="1" />
                  )}
                  {route.escortAssigned > 0 && (
                    <text x="24" y="-7" textAnchor="middle" fill="#F3EDE0" fontSize="8" fontWeight="700">
                      {route.escortAssigned}
                    </text>
                  )}
                </g>
              )}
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
                {wave.group.toUpperCase()} ({turnsAway === 0 ? 'NOW' : `T+${turnsAway}`})
              </text>
            </g>
          );
        })}

        {/* Kingdom & City Engraved Medallions */}
        {nodes.map((node: MapNodeState) => {
          const isHighlighted = highlightedNodes.includes(node.id);
          const isFallen = node.status === 'fallen';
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
            <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
              {isHighlighted && (
                <circle
                  cx="0"
                  cy="0"
                  r="25"
                  fill="none"
                  stroke="#E89238"
                  strokeWidth="3"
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
              {node.isPlayer && (
                <circle cx="0" cy="0" r="6" fill="#E7D1A0" />
              )}
              {isFallen && (
                <path d="M-5 -5 L5 5 M5 -5 L-5 5" stroke="#D9683A" strokeWidth="2.2" />
              )}

              <rect
                x="-54"
                y={node.isPlayer ? 20 : 16}
                width="108"
                height="20"
                rx="2"
                fill="rgba(27, 23, 20, 0.86)"
                stroke={isHighlighted ? '#E89238' : 'rgba(199, 153, 72, 0.5)'}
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
                  {isFallen
                    ? 'ASH / FALLEN'
                    : literacyTier >= 3
                      ? `${node.status.toUpperCase()} (${node.stability}%)`
                      : node.status === 'besieged'
                        ? 'SMOKE'
                        : 'BEACON'}
                </text>
              )}
            </g>
          );
        })}

        {/* Map Compass & Cartouche */}
        <g transform="translate(20, 20)">
          <rect width="232" height="44" rx="2" fill="rgba(27, 23, 20, 0.8)" stroke="#A6772E" strokeWidth="1" />
          <text x="12" y="19" fill="#E7D1A0" fontSize="11" fontFamily="Cinzel, serif" fontWeight="700" letterSpacing="1.2">
            EASTERN MEDITERRANEAN
          </text>
          <text x="12" y="34" fill="#CFC1A7" fontSize="9" fontFamily="IBM Plex Mono, monospace">
            {game.turn >= game.seedProfile.tinCollapseTurn
              ? 'EASTERN TIN CARAVANS SEVERED'
              : `INLAID RELIEF • ${game.yearBce} BCE`}
          </text>
        </g>
      </svg>

      <canvas ref={canvasRef} className="ash-canvas" aria-hidden="true" />

      <div className="map-legend">
        <span>
          <strong>Inlaid Threads:</strong> Copper (Orange) • Tin (Silver) • Grain (Gold) • Snapped (Verdigris)
        </span>
        <span className="tabular">
          Active Shipments in Transit: <strong>{game.inTransit.length}</strong>
        </span>
      </div>
    </div>
  );
}
