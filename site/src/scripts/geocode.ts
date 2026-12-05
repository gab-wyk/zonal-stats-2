/**
 * Address lookup with OpenStreetMap Nominatim.
 * Usage policy (https://operations.osmfoundation.org/policies/nominatim/): no
 * autocomplete, at most one request per second, attribution shown. We only
 * call it when the user submits, and remember answers for the session.
 */
import { inSouthAfrica, type Point } from "../lib/geo";

const ENDPOINT = "https://nominatim.openstreetmap.org/search";
const cache = new Map<string, GeoHit | null>();
let last = 0;

export interface GeoHit extends Point {
  label: string;
}

export async function geocode(query: string): Promise<GeoHit | null> {
  const key = query.trim().toLowerCase();
  if (cache.has(key)) return cache.get(key) ?? null;
  const wait = 1100 - (Date.now() - last);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  last = Date.now();
  const params = new URLSearchParams({ q: query, format: "jsonv2", limit: "1", countrycodes: "za" });
  const res = await fetch(`${ENDPOINT}?${params}`, {
    headers: { Accept: "application/json", "Accept-Language": "en" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Address lookup failed (HTTP ${res.status})`);
  const data = (await res.json()) as { lat: string; lon: string; display_name: string }[];
  const first = data[0];
  const hit = first ? { lat: Number(first.lat), lon: Number(first.lon), label: first.display_name } : null;
  const ok = hit && inSouthAfrica(hit) ? hit : null;
  cache.set(key, ok);
  return ok;
}
