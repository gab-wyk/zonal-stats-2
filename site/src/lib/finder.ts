/**
 * Area finder: rank areas by what a person cares about. Pure functions, shared by the
 * build (persona rankings) and the browser (the finder page).
 */

/** One area as the finder sees it. Readings are 0-100 percentiles; null = no figure. */
export interface FinderRow {
  id: string;
  name: string;
  district: string;
  province: string;
  population: number | null;
  /** Share of areas with less violent crime (higher = worse). */
  violent: number | null;
  property: number | null;
  /** 25 improving ... 75 worsening. */
  trend: number | null;
  amenities: number | null;
  lively: number | null;
  gov: number | null;
  /** Percentile of the area's combined matric pass rate (higher = better). */
  schools?: number | null;
  /** Percentile of the municipality's household services, Census 2022 (higher = better). */
  services?: number | null;
  /** Percentile of closeness to a train station (higher = closer). */
  rail?: number | null;
}

export type Factor =
  | "violent"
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

export const FACTORS: { key: Factor; label: string; help: string }[] = [
  {
    key: "violent",
    label: "Low violent crime",
    help: "Murder, rape, serious assault, armed robbery, carjacking",
  },
  { key: "property", label: "Low burglary and car crime", help: "Home burglary and theft from cars" },
  { key: "trend", label: "Crime falling", help: "Ten-year trend and the last 12 months" },
  {
    key: "amenities",
    label: "Everyday amenities close by",
    help: "Schools, clinics, shops, transport, parks",
  },
  { key: "schools", label: "Good matric results", help: "Combined pass rate of the area's schools" },
  {
    key: "services",
    label: "Reliable basic services",
    help: "Water, toilets, power and refuse in the municipality (Census 2022)",
  },
  { key: "rail", label: "Train station nearby", help: "Distance to the nearest passenger station" },
  { key: "gov", label: "Well-run municipality", help: "Auditor-General outcome" },
  { key: "quiet", label: "Quiet at night", help: "Less light and activity after dark" },
  { key: "lively", label: "Lively at night", help: "More light and activity after dark" },
];

export const PRESETS: { key: string; label: string; blurb: string; weights: Weights }[] = [
  {
    key: "families",
    label: "Families",
    blurb: "Safety first, good schools and shops nearby, settled streets.",
    weights: { violent: 3, property: 2, trend: 1, amenities: 2, schools: 2, services: 1, gov: 1, quiet: 1 },
  },
  {
    key: "young-professionals",
    label: "Young professionals",
    blurb: "Close to everything, lively after dark, still safe.",
    weights: { violent: 2, property: 1, trend: 1, amenities: 3, lively: 2 },
  },
  {
    key: "retirees",
    label: "Retirees",
    blurb: "Low crime of every kind, quiet, the basics close by.",
    weights: { violent: 3, property: 3, trend: 1, amenities: 1, services: 1, gov: 1, quiet: 2 },
  },
  {
    key: "safety",
    label: "Safety first",
    blurb: "Only crime counts: lowest, and getting better.",
    weights: { violent: 3, property: 3, trend: 2 },
  },
];

/** "Goodness" (0-100, higher = better for the person) of one factor for one area. */
function good(r: FinderRow, f: Factor): number | null {
  switch (f) {
    case "violent":
      return r.violent === null ? null : 100 - r.violent;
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

/**
 * Match (0-100) of an area to a set of weights; null when a weighted safety figure is missing.
 * Any other missing figure counts as the worst score, so an area can't top a list on the
 * strength of what we don't know about it (no mapped amenities, no schools, no station).
 */
export function match(r: FinderRow, w: Weights): number | null {
  let sum = 0;
  let total = 0;
  for (const [f, weight] of Object.entries(w) as [Factor, number][]) {
    if (!weight) continue;
    const g = good(r, f);
    if (g === null) {
      if (f === "violent" || f === "property") return null;
      total += weight;
      continue;
    }
    sum += g * weight;
    total += weight;
  }
  return total ? Math.round(sum / total) : null;
}

export const MIN_RESIDENTS = 5000;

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

export function rank(rows: FinderRow[], w: Weights, minResidents = MIN_RESIDENTS) {
  return rows
    .filter((r) => (r.population ?? 0) >= minResidents)
    .map((r) => ({ r, m: match(r, w) }))
    .filter((x): x is { r: FinderRow; m: number } => x.m !== null)
    .sort((a, b) => b.m - a.m);
}
