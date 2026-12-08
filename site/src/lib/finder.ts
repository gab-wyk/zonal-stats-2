/**
 * Area finder: rank areas by what a person cares about. Pure functions, shared by the
 * build (persona rankings) and the browser (the finder page).
 */

import { MIN_RANKED_RESIDENTS } from "./scale";
import type { DataStatus, Nonresidential } from "./types";

/** One area as the finder sees it. Readings are 0-100 percentiles; null = no figure. */
export interface FinderRow {
  id: string;
  name: string;
  district: string;
  province: string;
  population: number | null;
  /** Data status and non-residential flag (lib/scale.ts); absent in old rows means "ok", residential. */
  status?: DataStatus;
  nonres?: Nonresidential | null;
  /** May appear in rankings and finder results: rated, residential, at least 5,000 residents. */
  ok?: boolean;
  /** Share of rated areas with less violent crime (higher = worse), murder weighted most. */
  violent: number | null;
  property: number | null;
  /** Share of rated areas with a lower murder rate (higher = worse). */
  murder?: number | null;
  /** Category, not a percentile: 25 improving ... 75 worsening. */
  trend: number | null;
  amenities: number | null;
  lively: number | null;
  /** Category, not a percentile: from the Auditor-General outcome. */
  gov: number | null;
  /** National rank of the matric pass rate; only for areas with at least three matric schools. */
  schools?: number | null;
  /** Percentile of the municipality's household services, Census 2022 (higher = better). */
  services?: number | null;
  /** Percentile of closeness to a train station (higher = closer). */
  rail?: number | null;
  /** Straight-line km to the nearest hospital. */
  hospital?: number | null;
}

export type Factor =
  | "violent"
  | "murder"
  | "property"
  | "trend"
  | "amenities"
  | "schools"
  | "services"
  | "rail"
  | "gov"
  | "quiet"
  | "lively";

export type Weights = Partial<Record<Factor, number>>;

/** Minimums an area must meet before a preset ranks it at all. */
export interface Floors {
  /** Highest violent-crime percentile allowed (60 = no "High" or "Very high"). */
  violentMax?: number;
  amenitiesMin?: number;
  servicesMin?: number;
  hospitalKmMax?: number;
}

export const FACTORS: { key: Factor; label: string; help: string }[] = [
  {
    key: "violent",
    label: "Low violent crime",
    help: "Murder, rape, armed robbery, serious assault and carjacking, murder weighted most",
  },
  { key: "murder", label: "Low murder rate", help: "Murders per resident" },
  {
    key: "property",
    label: "Low recorded burglary and car crime",
    help: "Home burglary and theft from cars; often under-reported when few homes are insured",
  },
  { key: "trend", label: "Crime falling", help: "Ten-year trend and the last 12 months" },
  {
    key: "amenities",
    label: "Everyday places close by",
    help: "Clinics, shops, transport stops, parks and libraries",
  },
  {
    key: "schools",
    label: "Good matric results",
    help: "Combined pass rate; needs at least three schools that wrote matric",
  },
  {
    key: "services",
    label: "Reliable basic services",
    help: "Water, toilets, power and refuse in the municipality (Census 2022)",
  },
  { key: "rail", label: "Train station nearby", help: "Distance to the nearest passenger station" },
  { key: "gov", label: "Well-run municipality", help: "Auditor-General outcome and water cuts" },
  { key: "quiet", label: "Dark and quiet at night", help: "Less light after dark, seen from space" },
  { key: "lively", label: "Brightly lit at night", help: "More light after dark, seen from space" },
];

export const PRESETS: { key: string; label: string; blurb: string; weights: Weights; floors: Floors }[] = [
  {
    key: "families",
    label: "Families",
    blurb:
      "Low violent crime, murder above all; good schools, shops and a hospital within reach. Areas with high violent crime, few amenities or poor services are left out.",
    weights: { violent: 3, murder: 2, property: 1, trend: 1, amenities: 2, schools: 2, services: 1, gov: 1 },
    floors: { violentMax: 60, amenitiesMin: 30, servicesMin: 30, hospitalKmMax: 30 },
  },
  {
    key: "young-professionals",
    label: "Young professionals",
    blurb: "Close to shops and transport, brightly lit, and violent crime no worse than average.",
    weights: { violent: 2, murder: 1, property: 1, trend: 1, amenities: 3, lively: 2, rail: 1 },
    floors: { violentMax: 60, amenitiesMin: 50, servicesMin: 30 },
  },
  {
    key: "retirees",
    label: "Retirees",
    blurb: "Low crime of every kind, a hospital within 25 km, and the basics close by.",
    weights: { violent: 3, murder: 2, property: 2, trend: 1, amenities: 2, services: 1, gov: 1 },
    floors: { violentMax: 60, amenitiesMin: 30, servicesMin: 30, hospitalKmMax: 25 },
  },
  {
    key: "safety",
    label: "Safety first",
    blurb: "Mostly crime, murder weighted most, in places with at least some everyday amenities.",
    weights: { violent: 3, murder: 3, property: 1, trend: 2 },
    floors: { amenitiesMin: 20, servicesMin: 20 },
  },
];

