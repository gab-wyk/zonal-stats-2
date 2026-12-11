/**
 * The one rating scale the site uses, and the rules that decide whether an area is rated at all.
 * Pure: shared by the build (scores, report, rankings, compare cards) and the browser (search,
 * finder, compare). Change a threshold here and every surface follows. Unit-tested.
 */
import type { DataStatus, Nonresidential, Station } from "./types";

export type Tone = "good" | "fair" | "poor" | "neutral";

/** No rating, verdict or per-resident word below this many residents (Census 2022). */
export const MIN_RATED_RESIDENTS = 2000;
/** Rankings and the finder need more: small places swing too much from year to year. */
export const MIN_RANKED_RESIDENTS = 5000;
/** A schools rating needs this many schools that wrote matric. */
export const MIN_RATED_SCHOOLS = 3;

/** 0-4: which fifth of areas a 0-100 percentile falls in. */
export const fifth = (pct: number) => Math.min(4, Math.max(0, Math.floor(pct / 20)));
const clamp = (x: number) => Math.max(1, Math.min(99, Math.round(x)));

/** Crime percentile (share of areas with less crime: higher is worse) in words. */
export const crimeWord = (p: number) =>
  p < 20 ? "Very low" : p < 40 ? "Low" : p < 60 ? "Average" : p < 80 ? "High" : "Very high";
export const crimeTone = (p: number): Tone => (p < 40 ? "good" : p < 60 ? "fair" : "poor");

/**
 * Where a crime percentile sits, in the same words as every other reading: a bad result reads
 * "Worse than 94% of areas", a good one "Better than 82% of areas". Never 0% or 100%.
 */
export const crimeShare = (p: number, of = "areas") =>
  p >= 50 ? `Worse than ${clamp(p)}% of ${of}` : `Better than ${clamp(100 - p)}% of ${of}`;

/** A "goodness" percentile (higher is better) placed among areas or councils. */
export const betterShare = (g: number, of = "areas") =>
  g >= 50 ? `Better than ${clamp(g)}% of ${of}` : `Worse than ${clamp(100 - g)}% of ${of}`;

export const amenityWord = (p: number) =>
  p < 20 ? "Sparse" : p < 40 ? "Limited" : p < 60 ? "Fair" : p < 80 ? "Good" : "Excellent";
// Every reading is toned by fifth: the two best fifths good, the middle fair, the two worst poor.
export const amenityTone = (p: number): Tone => (p >= 60 ? "good" : p >= 40 ? "fair" : "poor");

export const schoolWord = (rank: number) =>
  rank >= 80
    ? "Very good"
    : rank >= 60
      ? "Good"
      : rank >= 40
        ? "Average"
        : rank >= 20
          ? "Below average"
          : "Low";
export const schoolTone = (rank: number): Tone => (rank >= 60 ? "good" : rank < 40 ? "poor" : "fair");

/** Night light in words. It says how lit an area is, not how lively or safe. */
export const lightWord = (p: number) =>
  p < 20
    ? "Very dark"
    : p < 40
      ? "Dark"
      : p < 60
        ? "Moderately lit"
        : p < 80
          ? "Brightly lit"
          : "Very brightly lit";

// ---- whether an area is rated ----------------------------------------------------------------

export interface StatusInput {
  data_status?: DataStatus | undefined;
  nonresidential?: Nonresidential | null | undefined;
  neighbour?: string | null | undefined;
  total?: number | null;
  series?: (number | null)[];
  population?: number | null | undefined;
}

export interface AreaStatus {
  status: DataStatus;
  nonres: Nonresidential | null;
  neighbour: string | null;
}

/**
 * The data contract with the pipeline: data_status, nonresidential and neighbour. Older data
 * without the fields falls back to the same rules: no figures at all is "no_data" (never zero
 * crime), fewer than 2,000 residents is "too_small".
 */
export function statusOf(x: StatusInput): AreaStatus {
  let status = x.data_status;
  if (!status) {
    const any = (x.series ?? []).some((v) => typeof v === "number" && v > 0) || (x.total ?? 0) > 0;
    status = !any
      ? "no_data"
      : x.population !== null && x.population !== undefined && x.population < MIN_RATED_RESIDENTS
        ? "too_small"
        : "ok";
  }
  return { status, nonres: x.nonresidential ?? null, neighbour: x.neighbour ?? null };
}

/** May this area appear in rankings and finder results? */
export function rankable(st: AreaStatus, population: number | null | undefined): boolean {
  return st.status === "ok" && st.nonres === null && (population ?? 0) >= MIN_RANKED_RESIDENTS;
}

