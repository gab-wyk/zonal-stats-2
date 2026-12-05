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
