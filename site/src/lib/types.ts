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
  sources: Source[];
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
    }[];
  } | null;
}
