/** Shapes of the JSON the pipeline writes to public/data. Keep in step with pipeline/safezone/build.py. */

export type TierKey = "low" | "moderate" | "elevated" | "high" | "critical";

export interface Tier {
  key: TierKey;
  label: string;
  min: number;
}

export interface CategoryMeta {
  key: string;
  label: string;
  group: string;
  aggregate?: boolean;
}

export interface Source {
  id: string;
  file: string;
  kind: string;
  first_period: string | null;
  last_period: string | null;
  url?: string;
  note?: string;
  sha256?: string;
}

export interface Meta {
  generated_at: string;
  years: string[];
  latest_year: string;
  previous_year: string | null;
  trend_window: string[];
  partial: {
    year: string;
    months: number;
    first_month: string;
    last_month: string;
    previous_first_month: string;
    previous_last_month: string;
  } | null;
  basis: { latest: "annual" | "quarterly"; yoy: "annual" | "quarterly" };
  months: string[];
  station_count: number;
  national: {
    total: (number | null)[];
    avg_per_station: (number | null)[];
    murder: (number | null)[];
    headline: Record<string, { latest: number | null; previous: number | null }>;
  };
  provinces: Record<string, (number | null)[]>;
  model: { weights: Record<string, number>; tiers: Tier[]; headline: string[] };
  categories: CategoryMeta[];
  groups: Record<string, string>;
  nightlights: { year: number; citation: string; lit_threshold: number; license: string } | null;
  area: AreaMeta | null;
  sources: Source[];
}

export interface AreaMeta {
  method: "official" | "approximate" | null;
  source: string | null;
  population: { year: number; citation: string } | null;
  amenities: {
    fetched: string | null;
    near_km: number;
    categories: { key: string; label: string }[];
    license: string;
  } | null;
  municipal: { latest_year: number; source: string } | null;
}

export interface AreaFigures {
  method: "official" | "approximate";
  area_km2: number | null;
  population: number | null;
  population_year: number | null;
  density: number | null;
  density_pct: number | null;
}

export interface Neighbour {
  id: string;
  name: string;
  tier: TierKey | null;
  lights_pct: number | null;
  population: number | null;
  density: number | null;
}

export interface IndexRow {
  id: string;
  name: string;
  province: string;
  district: string;
  lat: number | null;
  lon: number | null;
  score: number | null;
  tier: TierKey | null;
  total: number | null;
  total_prev: number | null;
  yoy: number | null;
  aliases: string[];
}

export interface CategoryFigures {
  key: string;
  count: number | null;
  prev: number | null;
  yoy: number | null;
  nat_avg: number | null;
  prov_avg: number | null;
  vs_nat: number | null;
  nat_rank: number | null;
  nat_total: number;
  series: (number | null)[];
  partial?: number | null;
  partial_prev?: number | null;
}

export interface Station extends Omit<IndexRow, "aliases"> {
  aliases: string[];
  composite: number | null;
  change_window: number | null;
  nat_rank: number | null;
  nat_total: number;
  prov_rank: number | null;
  prov_total: number;
  peak: { year: string; total: number } | null;
  series: (number | null)[];
  partial: { total: number | null; previous: number | null; change: number | null } | null;
  monthly: (number | null)[] | null;
  categories: CategoryFigures[];
  rates: {
    district_population: number;
    district_rate: number | null;
    district_rank: number;
    district_count: number;
    province_rate: number | null;
    national_rate: number | null;
    population_source: string;
  } | null;
  lights: {
    year: number;
    mean_1km: number | null;
    mean_5km: number | null;
    lit_share_1km: number | null;
    lit_share_5km: number | null;
    percentile_5km: number | null;
  } | null;
  electoral: {
    ward_id: number;
    results: {
      year: number;
      registered_voters: number;
      turnout_pct: number;
      top_party: string;
      top_party_share_pct: number;
      /** "local" (municipal) or "national" election. */
      election: "local" | "national";
      /** The ward the station was in for that election; wards are redrawn before each local election. */
      ward_id: number;
      /** Local elections only: party (or independent) that won the ward councillor seat. */
      ward_winner: string | null;
    }[];
  } | null;
  area: AreaFigures | null;
  amenities: { counts: { key: string; in_area: number; near: number }[] } | null;
  municipality: {
    code: string;
    name: string | null;
    audit: { year: number; label: string; code: string; url: string }[];
  } | null;
  neighbours: Neighbour[];
}

/** Properties of each feature in data/areas.geojson. -1 means "no figure". */
export interface AreaProps {
  id: string;
  name: string;
  tier: TierKey | "none";
  score: number;
  lights: number;
  density: number;
  turnout: number;
  /** Year of the ward vote behind turnout; -1 when there is none. */
  turnout_year: number;
  amenities: number;
}
