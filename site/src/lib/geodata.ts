/** Build-time access to the area outlines and per-area regions. Never imported by client scripts. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type * as GeoJSON from "geojson";
import { getIndex, getStation } from "./data";
import { regionOf, type Region } from "./region";
import type { AreaProps } from "./types";
import { getScorecards } from "./scores";

export type Areas = GeoJSON.FeatureCollection<GeoJSON.Geometry, AreaProps>;

let areas: Areas | undefined;
export function getAreas(): Areas {
  return (areas ??= JSON.parse(
    readFileSync(join(process.cwd(), "public", "data", "areas.geojson"), "utf-8"),
  ) as Areas);
}

const KEEP = ["id", "name", "muni", "party", "rate", "pm25", "protests"] as const;
function pick(p: AreaProps): AreaProps {
  const out: Record<string, unknown> = {};
  for (const k of KEEP) if (p[k] !== undefined) out[k] = p[k];
  return out as unknown as AreaProps;
}

const regions = new Map<string, Region<AreaProps>>();
export function getRegion(id: string): Region<AreaProps> {
  let r = regions.get(id);
  if (!r) {
    const s = getStation(id);
    r = regionOf(id, getAreas(), {
      lat: s.lat,
      lon: s.lon,
      neighbours: s.neighbours.map((n) => n.id),
      rows: new Map(getIndex().map((row) => [row.id, row])),
    });
    // Only what the area maps read: the rest stays in the national file for the home page.
    const cards = getScorecards();
    r.features = r.features.map((f) => ({
      ...f,
      properties: { ...pick(f.properties), violent: cards.get(f.properties.id)?.violent?.pct ?? -1 },
    }));
    regions.set(id, r);
  }
  return r;
}

/** Whether the area has an official outline to draw. */
export function hasOutline(id: string): boolean {
  return getAreas().features.some((f) => f.properties.id === id && f.geometry);
}