export const NONRES_NOTE: Record<Nonresidential, string> = {
  cbd: "a business district",
  commercial: "a busy commercial and shopping area",
  port: "a harbour",
  airport: "an airport",
};

// ---- names -----------------------------------------------------------------------------------

/** SAPS station names that read badly as place names. */
const DISPLAY: Record<string, string> = {
  "int-airp-king-shaka": "King Shaka International Airport",
  "or-tambo-intern-airp": "OR Tambo International Airport",
  "jhb-central": "Johannesburg Central",
  "balfour-tvl": "Balfour (Mpumalanga)",
  "heidelberg-c": "Heidelberg (Western Cape)",
  "heidelberg-gp": "Heidelberg (Gauteng)",
  "middelburg-ec": "Middelburg (Eastern Cape)",
  "richmond-c": "Richmond (Northern Cape)",
  "mpumalanga-kzn": "Mpumalanga (KwaZulu-Natal)",
  "gans-bay": "Gansbaai",
  mcgregor: "McGregor",
  "maydon-wharf": "Maydon Wharf (Durban harbour)",
  "middelburg-mpumalang": "Middelburg (Mpumalanga)",
  "mayville-kzn": "Mayville (Durban)",
  "hilton-kzn": "Hilton (KwaZulu-Natal)",
  "richmond-kzn": "Richmond (KwaZulu-Natal)",
  "kwamashu-e": "KwaMashu East",
  "lingelethu-west": "Lingelethu West",
  "thaba-nchu": "Thaba Nchu",
  kwazakele: "KwaZakhele",
  kwadabeka: "KwaDabeka",
  kwadukuza: "KwaDukuza",
  kwadwesi: "KwaDwesi",
  kwamakhutha: "KwaMakhutha",
  kwambonambi: "KwaMbonambi",
  kwamhlanga: "KwaMhlanga",
  kwamsane: "KwaMsane",
  kwandengane: "KwaNdengane",
  kwandengezi: "KwaNdengezi",
  kwanobuhle: "KwaNobuhle",
  kwanojoli: "KwaNojoli",
  kwanokuthula: "KwaNokuthula",
  kwanonqaba: "KwaNonqaba",
};
const CODES: Record<string, string> = {
  C: "Western Cape",
  WC: "Western Cape",
  EC: "Eastern Cape",
  NC: "Northern Cape",
  GP: "Gauteng",
  Gp: "Gauteng",
  KZN: "KwaZulu-Natal",
  MP: "Mpumalanga",
  NW: "North West",
  FS: "Free State",
  LP: "Limpopo",
  TVL: "Mpumalanga",
};

/** The name to show for an area: curated fixes, then "Name(EC)" style suffixes spelled out. */
export function displayName(id: string, name: string): string {
  const fixed = DISPLAY[id];
  if (fixed) return fixed;
  return name.replace(/\s*\((C|WC|EC|NC|GP|Gp|KZN|MP|NW|FS|LP)\)$/, (_, c: string) => ` (${CODES[c]})`);
}

/** Readable names on a station document: its own, its neighbours' and its peers'. */
export function named(s: Station): Station {
  s.name = displayName(s.id, s.name);
  for (const n of s.neighbours ?? []) n.name = displayName(n.id, n.name);
  for (const p of s.analysis?.peers?.areas ?? []) p.name = displayName(p.id, p.name);
  return s;
}

const METRO_LABEL: Record<string, string> = {
  "City of Cape Town District": "City of Cape Town",
  "Johannesburg District": "City of Johannesburg",
  "eThekwini District": "eThekwini (Durban)",
  "Tshwane District": "City of Tshwane",
  "Ekurhuleni District": "City of Ekurhuleni",
  "Nelson Mandela District": "Nelson Mandela Bay",
  "Buffalo City District": "Buffalo City",
  "Mangaung District": "Mangaung",
};

/** "Johannesburg District" -> "City of Johannesburg"; port-of-entry groups in plain words. */
export function districtLabel(district: string): string {
  const metro = METRO_LABEL[district];
  if (metro) return metro;
  const port = /^(.+): ports of entry: (Air|Sea)$/i.exec(district);
  if (port) return `${port[2] === "Air" ? "Airports" : "Harbours"}, ${provinceLabel(port[1]!)}`;
  return district;
}

export const provinceLabel = (p: string) => p.replace(/^Kwazulu-Natal$/i, "KwaZulu-Natal");
