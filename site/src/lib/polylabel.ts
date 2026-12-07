/**
 * Where to put an area's name: the pole of inaccessibility of its largest part,
 * the point inside the polygon furthest from its edge (Mapbox's polylabel
 * algorithm, condensed). Centroids fall outside crescent or C-shaped areas,
 * which are common along coasts and rivers; this point never does.
 */
type Ring = [number, number][];
type Poly = Ring[];

function segDistSq(px: number, py: number, a: [number, number], b: [number, number]): number {
  let [x, y] = a;
  let dx = b[0] - x;
  let dy = b[1] - y;
  if (dx !== 0 || dy !== 0) {
    const t = ((px - x) * dx + (py - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) [x, y] = b;
    else if (t > 0) {
      x += dx * t;
      y += dy * t;
    }
  }
  dx = px - x;
  dy = py - y;
  return dx * dx + dy * dy;
}

/** Signed distance from a point to the polygon outline: positive inside. */
function pointToPolygon(x: number, y: number, poly: Poly): number {
  let inside = false;
  let min = Infinity;
  for (const ring of poly) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i] as [number, number];
      const b = ring[j] as [number, number];
      if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
      min = Math.min(min, segDistSq(x, y, a, b));
    }
  }
  return (inside ? 1 : -1) * Math.sqrt(min);
}

interface Cell {
  x: number;
  y: number;
  h: number;
  d: number;
  max: number;
}

function cell(x: number, y: number, h: number, poly: Poly): Cell {
  const d = pointToPolygon(x, y, poly);
  return { x, y, h, d, max: d + h * Math.SQRT2 };
}

/** Area of a ring (shoelace, absolute, in squared degrees). */
export function ringArea(ring: Ring): number {
  let s = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i] as [number, number];
    const b = ring[j] as [number, number];
    s += (b[0] - a[0]) * (b[1] + a[1]);
  }
  return Math.abs(s / 2);
}

export function polylabel(poly: Poly, precision = 0.002): [number, number] {
  const outer = poly[0];
  if (!outer?.length) return [0, 0];
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const [x, y] of outer) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  const w = maxX - minX;
  const hgt = maxY - minY;
  const size = Math.min(w, hgt);
  if (size === 0) return [minX, minY];
  let h = size / 2;
  // A plain array kept sorted by `max` is fast enough for a few thousand cells.
  const queue: Cell[] = [];
  const push = (c: Cell) => {
    let lo = 0,
      hi = queue.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((queue[mid] as Cell).max < c.max) lo = mid + 1;
      else hi = mid;
    }
    queue.splice(lo, 0, c);
  };
  for (let x = minX; x < maxX; x += size)
    for (let y = minY; y < maxY; y += size) push(cell(x + h, y + h, h, poly));
  // Start from the bounding-box centre; it is often good already.
  let best = cell(minX + w / 2, minY + hgt / 2, 0, poly);
  let guard = 0;
  while (queue.length && guard++ < 5000) {
    const c = queue.pop() as Cell;
    if (c.d > best.d) best = c;
    if (c.max - best.d <= precision) continue;
    h = c.h / 2;
    push(cell(c.x - h, c.y - h, h, poly));
    push(cell(c.x + h, c.y - h, h, poly));
    push(cell(c.x - h, c.y + h, h, poly));
    push(cell(c.x + h, c.y + h, h, poly));
  }
  return [best.x, best.y];
}

/** Label point and size (squared degrees) of a Polygon or MultiPolygon. */
export function labelPoint(geom: {
  type: string;
  coordinates?: unknown;
}): { at: [number, number]; size: number } | null {
  let polys: Poly[] = [];
  if (geom.type === "Polygon") polys = [geom.coordinates as Poly];
  else if (geom.type === "MultiPolygon") polys = geom.coordinates as Poly[];
  else return null;
  let biggest: Poly | undefined;
  let best = -1;
  let total = 0;
  for (const p of polys) {
    const a = p[0] ? ringArea(p[0]) : 0;
    total += a;
    if (a > best) {
      best = a;
      biggest = p;
    }
  }
  if (!biggest) return null;
  const size = Math.sqrt(best);
  return { at: polylabel(biggest, Math.max(1e-4, size / 50)), size: total };
}
