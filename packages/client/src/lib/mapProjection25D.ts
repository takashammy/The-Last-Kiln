/**
 * Exact 2D-to-2.5D diorama perspective projection for the Eastern Mediterranean
 * Relief Map over logical 1000 x 560 coordinates.
 *
 * All simulation coordinates, Bezier trade splines, city click hitboxes, and
 * burning-city smoke halos project through the same homography so 14-degree
 * diorama mode stays pixel-exact with zero skewed hit targets.
 */

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 560;

export interface ProjectedPoint {
  x: number;
  y: number;
  scale: number;
}

export function projectMapPoint(x: number, y: number, tilted: boolean): ProjectedPoint {
  if (!tilted) {
    return { x, y, scale: 1 };
  }

  const u = x / MAP_WIDTH; // 0..1
  const v = Math.max(0, Math.min(1, y / MAP_HEIGHT)); // 0..1

  // Perspective foreshortening: top (Anatolia) narrows to 0.88x, bottom (Nile Delta) widens to 1.04x
  const perspV = Math.pow(v, 1.08);
  const scale = 0.88 + perspV * 0.16; // 0.88 -> 1.04
  const px = MAP_WIDTH * 0.5 + (u - 0.5) * MAP_WIDTH * scale;
  const py = 32 + perspV * 500; // [32..532] leaves crisp beveled limestone slab edges

  return {
    x: Math.round(px * 10) / 10,
    y: Math.round(py * 10) / 10,
    scale: Math.round(scale * 1000) / 1000,
  };
}

export function evalQuadBezier(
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

export function buildProjectedRoutePath(
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  tilted: boolean,
  segments = 14,
): string {
  if (!tilted) {
    return `M ${x0} ${y0} Q ${cx} ${cy} ${x1} ${y1}`;
  }
  const cmds: string[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = evalQuadBezier(x0, y0, cx, cy, x1, y1, t);
    const p = projectMapPoint(pt.x, pt.y, true);
    cmds.push(`${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`);
  }
  return cmds.join(' ');
}

export function projectPolygonPoints(
  pts: ReadonlyArray<readonly [number, number]>,
  tilted: boolean,
): string {
  return pts
    .map(([x, y]) => {
      const p = projectMapPoint(x, y, tilted);
      return `${p.x},${p.y}`;
    })
    .join(' ');
}

export function getSlabTrapezoidCorners(tilted: boolean): {
  tl: ProjectedPoint;
  tr: ProjectedPoint;
  br: ProjectedPoint;
  bl: ProjectedPoint;
  polygonPoints: string;
  frontBevelPoints: string;
} {
  const tl = projectMapPoint(0, 0, tilted);
  const tr = projectMapPoint(MAP_WIDTH, 0, tilted);
  const br = projectMapPoint(MAP_WIDTH, MAP_HEIGHT, tilted);
  const bl = projectMapPoint(0, MAP_HEIGHT, tilted);

  const polygonPoints = `${tl.x},${tl.y} ${tr.x},${tr.y} ${br.x},${br.y} ${bl.x},${bl.y}`;
  const bevelDepth = tilted ? 16 : 0;
  const frontBevelPoints = `${bl.x},${bl.y} ${br.x},${br.y} ${br.x - 4},${br.y + bevelDepth} ${bl.x + 4},${bl.y + bevelDepth}`;

  return { tl, tr, br, bl, polygonPoints, frontBevelPoints };
}

/**
 * Calibrated 1600x900 full-table coordinates matching the natural tilted
 * wooden war-table perspective of bg_03_relief_map_1440p.webp (2560x1440).
 */
export const TABLE_WIDTH = 1600;
export const TABLE_HEIGHT = 900;

export const TABLE_NODE_COORDS: Record<string, ProjectedPoint> = {
  mycenae: { x: 405, y: 425, scale: 0.94 },
  hattusa: { x: 915, y: 345, scale: 0.88 },
  alashiya: { x: 875, y: 492, scale: 1.0 },
  ugarit: { x: 1006, y: 482, scale: 1.0 },
  carchemish: { x: 1115, y: 442, scale: 0.96 },
  assyria: { x: 1225, y: 488, scale: 1.0 },
  pi_ramesses: { x: 802, y: 650, scale: 1.12 },
};

export function getTableNodePoint(nodeId: string, fallbackX: number, fallbackY: number): ProjectedPoint {
  const exact = TABLE_NODE_COORDS[nodeId];
  if (exact) return exact;
  // Fallback linear mapping inside the wooden map frame [240..1360, 260..710]
  const u = Math.max(0, Math.min(1, fallbackX / MAP_WIDTH));
  const v = Math.max(0, Math.min(1, fallbackY / MAP_HEIGHT));
  return {
    x: Math.round(240 + u * 1120),
    y: Math.round(260 + v * 450),
    scale: Math.round((0.88 + v * 0.24) * 100) / 100,
  };
}

export function getTableRouteControl(
  fromPt: ProjectedPoint,
  toPt: ProjectedPoint,
  kind: 'sea' | 'land',
): { x: number; y: number } {
  const mx = (fromPt.x + toPt.x) * 0.5;
  const my = (fromPt.y + toPt.y) * 0.5;
  const dx = toPt.x - fromPt.x;
  const dy = toPt.y - fromPt.y;
  const dist = Math.hypot(dx, dy) || 1;
  // Sea routes bow gracefully south/west into the Mediterranean basin; land routes bow gently north
  const bend = kind === 'sea' ? Math.min(72, dist * 0.16) : -Math.min(40, dist * 0.12);
  return {
    x: Math.round(mx - (dy / dist) * bend * 0.35),
    y: Math.round(my + bend),
  };
}

export function getTableRaiderPoint(targetNodeId: string, turnsAway: number, index: number): ProjectedPoint {
  const target = TABLE_NODE_COORDS[targetNodeId] ?? { x: 1006, y: 482, scale: 1.0 };
  const clamped = Math.max(0, Math.min(4, turnsAway));
  // Sea Peoples armadas approach from the western/central Mediterranean sea basin
  const originX = 480 + (index % 3) * 58;
  const originY = 545 + (index % 2) * 34;
  const t = 1 - clamped / 4.5;
  const x = originX + (target.x - originX) * Math.min(0.84, Math.max(0.18, t));
  const y = originY + (target.y - originY) * Math.min(0.84, Math.max(0.18, t));
  return {
    x: Math.round(x),
    y: Math.round(y),
    scale: Math.round((0.92 + ((y - 300) / 400) * 0.18) * 100) / 100,
  };
}