/** "Goodness" (0-100, higher = better for the person) of one factor for one area. */
function good(r: FinderRow, f: Factor): number | null {
  switch (f) {
    case "violent":
      return r.violent === null ? null : 100 - r.violent;
    case "murder":
      return r.murder === null || r.murder === undefined ? null : 100 - r.murder;
    case "property":
      return r.property === null ? null : 100 - r.property;
    case "trend":
      return r.trend === null ? null : 100 - r.trend;
    case "amenities":
      return r.amenities;
    case "gov":
      return r.gov;
    case "schools":
      return r.schools ?? null;
    case "services":
      return r.services ?? null;
    case "rail":
      return r.rail ?? null;
    case "quiet":
      return r.lively === null ? null : 100 - r.lively;
    case "lively":
      return r.lively;
  }
}

export interface Match {
  /** 0-100 over the factors that have a figure. */
  m: number;
  /** Weighted factors that had no figure for this area and were left out of its match. */
  missing: Factor[];
  /** How many weighted factors there were. */
  of: number;
}

/**
 * Match (0-100) of an area to a set of weights. Missing figures are left out, not scored as the
 * worst: the match is over the factors the area has, and `missing` says which were absent. An
 * area with no violent-crime figure is never matched when safety is weighted.
 */
export function matchDetail(r: FinderRow, w: Weights): Match | null {
  let sum = 0;
  let total = 0;
  let of = 0;
  const missing: Factor[] = [];
  for (const [f, weight] of Object.entries(w) as [Factor, number][]) {
    if (!weight) continue;
    of++;
    const g = good(r, f);
    if (g === null) {
      if (f === "violent" || f === "property" || f === "murder") return null;
      missing.push(f);
      continue;
    }
    sum += g * weight;
    total += weight;
  }
  return total ? { m: Math.round(sum / total), missing, of } : null;
}

export function match(r: FinderRow, w: Weights): number | null {
  return matchDetail(r, w)?.m ?? null;
}

/** Does an area meet a preset's minimums? A missing figure fails a floor: we can't vouch for it. */
export function meetsFloors(r: FinderRow, f: Floors | undefined): boolean {
  if (!f) return true;
  if (f.violentMax !== undefined && (r.violent === null || r.violent > f.violentMax)) return false;
  if (f.amenitiesMin !== undefined && (r.amenities === null || r.amenities < f.amenitiesMin)) return false;
  if (f.servicesMin !== undefined && (r.services ?? null) !== null && r.services! < f.servicesMin)
    return false;
  if (
    f.hospitalKmMax !== undefined &&
    (r.hospital === null || r.hospital === undefined || r.hospital > f.hospitalKmMax)
  )
    return false;
  return true;
}

export const MIN_RESIDENTS = MIN_RANKED_RESIDENTS;

export const METROS: { district: string; name: string; slug: string }[] = [
  { district: "City of Cape Town District", name: "Cape Town", slug: "cape-town" },
  { district: "Johannesburg District", name: "Johannesburg", slug: "johannesburg" },
  { district: "eThekwini District", name: "Durban (eThekwini)", slug: "durban" },
  { district: "Tshwane District", name: "Pretoria (Tshwane)", slug: "pretoria" },
  { district: "Ekurhuleni District", name: "Ekurhuleni (East Rand)", slug: "ekurhuleni" },
  { district: "Nelson Mandela District", name: "Gqeberha (Nelson Mandela Bay)", slug: "gqeberha" },
  { district: "Buffalo City District", name: "East London (Buffalo City)", slug: "east-london" },
  { district: "Mangaung District", name: "Bloemfontein (Mangaung)", slug: "bloemfontein" },
];

/** May the row be ranked: rated, residential and big enough. Old rows without flags use population. */
export function rankableRow(r: FinderRow, minResidents = MIN_RESIDENTS): boolean {
  if (r.ok === false) return false;
  if ((r.status ?? "ok") !== "ok" || (r.nonres ?? null) !== null) return false;
  return (r.population ?? 0) >= minResidents;
}

/**
 * Rank areas for a set of weights. Factors that are the same for every area in the pool (a metro's
 * council and services, say) are dropped: they can't tell its areas apart.
 */
export function rank(rows: FinderRow[], w: Weights, minResidents = MIN_RESIDENTS, floors?: Floors) {
  const pool = rows.filter((r) => rankableRow(r, minResidents));
  const used: Weights = {};
  for (const [f, weight] of Object.entries(w) as [Factor, number][]) {
    if (!weight) continue;
    const vals = new Set(pool.map((r) => good(r, f)).filter((v) => v !== null));
    if (vals.size > 1 || f === "violent" || f === "property" || f === "murder") used[f] = weight;
  }
  return pool
    .filter((r) => meetsFloors(r, floors))
    .map((r) => ({ r, d: matchDetail(r, used) }))
    .filter((x): x is { r: FinderRow; d: Match } => x.d !== null)
    .map((x) => ({ r: x.r, m: x.d.m, missing: x.d.missing, of: x.d.of }))
    .sort((a, b) => b.m - a.m || (b.r.population ?? 0) - (a.r.population ?? 0));
}
