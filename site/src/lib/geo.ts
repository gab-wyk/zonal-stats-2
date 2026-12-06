/** Distance and nearest-station search. Unit-tested. */

export interface Point {
  lat: number;
  lon: number;
}

const R_KM = 6371.0088;

export function haversineKm(a: Point, b: Point): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function nearest<T extends { lat: number | null; lon: number | null }>(
  origin: Point,
  items: readonly T[],
  count = 3,
): { item: T; km: number }[] {
  const out: { item: T; km: number }[] = [];
  for (const item of items) {
    if (item.lat === null || item.lon === null) continue;
    out.push({ item, km: haversineKm(origin, { lat: item.lat, lon: item.lon }) });
  }
  return out.sort((a, b) => a.km - b.km).slice(0, count);
}

/** Rough South Africa bounding box: rejects geocoder hits that landed abroad. */
export function inSouthAfrica(p: Point): boolean {
  return p.lat <= -22 && p.lat >= -35.2 && p.lon >= 16 && p.lon <= 33.2;
}

type Ring = number[][];
type PolygonCoords = Ring[];

/** Even-odd ray test of a [lon, lat] point against one ring. */
function inRing(lon: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i] as [number, number];
    const [xj, yj] = ring[j] as [number, number];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inPolygon(lon: number, lat: number, poly: PolygonCoords): boolean {
  const [outer, ...holes] = poly;
  if (!outer || !inRing(lon, lat, outer)) return false;
  return !holes.some((h) => inRing(lon, lat, h));
}

interface AreaLike<P> {
  geometry: { type: string; coordinates?: unknown } | null;
  properties: P;
}

/** The first feature whose Polygon or MultiPolygon contains the point, if any. */
export function containingArea<P>(p: Point, features: readonly AreaLike<P>[]): AreaLike<P> | undefined {
  return features.find((f) => {
    const g = f.geometry;
    if (!g) return false;
    if (g.type === "Polygon") return inPolygon(p.lon, p.lat, g.coordinates as PolygonCoords);
    if (g.type === "MultiPolygon")
      return (g.coordinates as PolygonCoords[]).some((poly) => inPolygon(p.lon, p.lat, poly));
    return false;
  });
}
