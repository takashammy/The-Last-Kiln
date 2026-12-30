import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getDroughtSeverity,
  getEffectiveRoutePiracy,
  getRoutePartnerNode,
  getSuggestedRouteOrders,
  HARBOR_TRAP_BRONZE,
  HARBOR_TRAP_TIMBER,
  isRouteUsableByPlayer,
  type MapNodeState,
  type NodeId,
  type TradeRouteId,
  type TradeRouteState,
} from '@last-kiln/sim';
import {
  getCitySprite,
  getFxSprite,
  getUiSprite,
  getUnitSprite,
  hasDedicatedMapBackdrop,
} from '../assets/assetManifest';
import { soundEngine } from '../audio/soundscape';
import {
  buildProjectedRoutePath,
  evalQuadBezier,
  getSlabTrapezoidCorners,
  getTableNodePoint,
  getTableRaiderPoint,
  getTableRouteControl,
  MAP_HEIGHT,
  MAP_WIDTH,
  projectMapPoint,
  projectPolygonPoints,
  TABLE_HEIGHT,
  TABLE_WIDTH,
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

// Procedural sandstone landmass polygons in logical 1000 x 560 coordinates (Flat Map fallback)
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

export function ReliefMapCanvas({
  interactive = true,
  fullScreenOverlay = false,
  cropMapOnly = false,
}: {
  interactive?: boolean;
  fullScreenOverlay?: boolean;
  cropMapOnly?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const game = useGameStore((s) => s.game);
  const selectedRouteId = useGameStore((s) => s.selectedRouteId);
  const highlightedNodes = useGameStore((s) => s.highlightedNodes);
  const archivistClarity = useGameStore((s) => s.archivistClarity);
  const setSelectedRoute = useGameStore((s) => s.setSelectedRoute);
  const dispatch = useGameStore((s) => s.dispatch);
  const activeMapToken = useGameStore((s) => s.activeMapToken);
  const draggingMapToken = useGameStore((s) => s.draggingMapToken);
  const setActiveMapToken = useGameStore((s) => s.setActiveMapToken);

  const [hovered, setHovered] = useState<HoveredTarget>(null);
  const [motionPaused, setMotionPaused] = useState(false);
  const [tilted25D, setTilted25D] = useState(true);
  const [interceptWaveId, setInterceptWaveId] = useState<string | null>(null);
  const [campOpen, setCampOpen] = useState(false);
  const [dropRipple, setDropRipple] = useState<{ id: number; x: number; y: number } | null>(null);

  const dedicatedMapBackdrop = hasDedicatedMapBackdrop();
  const isTilted = tilted25D;
  const fullTableMode = isTilted && Boolean(dedicatedMapBackdrop);
  const isFullScreenTable = fullScreenOverlay && fullTableMode;
  const viewW = fullTableMode ? TABLE_WIDTH : MAP_WIDTH;
  const viewH = fullTableMode ? TABLE_HEIGHT : MAP_HEIGHT;
  const tokenScale = fullTableMode ? 1.38 : 1;
  const heldToken = draggingMapToken?.kind ?? activeMapToken;

  const slab = useMemo(() => getSlabTrapezoidCorners(false), []);

  const literacyTier = game.pillars.literacy.tier;
  const routes = Object.values(game.routes);
  const nodes = Object.values(game.nodes);
  const droughtSeverity = getDroughtSeverity(game);

  const resolveNodePt = (node: MapNodeState) =>
    fullTableMode ? getTableNodePoint(node.id, node.x, node.y) : projectMapPoint(node.x, node.y, false);

  const resolveRouteMid = (route: TradeRouteState) => {
    const from = game.nodes[route.from];
    const to = game.nodes[route.to];
    const fromPt = resolveNodePt(from);
    const toPt = resolveNodePt(to);
    if (fullTableMode) {
      const ctrl = getTableRouteControl(fromPt, toPt, route.kind);
      const rawMid = evalQuadBezier(fromPt.x, fromPt.y, ctrl.x, ctrl.y, toPt.x, toPt.y, 0.5);
      return { x: rawMid.x, y: rawMid.y, scale: (fromPt.scale + toPt.scale) * 0.5 };
    }
    const rawMid = evalQuadBezier(from.x, from.y, route.curveX, route.curveY, to.x, to.y, 0.5);
    return { x: rawMid.x, y: rawMid.y, scale: 1 };
  };

  const triggerDropRipple = (x: number, y: number) => {
    const id = Date.now();
    setDropRipple({ id, x, y });
    window.setTimeout(() => {
      setDropRipple((curr) => (curr && curr.id === id ? null : curr));
    }, 680);
  };

  const applyTokenToRoute = (kind: 'galley' | 'chariot' | 'scout' | 'barge', route: TradeRouteState) => {
    if (!isRouteUsableByPlayer(game, route)) return false;
    const mid = resolveRouteMid(route);
    if (kind === 'galley' && route.kind === 'sea') {
      dispatch({ type: 'SET_ROUTE_ESCORT', routeId: route.id, count: route.escortAssigned + 1 });
      setSelectedRoute(route.id);
      triggerDropRipple(mid.x, mid.y);
      setActiveMapToken(null);
      return true;
    }
    if (kind === 'chariot' && route.kind === 'land') {
      dispatch({ type: 'SET_ROUTE_ESCORT', routeId: route.id, count: route.escortAssigned + 1 });
      setSelectedRoute(route.id);
      triggerDropRipple(mid.x, mid.y);
      setActiveMapToken(null);
      return true;
    }
    if (kind === 'barge') {
      const suggested = getSuggestedRouteOrders(game, route);
      const primary = suggested.find((o) => o.mode === 'import') ?? suggested[0];
      if (primary) {
        dispatch({ type: 'SET_ROUTE_ORDER', routeId: route.id, order: primary });
      } else {
        soundEngine.playTokenDrop();
      }
      setSelectedRoute(route.id);
      triggerDropRipple(mid.x, mid.y);
      setActiveMapToken(null);
      return true;
    }
    return false;
  };

  // Determine directly adjacent nodes for Tier 2/1 fog-of-war visibility
  const adjacentNodeIds = useMemo(() => {
    const set = new Set<NodeId>([game.homeNode]);
    for (const r of Object.values(game.routes)) {
      const partner = getRoutePartnerNode(r, game.homeNode);
      if (partner) set.add(partner);
    }
    return set;
  }, [game.homeNode, game.routes]);

  // Escape dismisses hovered tooltip, intercept wheel, refugee card, or armed token cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHovered(null);
        setInterceptWaveId(null);
        setCampOpen(false);
        setActiveMapToken(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setActiveMapToken]);

  // Handle pointer drag-and-drop releases onto SVG routes or raider fleets
  useEffect(() => {
    if (!interactive) return;
    const onTokenDrop = (e: Event) => {
      const { kind, clientX, clientY } = (e as CustomEvent<{
        kind: 'galley' | 'chariot' | 'scout' | 'barge';
        clientX: number;
        clientY: number;
      }>).detail;
      const svg = svgRef.current;
      if (!svg) return;
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const local = pt.matrixTransform(ctm.inverse());

      if (kind === 'scout') {
        let bestWave: { id: string; x: number; y: number; dist: number } | null = null;
        game.seaPeoplesWaves.forEach((wave, idx) => {
          if (wave.scouted) return;
          const target = game.nodes[wave.targetNode];
          const turnsAway = Math.max(0, wave.arrivesOnTurn - game.turn);
          const wp = fullTableMode
            ? getTableRaiderPoint(wave.targetNode, turnsAway, idx)
            : projectMapPoint(
                Math.max(95, Math.min(395, target.x - 245 - idx * 55)),
                Math.min(435, Math.max(255, target.y + 92 + idx * 32)),
                false,
              );
          const dist = Math.hypot(local.x - wp.x, local.y - wp.y);
          if (dist < 110 && (!bestWave || dist < bestWave.dist)) {
            bestWave = { id: wave.id, x: wp.x, y: wp.y, dist };
          }
        });
        if (bestWave) {
          const hit = bestWave as { id: string; x: number; y: number; dist: number };
          dispatch({ type: 'SHADOW_RAIDER_WAVE', waveId: hit.id });
          triggerDropRipple(hit.x, hit.y);
          setActiveMapToken(null);
        }
        return;
      }

      let bestRoute: { route: TradeRouteState; dist: number } | null = null;
      for (const route of Object.values(game.routes)) {
        if (!isRouteUsableByPlayer(game, route)) continue;
        if (kind === 'galley' && route.kind !== 'sea') continue;
        if (kind === 'chariot' && route.kind !== 'land') continue;
        const mid = resolveRouteMid(route);
        const dist = Math.hypot(local.x - mid.x, local.y - mid.y);
        if (dist < 115 && (!bestRoute || dist < bestRoute.dist)) {
          bestRoute = { route, dist };
        }
      }
      if (bestRoute) {
        applyTokenToRoute(kind, bestRoute.route);
      }
    };

    window.addEventListener('kiln-token-drop', onTokenDrop);
    return () => window.removeEventListener('kiln-token-drop', onTokenDrop);
  });

  // Lightweight Canvas 2D drifting ash embers + projected burning-city smoke halos
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion =
      motionPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    canvas.width = viewW;
    canvas.height = viewH;

    const particleCount = Math.min(54, 14 + Math.floor(game.globalCollapseIndex * 0.45));
    const particles = Array.from({ length: particleCount }, (_, i) => ({
      x: (i * 137) % viewW,
      y: (i * 83) % viewH,
      r: (1.1 + (i % 3) * 0.65) * (fullTableMode ? 1.3 : 1),
      vx: -0.24 - (i % 4) * 0.08,
      vy: -0.16 - (i % 3) * 0.09,
      ember: i % 3 === 0,
    }));

    const burningNodes = Object.values(game.nodes).filter(
      (n) => n.status === 'fallen' || n.status === 'besieged',
    );

    let rafId = 0;
    let tick = 0;

    const draw = () => {
      ctx.clearRect(0, 0, viewW, viewH);
      tick += 1;

      for (const n of burningNodes) {
        const pt = fullTableMode
          ? getTableNodePoint(n.id, n.x, n.y)
          : projectMapPoint(n.x, n.y, false);
        const pulse = reduceMotion ? 1 : 1 + Math.sin(tick * 0.04 + n.x) * 0.09;
        const radius = 50 * pt.scale * tokenScale * pulse;
        const grad = ctx.createRadialGradient(pt.x, pt.y - 8, 5, pt.x, pt.y - 16, radius);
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
        ctx.arc(pt.x, pt.y - 12, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const p of particles) {
        if (!reduceMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -10) p.x = viewW + 10;
          if (p.y < -10) p.y = viewH + 10;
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
  }, [game.globalCollapseIndex, game.nodes, motionPaused, fullTableMode, viewW, viewH, tokenScale]);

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
  const droughtCracksSprite = getFxSprite('scar_drought_cracks');
  const brokenRoadSprite = getFxSprite('scar_broken_road');
  const ashFlakesSprite = getFxSprite('fx_ash_flakes');
  const harborChainSprite = getUnitSprite('harbor_chain_boom');
  const refugeeCampSprite = getUnitSprite('refugee_camp_token');
  const wheelPlateSprite = getUiSprite('intercept_wheel_plate');
  const homeNode = game.nodes[game.homeNode];
  const homePt = resolveNodePt(homeNode);
  const droughtNode =
    game.seedProfile.droughtEpicenter === 'anatolia' ? game.nodes.hattusa : game.nodes.ugarit;
  const droughtPt = resolveNodePt(droughtNode);
  const activeCamp = game.warTable?.refugeeCamp ?? null;
  const scoutSkiffsLeft = Math.max(
    0,
    (game.warTable?.scoutSkiffsTotal ?? 2) - (game.warTable?.scoutSkiffsUsedThisTurn ?? 0),
  );
  const canArmTrap =
    !game.warTable?.harborChainTrapArmed &&
    game.pillars.maritime.tier >= 2 &&
    game.stockpile.bronze >= HARBOR_TRAP_BRONZE &&
    game.stockpile.timber >= HARBOR_TRAP_TIMBER;
  const activeInterceptWave = interceptWaveId
    ? game.seaPeoplesWaves.find((w) => w.id === interceptWaveId) ?? null
    : null;

  const svgViewBox =
    cropMapOnly && fullTableMode ? '220 175 1160 650' : `0 0 ${viewW} ${viewH}`;

  return (
    <div
      className={isFullScreenTable ? 'relief-map-fullscreen-layer' : 'relief-map-frame'}
      data-motion-paused={motionPaused}
      data-tilted-25d={isTilted}
      data-full-table={fullTableMode}
      data-crop-only={cropMapOnly ? 'true' : 'false'}
    >
      <svg
        ref={svgRef}
        className={isFullScreenTable ? 'relief-map-fullscreen-svg' : 'relief-map-svg'}
        viewBox={svgViewBox}
        preserveAspectRatio="xMidYMid slice"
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
          <radialGradient id="fog-veil" cx="62%" cy="54%" r="64%">
            <stop offset="35%" stopColor="rgba(42, 26, 18, 0)" />
            <stop offset="78%" stopColor={literacyTier === 1 ? 'rgba(34, 20, 14, 0.56)' : 'rgba(54, 42, 30, 0.34)'} />
            <stop offset="100%" stopColor={literacyTier === 1 ? 'rgba(26, 14, 9, 0.82)' : 'rgba(42, 32, 22, 0.54)'} />
          </radialGradient>
          <filter id="relief-shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="1" dy="4" stdDeviation="3.5" floodColor="#132623" floodOpacity="0.58" />
          </filter>
          <filter id="wire-shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="2.5" stdDeviation="1.8" floodColor="#150E09" floodOpacity="0.65" />
          </filter>
        </defs>

        {/* In full-screen Phase 2 mode, the live WebGL2 TabletopStage25D IS the single room & map!
            Only draw an embedded backdrop image for mini-maps or Flat Map mode. */}
        {fullTableMode && dedicatedMapBackdrop ? (
          isFullScreenTable ? null : (
            <image
              href={dedicatedMapBackdrop}
              x="0"
              y="0"
              width={TABLE_WIDTH}
              height={TABLE_HEIGHT}
              preserveAspectRatio="xMidYMid slice"
            />
          )
        ) : (
          <>
            {/* Flat Schematic Relief Map Mode */}
            <polygon points={slab.polygonPoints} fill="url(#sea-patina)" />

            <g stroke="rgba(234, 226, 209, 0.08)" strokeWidth="1" fill="none">
              <ellipse cx="525" cy="330" rx="130" ry="115" strokeDasharray="4 6" />
              <ellipse cx="525" cy="330" rx="245" ry="215" strokeDasharray="4 8" />
            </g>

            <g fill="url(#limestone-land)" stroke="#8F7A59" strokeWidth="2" filter="url(#relief-shadow)">
              {LAND_POLYGONS.map((poly, idx) => (
                <polygon key={idx} points={projectPolygonPoints(poly, false)} />
              ))}
            </g>

            <g stroke="rgba(92, 81, 69, 0.3)" strokeWidth="1.2" fill="none">
              {MOUNTAIN_LINES.map((line, idx) => (
                <polyline
                  key={`m-${idx}`}
                  points={projectPolygonPoints(line, false)}
                  strokeDasharray="6 4"
                />
              ))}
              {RIVER_LINES.map((line, idx) => (
                <polyline
                  key={`r-${idx}`}
                  points={projectPolygonPoints(line, false)}
                  stroke="#2F6A60"
                  strokeWidth={idx === 0 ? 2.4 : 3}
                  opacity="0.65"
                />
              ))}
            </g>
          </>
        )}

        {/* Living Board Scar: Sun-Baked Drought Cracks Over Epicenter */}
        {droughtCracksSprite && droughtSeverity >= 0.32 && (
          <image
            href={droughtCracksSprite}
            x={droughtPt.x - 190 * tokenScale}
            y={droughtPt.y - 140 * tokenScale}
            width={380 * tokenScale}
            height={300 * tokenScale}
            opacity={Math.min(0.72, 0.32 + (droughtSeverity - 0.32) * 0.9)}
            style={{ pointerEvents: 'none', mixBlendMode: 'multiply' }}
          />
        )}

        {/* Inlaid Metallic Trade Artery Threads */}
        {routes.map((route) => {
          const from = game.nodes[route.from];
          const to = game.nodes[route.to];
          const fromPt = resolveNodePt(from);
          const toPt = resolveNodePt(to);
          const usable = isRouteUsableByPlayer(game, route);
          const isSelected = selectedRouteId === route.id;
          const isHovered = hovered?.kind === 'route' && hovered.id === route.id;
          const isSnapped = route.status === 'snapped';
          const hasOrder = Boolean(route.order);
          const isValidDrop =
            usable &&
            ((heldToken === 'galley' && route.kind === 'sea') ||
              (heldToken === 'chariot' && route.kind === 'land') ||
              heldToken === 'barge');
          const color = isSnapped
            ? '#3E6B62'
            : ROUTE_COLORS[route.primaryResource] ?? '#C79948';

          let d: string;
          let midPt: { x: number; y: number; scale: number };
          if (fullTableMode) {
            const ctrl = getTableRouteControl(fromPt, toPt, route.kind);
            d = `M ${fromPt.x} ${fromPt.y} Q ${ctrl.x} ${ctrl.y} ${toPt.x} ${toPt.y}`;
            const rawMid = evalQuadBezier(fromPt.x, fromPt.y, ctrl.x, ctrl.y, toPt.x, toPt.y, 0.5);
            midPt = { x: rawMid.x, y: rawMid.y, scale: (fromPt.scale + toPt.scale) * 0.5 };
          } else {
            d = buildProjectedRoutePath(
              from.x,
              from.y,
              route.curveX,
              route.curveY,
              to.x,
              to.y,
              false,
            );
            const rawMid = evalQuadBezier(from.x, from.y, route.curveX, route.curveY, to.x, to.y, 0.5);
            midPt = { x: rawMid.x, y: rawMid.y, scale: 1 };
          }

          const piracyPct = Math.round(getEffectiveRoutePiracy(game, route) * 100);
          const strokeScale = fullTableMode ? 1.4 : 1;

          return (
            <g key={route.id} filter="url(#wire-shadow)">
              <path
                d={d}
                fill="none"
                stroke="#1B1714"
                strokeWidth={(isSelected || isHovered ? 7.4 : 5.4) * strokeScale}
                opacity={isSnapped ? 0.35 : 0.72}
              />
              <path
                d={d}
                fill="none"
                stroke={isValidDrop ? '#F4C15D' : color}
                strokeWidth={(isSelected || isHovered || isValidDrop ? 4.4 : 2.8) * strokeScale}
                strokeDasharray={isSnapped ? '7 7' : route.kind === 'sea' ? 'none' : '11 5'}
                opacity={isSnapped ? 0.55 : usable ? 0.96 : 0.65}
              />
              {hasOrder && !isSnapped && (
                <path
                  d={d}
                  fill="none"
                  stroke="#FFF2CC"
                  strokeWidth={2.2 * strokeScale}
                  strokeDasharray="6 14"
                  className="route-flow-pulse"
                />
              )}

              {/* Living Board Scar: Broken Caravan Bridge on Snapped Overland Routes */}
              {isSnapped && route.kind === 'land' && brokenRoadSprite && (
                <image
                  href={brokenRoadSprite}
                  x={midPt.x - 28 * midPt.scale * tokenScale}
                  y={midPt.y - 28 * midPt.scale * tokenScale}
                  width={56 * midPt.scale * tokenScale}
                  height={56 * midPt.scale * tokenScale}
                  style={{ pointerEvents: 'none' }}
                />
              )}

              {interactive && usable && (
                <g
                  transform={`translate(${midPt.x}, ${midPt.y}) scale(${midPt.scale * (fullTableMode ? 1.32 : 1)})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${route.label}. Piracy risk ${piracyPct} percent. ${hasOrder ? 'Order staged.' : 'No order staged.'}`}
                  style={{ cursor: 'pointer', pointerEvents: 'auto' }}
                  onMouseEnter={() => setHovered({ kind: 'route', id: route.id })}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered({ kind: 'route', id: route.id })}
                  onBlur={() => setHovered(null)}
                  onClick={() => {
                    if (activeMapToken && applyTokenToRoute(activeMapToken, route)) return;
                    setSelectedRoute(route.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (activeMapToken && applyTokenToRoute(activeMapToken, route)) return;
                      setSelectedRoute(route.id);
                    }
                    if (e.key === ' ') e.preventDefault();
                  }}
                  onKeyUp={(e) => {
                    if (e.key === ' ') {
                      if (activeMapToken && applyTokenToRoute(activeMapToken, route)) return;
                      setSelectedRoute(route.id);
                    }
                  }}
                >
                  {isValidDrop && (
                    <circle
                      cx="0"
                      cy="0"
                      r="34"
                      className="map-drop-target-ring"
                    />
                  )}
                  <rect
                    x="-28"
                    y="-12"
                    width="56"
                    height="24"
                    rx="3"
                    fill={isSelected ? '#261B12' : hasOrder ? '#B54A28' : '#F3EDE0'}
                    stroke={isSelected || isHovered || isValidDrop ? '#F4C15D' : '#A6772E'}
                    strokeWidth={isHovered || isValidDrop ? 2.2 : 1.4}
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill={isSelected || hasOrder ? '#F3EDE0' : '#261B12'}
                    fontSize="10.5"
                    fontFamily="Cormorant SC, Cinzel, serif"
                    fontWeight="700"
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

          let pt: { x: number; y: number; scale: number };
          if (fullTableMode) {
            const fPt = resolveNodePt(origin);
            const tPt = resolveNodePt(dest);
            const ctrl = getTableRouteControl(fPt, tPt, r.kind);
            const raw = evalQuadBezier(fPt.x, fPt.y, ctrl.x, ctrl.y, tPt.x, tPt.y, progress);
            pt = { x: raw.x, y: raw.y - idx * 4, scale: (fPt.scale + tPt.scale) * 0.5 };
          } else {
            const ptRaw = evalQuadBezier(origin.x, origin.y, r.curveX, r.curveY, dest.x, dest.y, progress);
            pt = { x: ptRaw.x, y: ptRaw.y - idx * 3, scale: 1 };
          }

          const unitSprite = getUnitSprite(r.kind === 'sea' ? 'merchant_barge' : 'tin_caravan');

          return (
            <g
              key={ship.id}
              transform={`translate(${pt.x}, ${pt.y}) scale(${pt.scale * tokenScale})`}
              style={{ pointerEvents: 'none' }}
            >
              <ellipse cx="2" cy="6" rx="11" ry="5" fill="rgba(16, 12, 9, 0.48)" />
              {unitSprite ? (
                <image href={unitSprite} x="-22" y="-26" width="44" height="44" />
              ) : (
                <>
                  <circle cx="0" cy="0" r="6" fill="#E89238" stroke="#1B1714" strokeWidth="1.5" />
                  <circle cx="0" cy="0" r="2.3" fill="#FFF7E3" />
                </>
              )}
            </g>
          );
        })}

        {/* Incoming Sea Peoples Wave Markers — Clickable for Tactical Intercept Wheel */}
        {game.seaPeoplesWaves.map((wave, idx) => {
          const target = game.nodes[wave.targetNode];
          const turnsAway = Math.max(0, wave.arrivesOnTurn - game.turn);
          const tPt = resolveNodePt(target);
          const wPt = fullTableMode
            ? getTableRaiderPoint(wave.targetNode, turnsAway, idx)
            : projectMapPoint(
                Math.max(95, Math.min(395, target.x - 245 - idx * 55)),
                Math.min(435, Math.max(255, target.y + 92 + idx * 32)),
                false,
              );
          const raiderSprite = getUnitSprite(`raider_${wave.group}`);
          const s = wPt.scale * tokenScale;
          const isScoutDrop = heldToken === 'scout' && !wave.scouted;
          const isSelectedWave = interceptWaveId === wave.id;

          const handleWaveClick = () => {
            if (!interactive) return;
            if (activeMapToken === 'scout' && !wave.scouted && scoutSkiffsLeft > 0) {
              dispatch({ type: 'SHADOW_RAIDER_WAVE', waveId: wave.id });
              triggerDropRipple(wPt.x, wPt.y);
              setActiveMapToken(null);
              return;
            }
            soundEngine.playBronzePing();
            setCampOpen(false);
            setInterceptWaveId((curr) => (curr === wave.id ? null : wave.id));
          };

          return (
            <g
              key={wave.id}
              transform={`translate(${wPt.x}, ${wPt.y})`}
              role={interactive ? 'button' : undefined}
              tabIndex={interactive ? 0 : undefined}
              aria-label={`Approaching ${wave.group} raiders, arriving in ${turnsAway === 0 ? 'this season' : `${turnsAway} turns`}. ${wave.scouted ? `Scouted strength ${wave.strength}.` : 'Click to open intercept wheel.'}`}
              style={{ cursor: interactive ? 'pointer' : 'default', pointerEvents: 'auto' }}
              onClick={handleWaveClick}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleWaveClick();
                }
              }}
            >
              <line
                x1="0"
                y1="0"
                x2={tPt.x - wPt.x}
                y2={tPt.y - wPt.y}
                stroke={wave.scouted ? '#E8C15A' : '#D9683A'}
                strokeWidth={fullTableMode ? 2.4 : 1.6}
                strokeDasharray="6 6"
                opacity="0.86"
                style={{ pointerEvents: 'none' }}
              />
              {(isScoutDrop || isSelectedWave) && (
                <circle
                  cx="0"
                  cy={-4 * s}
                  r={38 * s}
                  className="map-drop-target-ring"
                />
              )}
              <ellipse cx="3" cy={10 * s} rx={16 * s} ry={7 * s} fill="rgba(15, 10, 8, 0.52)" />
              {raiderSprite ? (
                <image
                  href={raiderSprite}
                  x={-26 * s}
                  y={-32 * s}
                  width={52 * s}
                  height={52 * s}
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
              <g transform={`scale(${fullTableMode ? 1.25 : 1})`}>
                <rect
                  x={wave.scouted ? -66 : -54}
                  y="16"
                  width={wave.scouted ? 132 : 108}
                  height="19"
                  rx="2"
                  fill="rgba(27,23,20,0.92)"
                  stroke={wave.scouted ? '#E8C15A' : 'rgba(232,146,56,0.62)'}
                  strokeWidth={wave.scouted ? '1.5' : '1'}
                />
                <text
                  x="0"
                  y="29"
                  textAnchor="middle"
                  fill={wave.scouted ? '#F4D582' : '#E89238'}
                  fontSize="8.8"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="600"
                >
                  {wave.scouted
                    ? `${wave.group.toUpperCase()} • STR ${wave.strength} (${turnsAway === 0 ? 'NOW' : `T+${turnsAway}`})`
                    : literacyTier === 1 && !archivistClarity
                      ? `${wave.group.toUpperCase()} (NEAR)`
                      : `${wave.group.toUpperCase()} (${turnsAway === 0 ? 'NOW' : `T+${turnsAway}`})`}
                </text>
              </g>
            </g>
          );
        })}

        {/* Kingdom & City Miniatures Anchored onto Exact Carved Coastlines & Islands */}
        {nodes.map((node: MapNodeState) => {
          const pt = resolveNodePt(node);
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
              transform={`translate(${pt.x}, ${pt.y}) scale(${pt.scale * tokenScale})`}
              role={interactive && !node.isPlayer ? 'button' : undefined}
              tabIndex={interactive && !node.isPlayer ? 0 : undefined}
              aria-label={`${node.name}: ${isFogged ? 'obscured by archive decay fog' : node.status}`}
              style={{
                cursor: interactive && !node.isPlayer ? 'pointer' : 'default',
                opacity: isFogged ? 0.56 : 1,
                pointerEvents: 'auto',
              }}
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
              {/* 45-degree contact shadow anchoring miniature onto the carved relief */}
              <ellipse
                cx="3"
                cy={citySprite ? 9 : 6}
                rx={node.isPlayer ? 25 : 20}
                ry={node.isPlayer ? 10 : 8}
                fill="rgba(18, 14, 10, 0.52)"
              />

              {(isHighlighted || isHovered) && (
                <circle
                  cx="0"
                  cy="-6"
                  r="30"
                  fill="none"
                  stroke="#E89238"
                  strokeWidth="2.8"
                  strokeDasharray="5 3"
                />
              )}

              {citySprite ? (
                <image
                  href={citySprite}
                  x={node.isPlayer ? -38 : -34}
                  y={node.isPlayer ? -50 : -44}
                  width={node.isPlayer ? 76 : 68}
                  height={node.isPlayer ? 76 : 68}
                />
              ) : (
                <>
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
                x="-56"
                y={node.isPlayer ? 18 : 15}
                width="112"
                height="20"
                rx="2"
                fill="rgba(27, 23, 20, 0.92)"
                stroke={isHighlighted || isHovered || node.isPlayer ? '#E89238' : 'rgba(199, 153, 72, 0.6)'}
                strokeWidth={node.isPlayer ? '1.5' : '1'}
              />
              <text
                x="0"
                y={node.isPlayer ? 31 : 28}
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

        {/* Ash Flake Overlay on Fallen Capitals */}
        {ashFlakesSprite &&
          nodes
            .filter((n) => n.status === 'fallen')
            .map((n) => {
              const p = resolveNodePt(n);
              return (
                <image
                  key={`ash-${n.id}`}
                  href={ashFlakesSprite}
                  x={p.x - 42 * p.scale * tokenScale}
                  y={p.y - 54 * p.scale * tokenScale}
                  width={84 * p.scale * tokenScale}
                  height={84 * p.scale * tokenScale}
                  opacity="0.72"
                  style={{ pointerEvents: 'none' }}
                />
              );
            })}

        {/* Armed Harbor Chain Boom Token Across Home Capital Bay */}
        {game.warTable?.harborChainTrapArmed && harborChainSprite && (
          <g
            transform={`translate(${homePt.x - 44 * homePt.scale * tokenScale}, ${homePt.y + 30 * homePt.scale * tokenScale}) scale(${homePt.scale * tokenScale})`}
            style={{ pointerEvents: 'none' }}
          >
            <image href={harborChainSprite} x="-32" y="-20" width="64" height="44" />
            <rect x="-36" y="16" width="72" height="14" rx="2" fill="rgba(27,23,20,0.9)" stroke="#E8C15A" strokeWidth="1" />
            <text x="0" y="26" textAnchor="middle" fill="#F4D582" fontSize="7.4" fontFamily="IBM Plex Mono, monospace" fontWeight="700">
              CHAIN ARMED
            </text>
          </g>
        )}

        {/* Clickable Refugee Camp Miniature Outside Home Walls */}
        {activeCamp && refugeeCampSprite && (
          <g
            transform={`translate(${homePt.x + 56 * homePt.scale * tokenScale}, ${homePt.y - 12 * homePt.scale * tokenScale}) scale(${homePt.scale * tokenScale})`}
            role={interactive ? 'button' : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={`Refugee camp from ${activeCamp.originName}: ${activeCamp.families} displaced families. Click to respond.`}
            style={{ cursor: interactive ? 'pointer' : 'default', pointerEvents: 'auto' }}
            onClick={() => {
              if (!interactive) return;
              soundEngine.playPapyrusRustle();
              setInterceptWaveId(null);
              setCampOpen((open) => !open);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (!interactive) return;
                soundEngine.playPapyrusRustle();
                setInterceptWaveId(null);
                setCampOpen((open) => !open);
              }
            }}
          >
            <circle cx="0" cy="-2" r="28" className="map-camp-pulse-ring" />
            <ellipse cx="2" cy="10" rx="20" ry="9" fill="rgba(18, 12, 8, 0.55)" />
            <image href={refugeeCampSprite} x="-26" y="-28" width="52" height="52" />
            <rect x="-34" y="16" width="68" height="15" rx="2" fill="rgba(42,26,14,0.94)" stroke="#E89238" strokeWidth="1.2" />
            <text x="0" y="26.5" textAnchor="middle" fill="#F8E2BA" fontSize="7.6" fontFamily="Cinzel, serif" fontWeight="700">
              CAMP ({activeCamp.families})
            </text>
          </g>
        )}

        {/* Engraved Bronze Drop Ripple Ring */}
        {dropRipple && (
          <circle
            key={dropRipple.id}
            cx={dropRipple.x}
            cy={dropRipple.y}
            r="14"
            className="map-bronze-ripple"
            style={{ pointerEvents: 'none' }}
          />
        )}

        {/* Oxidized Bronze Compass Rose Resting Naturally in the Sea Basin */}
        {compassSprite && (
          <image
            href={compassSprite}
            x={fullTableMode ? 195 : 24}
            y={fullTableMode ? 550 : 425}
            width={fullTableMode ? 116 : 90}
            height={fullTableMode ? 116 : 90}
            opacity="0.86"
            style={{ pointerEvents: 'none' }}
          />
        )}

        {/* Diegetic Literacy Tier 2 / Tier 1 Fog-of-War Veil */}
        {showFog && (
          <g style={{ pointerEvents: 'none' }}>
            <rect x="0" y="0" width={viewW} height={viewH} fill="url(#fog-veil)" />
          </g>
        )}

        {/* Engraved Stone Title Plaque (shown only in Flat Map mode) */}
        {!isFullScreenTable && !cropMapOnly && (
          <g transform={fullTableMode ? 'translate(540, 186)' : 'translate(18, 18)'}>
            <rect
              width={fullTableMode ? 520 : 256}
              height={44}
              rx="2"
              fill="rgba(27, 23, 20, 0.88)"
              stroke="#C79948"
              strokeWidth="1.4"
            />
            <text
              x={fullTableMode ? 260 : 12}
              y="19"
              textAnchor={fullTableMode ? 'middle' : 'start'}
              fill="#E7D1A0"
              fontSize={fullTableMode ? '13.5' : '11'}
              fontFamily="Cinzel, serif"
              fontWeight="700"
              letterSpacing="1.4"
            >
              EASTERN MEDITERRANEAN RELIEF TABLE
            </text>
            <text
              x={fullTableMode ? 260 : 12}
              y="35"
              textAnchor={fullTableMode ? 'middle' : 'start'}
              fill="#CFC1A7"
              fontSize={fullTableMode ? '10.5' : '9'}
              fontFamily="Cormorant SC, serif"
            >
              {game.turn >= game.seedProfile.tinCollapseTurn
                ? 'EASTERN TIN CARAVANS SEVERED'
                : showFog
                  ? `ARCHIVE FOG (TIER ${literacyTier}) • ${game.yearBce} BCE`
                  : `LATE BRONZE AGE • ${game.yearBce} BCE`}
            </text>
          </g>
        )}
      </svg>

      <canvas ref={canvasRef} className="ash-canvas" aria-hidden="true" />

      {/* Interactive Papyrus / Clay Inspection Tooltip Card (Hoverable & Esc-Dismissible) */}
      {(hoveredNode || hoveredRoute) && (
        <div
          className="map-inspect-card"
          role="tooltip"
          data-warning={
            hoveredNode?.status === 'besieged' || hoveredNode?.status === 'fallen'
              ? 'true'
              : 'false'
          }
          data-fullscreen={isFullScreenTable ? 'true' : 'false'}
          style={
            isFullScreenTable
              ? {
                  position: 'fixed',
                  insetInlineStart: '254px',
                  insetBlockStart: '112px',
                  insetInlineEnd: 'auto',
                  pointerEvents: 'auto',
                }
              : hoveredNode && hoveredNode.x > 700
                ? { insetInlineEnd: 'auto', insetInlineStart: '12px', insetBlockStart: '70px' }
                : undefined
          }
          onMouseLeave={() => setHovered(null)}
        >
          {hoveredNode && (
            <>
              <div className="decree-kicker" style={{ color: 'var(--clay-baked)' }}>
                {hoveredNode.region.toUpperCase()}
              </div>
              <strong className="display-font" style={{ fontSize: '0.96rem', color: 'var(--ink-900)' }}>
                {hoveredNode.name} — {hoveredNode.title}
              </strong>
              {showFog && !adjacentNodeIds.has(hoveredNode.id) ? (
                <p style={{ fontSize: '0.84rem', color: 'var(--ink-700)', marginBlockStart: '4px' }}>
                  Archive scribal links severed. Only distant coastal smoke or sailor rumor reaches the throne.
                </p>
              ) : (
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-700)', marginBlockStart: '4px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <div>
                    Status: <strong>{hoveredNode.status.toUpperCase()}</strong>
                    {(literacyTier >= 3 || archivistClarity) && ` • Stability ${hoveredNode.stability}% • Trust ${hoveredNode.trust}%`}
                  </div>
                  <div>
                    Exports: <strong>{hoveredNode.exports.join(', ').toUpperCase()}</strong> • Needs:{' '}
                    {hoveredNode.needs.join(', ')}
                  </div>
                  {interactive && !hoveredNode.isPlayer && (
                    <div style={{ color: 'var(--clay-baked)', fontStyle: 'italic' }}>
                      Click miniature to open connecting trade artery
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {hoveredRoute && (
            <>
              <div className="decree-kicker" style={{ color: 'var(--clay-baked)' }}>
                {hoveredRoute.kind === 'sea' ? 'MARITIME LANE' : 'OVERLAND CARAVAN'} • {hoveredRoute.status.toUpperCase()}
              </div>
              <strong className="display-font" style={{ fontSize: '0.96rem', color: 'var(--ink-900)' }}>
                {hoveredRoute.label}
              </strong>
              <div style={{ fontSize: '0.84rem', color: 'var(--ink-700)', marginBlockStart: '4px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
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

      {/* Tactical Intercept Wheel (Opens when clicking any Sea Peoples Fleet) */}
      {interactive && activeInterceptWave && (
        <div
          className="intercept-wheel-backdrop"
          onClick={() => setInterceptWaveId(null)}
        >
          <div
            className="intercept-wheel-shell"
            role="dialog"
            aria-label={`Tactical Intercept Wheel for ${activeInterceptWave.group} raiders`}
            onClick={(e) => e.stopPropagation()}
          >
            {wheelPlateSprite && (
              <img
                src={wheelPlateSprite}
                alt=""
                className="intercept-wheel-plate"
                aria-hidden="true"
                draggable={false}
              />
            )}
            <div className="intercept-wheel-center">
              <span className="decree-kicker" style={{ color: '#f4d582' }}>
                {activeInterceptWave.group.toUpperCase()}
              </span>
              <strong className="display-font" style={{ fontSize: '0.88rem', color: '#f7efe0', whiteSpace: 'nowrap' }}>
                {activeInterceptWave.scouted
                  ? `STR ${activeInterceptWave.strength}`
                  : 'STR ?'}
              </strong>
              <span style={{ fontSize: '0.68rem', color: '#d7c4a0' }}>
                {Math.max(0, activeInterceptWave.arrivesOnTurn - game.turn) === 0
                  ? 'Arriving Now'
                  : `In ${activeInterceptWave.arrivesOnTurn - game.turn} Season${activeInterceptWave.arrivesOnTurn - game.turn > 1 ? 's' : ''}`}
              </span>
              <button
                type="button"
                className="intercept-wheel-close"
                aria-label="Close intercept wheel"
                onClick={() => setInterceptWaveId(null)}
              >
                ×
              </button>
            </div>

            <button
              type="button"
              id="btn-wheel-shadow"
              className="intercept-spoke spoke-top"
              disabled={Boolean(activeInterceptWave.scouted) || scoutSkiffsLeft <= 0}
              onClick={() => {
                dispatch({ type: 'SHADOW_RAIDER_WAVE', waveId: activeInterceptWave.id });
              }}
            >
              {getUnitSprite('scout_skiff') && (
                <img src={getUnitSprite('scout_skiff')!} alt="" aria-hidden="true" />
              )}
              <span>
                {activeInterceptWave.scouted ? 'Scouted' : `Shadow (${scoutSkiffsLeft})`}
              </span>
            </button>

            <button
              type="button"
              id="btn-wheel-reroute"
              className="intercept-spoke spoke-left"
              aria-pressed={Boolean(game.warTable?.reroutedConvoysThisTurn)}
              onClick={() => {
                dispatch({
                  type: 'TOGGLE_CONVOYS_REROUTE',
                  enabled: !game.warTable?.reroutedConvoysThisTurn,
                });
              }}
            >
              {getUnitSprite('merchant_barge') && (
                <img src={getUnitSprite('merchant_barge')!} alt="" aria-hidden="true" />
              )}
              <span>
                {game.warTable?.reroutedConvoysThisTurn ? 'Direct Sea' : 'Reroute -65%'}
              </span>
            </button>

            <button
              type="button"
              id="btn-wheel-trap"
              className="intercept-spoke spoke-right"
              disabled={!canArmTrap}
              onClick={() => {
                dispatch({ type: 'ARM_HARBOR_CHAIN_TRAP' });
                setInterceptWaveId(null);
              }}
            >
              {harborChainSprite && (
                <img src={harborChainSprite} alt="" aria-hidden="true" />
              )}
              <span>
                {game.warTable?.harborChainTrapArmed
                  ? 'Trap Armed'
                  : `Chain (${HARBOR_TRAP_BRONZE}B/${HARBOR_TRAP_TIMBER}T)`}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Refugee Camp Parchment Decision Card */}
      {interactive && campOpen && activeCamp && (
        <div
          className="refugee-camp-card"
          role="dialog"
          aria-label={`Refugee camp from ${activeCamp.originName}`}
        >
          <div className="stepper-row" style={{ marginBlockEnd: '4px' }}>
            <span className="decree-kicker" style={{ color: 'var(--crimson-600)' }}>
              DISPLACED FAMILIES • {activeCamp.originName.toUpperCase()}
            </span>
            <button
              type="button"
              className="map-corner-btn"
              aria-label="Close refugee camp card"
              onClick={() => setCampOpen(false)}
            >
              ×
            </button>
          </div>
          <h3 className="display-font" style={{ fontSize: '1.02rem', color: 'var(--ink-900)', marginBlockEnd: '4px' }}>
            {activeCamp.families} Families Wait Outside Your Gate
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--ink-700)', marginBlockEnd: '10px', lineHeight: 1.35 }}>
            Refugee potters, sailors, and smiths fleeing {activeCamp.originName} have pitched linen tents beside your outer ditch. How does the crown answer?
          </p>
          <div className="refugee-camp-actions">
            <button
              type="button"
              id="btn-camp-open"
              className="btn-primary-cta"
              onClick={() => {
                dispatch({ type: 'RESOLVE_REFUGEE_CAMP', choice: 'open_gate' });
                setCampOpen(false);
              }}
            >
              Open Inner Gate (-30 Grain → +1 Iron, +6 Mandate)
            </button>
            <button
              type="button"
              id="btn-camp-levy"
              className="btn-subtle"
              onClick={() => {
                dispatch({ type: 'RESOLVE_REFUGEE_CAMP', choice: 'levy_militia' });
                setCampOpen(false);
              }}
            >
              Levy Outer Militia (+12 Walls, +8 Bronze, -8 Mandate)
            </button>
            <button
              type="button"
              id="btn-camp-barter"
              className="btn-dismantle"
              onClick={() => {
                dispatch({ type: 'RESOLVE_REFUGEE_CAMP', choice: 'barter_away' });
                setCampOpen(false);
              }}
            >
              Barter & Turn Away (+45 Silver, +10 Bronze, -10 Mandate)
            </button>
          </div>
        </div>
      )}

      {/* Floating Dragged Miniature Following Cursor */}
      {draggingMapToken && (
        <div
          className="war-token-drag-ghost"
          aria-hidden="true"
          style={{
            left: `${draggingMapToken.x}px`,
            top: `${draggingMapToken.y}px`,
          }}
        >
          <img
            src={
              getUnitSprite(
                draggingMapToken.kind === 'galley'
                  ? 'galley_idle'
                  : draggingMapToken.kind === 'chariot'
                    ? 'chariot_idle'
                    : draggingMapToken.kind === 'scout'
                      ? 'scout_skiff'
                      : 'merchant_barge',
              ) ?? ''
            }
            alt=""
            draggable={false}
          />
          <span className="war-token-drag-label">
            {draggingMapToken.kind === 'galley'
              ? 'Drop on Sea Lane'
              : draggingMapToken.kind === 'chariot'
                ? 'Drop on Land Road'
                : draggingMapToken.kind === 'scout'
                  ? 'Drop on Raider Fleet'
                  : 'Drop on Trade Route'}
          </span>
        </div>
      )}

      {!cropMapOnly && (
        <div className={isFullScreenTable ? 'map-floating-controls' : 'map-legend'}>
          {!isFullScreenTable && (
            <span>
              <strong>Inlaid Threads:</strong> Copper • Tin • Grain • Snapped
            </span>
          )}
          <div className="map-controls-bar">
            {!isFullScreenTable && (
              <span className="tabular">
                In Transit: <strong>{game.inTransit.length}</strong>
              </span>
            )}
            {interactive && (
              <>
                <button
                  type="button"
                  id="btn-map-tilt-toggle"
                  className="map-corner-btn"
                  aria-pressed={tilted25D}
                  onClick={() => setTilted25D((t) => !t)}
                >
                  {tilted25D ? 'Diorama' : 'Flat Map'}
                </button>
                <button
                  type="button"
                  id="btn-map-ash-toggle"
                  className="map-corner-btn"
                  onClick={() => setMotionPaused((p) => !p)}
                >
                  {motionPaused ? 'Resume Ash' : 'Pause Ash'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
