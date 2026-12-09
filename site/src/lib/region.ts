/**
 * Per-area map data, cut at build time from the national outlines so an area page
 * never downloads the whole country (about 3.4 MB) to draw one suburb.
 *
 * A region holds the area, every outline whose box falls in a generous frame around
 * it (so the "here and next door" maps and a zoomed-out profile still show their
 * surroundings), its listed neighbours and the rest of its municipality (for the
 * council map). Pure functions: unit-tested in tests/region.test.ts.
 */
import type * as GeoJSON from "geojson";

export type Box = [number, number, number, number]; // [west, south, east, north]

export interface RegionRow {
  province: string;
  places: string[];
}

export interface Region<P extends { id: string; muni?: string | null }> {
  type: "FeatureCollection";
  features: GeoJSON.Feature<GeoJSON.Geometry, P>[];
  /** What the map tooltips need from data/index.json, for the areas in this file only. */
  rows: Record<string, RegionRow>;
}

/** The bounding box of a Polygon or MultiPolygon, or null for anything else. */
export function boxOf(g: GeoJSON.Geometry | null | undefined): Box | null {
  if (!g) return null;
  let rings: GeoJSON.Position[][] = [];
  if (g.type === "Polygon") rings = g.coordinates;
  else if (g.type === "MultiPolygon") rings = g.coordinates.flat();
  else return null;
  let w = Infinity;
  let s = Infinity;
  let e = -Infinity;
  let n = -Infinity;
  for (const ring of rings)
    for (const [x, y] of ring as [number, number][]) {
      if (x < w) w = x;
      if (x > e) e = x;
      if (y < s) s = y;
      if (y > n) n = y;
    }
  return Number.isFinite(w) ? [w, s, e, n] : null;
}

/** A box grown about its centre by `k`, and to at least `min` degrees each way from the centre. */
export function grow([w, s, e, n]: Box, k: number, min: number): Box {
  const cx = (w + e) / 2;
  const cy = (s + n) / 2;
  const hw = Math.max(((e - w) / 2) * k, min);
  const hh = Math.max(((n - s) / 2) * k, min);
  return [cx - hw, cy - hh, cx + hw, cy + hh];
}

export function overlaps(a: Box, b: Box): boolean {
  return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
}

/** Douglas-Peucker on one ring, in degrees; keeps the ring closed and at least four points. */
export function simplifyRing(ring: GeoJSON.Position[], tol: number): GeoJSON.Position[] {
  if (ring.length <= 4 || tol <= 0) return ring;
  const keep = new Uint8Array(ring.length);
  keep[0] = keep[ring.length - 1] = 1;
  const stack: [number, number][] = [[0, ring.length - 1]];
  const t2 = tol * tol;
  while (stack.length) {
    const [a, b] = stack.pop() as [number, number];
    const [ax, ay] = ring[a] as [number, number];
    const [bx, by] = ring[b] as [number, number];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let worst = -1;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = ring[i] as [number, number];
      let d2: number;
      if (len2 === 0) d2 = (px - ax) ** 2 + (py - ay) ** 2;
      else {
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
        d2 = (px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2;
      }
      if (d2 > worst) {
        worst = d2;
        at = i;
      }
    }
    if (at > 0 && worst > t2) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  const out = ring.filter((_, i) => keep[i]);
  return out.length >= 4 ? out : ring;
}

/** A Polygon or MultiPolygon with every ring simplified; anything else unchanged. */
export function simplify(g: GeoJSON.Geometry, tol: number): GeoJSON.Geometry {
  if (g.type === "Polygon")
    return { type: "Polygon", coordinates: g.coordinates.map((r) => simplifyRing(r, tol)) };
  if (g.type === "MultiPolygon")
    return {
      type: "MultiPolygon",
      coordinates: g.coordinates.map((p) => p.map((r) => simplifyRing(r, tol))),
    };
  return g;
}

/** Cache boxes across the 1,174 calls at build time. */
const boxes = new WeakMap<object, Box | null>();
function cachedBox(f: GeoJSON.Feature): Box | null {
  if (!boxes.has(f)) boxes.set(f, boxOf(f.geometry));
  return boxes.get(f) ?? null;
}

export function regionOf<P extends { id: string; muni?: string | null }>(
  id: string,
  fc: { features: GeoJSON.Feature<GeoJSON.Geometry, P>[] },
  opts: {
    lat: number | null;
    lon: number | null;
    neighbours: string[];
    rows: Map<string, { province: string; places?: string[] }>;
  },
): Region<P> {
  const self = fc.features.find((f) => f.properties.id === id);
  const own = self ? cachedBox(self) : null;
  const centre: Box | null =
    opts.lat !== null && opts.lon !== null ? [opts.lon, opts.lat, opts.lon, opts.lat] : null;
  const seed = own ?? centre;
  // Three times the area each way (the topic maps frame 2.2x), and at least ~15 km.
  const frame = seed ? grow(seed, 3, 0.15) : null;
  const keep = new Set(opts.neighbours);
  keep.add(id);
  const muni = self?.properties.muni ?? null;
  // The area keeps its full detail (the profile map zooms in on it). Its neighbours are
  // simplified to ~20 m, which no one sees at a zoom that shows them whole; the outlines
  // further out only frame the picture, so they go to ~1/600 of the frame, and the rest of
  // a big municipality (for the council map, framed on the whole municipality) to ~1/600 of that.
  const size = (b: Box) => Math.max(b[2] - b[0], b[3] - b[1]);
  const inFrame = (f: GeoJSON.Feature<GeoJSON.Geometry, P>) => {
    const b = cachedBox(f);
    return frame !== null && b !== null && overlaps(frame, b);
  };
  const chosen = fc.features.filter(
    (f) => keep.has(f.properties.id) || (muni && f.properties.muni === muni) || inFrame(f),
  );
  const muniBox = chosen
    .filter((f) => muni && f.properties.muni === muni)
    .map((f) => cachedBox(f))
    .reduce<Box | null>(
      (a, b) =>
        b === null
          ? a
          : a === null
            ? b
            : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])],
      null,
    );
  const near = frame ? size(frame) / 600 : 0;
  const far = Math.max(near, muniBox ? size(muniBox) / 600 : 0);
  const features = chosen.map((f) => {
    if (f.properties.id === id || !f.geometry) return f;
    const tol = keep.has(f.properties.id) ? Math.min(near, 0.0002) : inFrame(f) ? near : far;
    return { ...f, geometry: simplify(f.geometry, tol) };
  });
  const rows: Record<string, RegionRow> = {};
  for (const f of features) {
    const r = opts.rows.get(f.properties.id);
    if (r) rows[f.properties.id] = { province: r.province, places: (r.places ?? []).slice(0, 3) };
  }
  return { type: "FeatureCollection", features, rows };
}
