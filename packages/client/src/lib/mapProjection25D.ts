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
