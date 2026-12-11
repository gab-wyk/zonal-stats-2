/**
 * The one rating scale the site uses, and the rules that decide whether an area is rated at all.
 * Pure: shared by the build (scores, report, rankings, compare cards) and the browser (search,
 * finder, compare). Change a threshold here and every surface follows. Unit-tested.
 */
import { num } from "./format";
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

/**
 * The old crime words, from the national fifth an area falls in. No longer shown: they put 40% of areas
 * in red by construction, whatever crime does. Kept only so tests can prove the ×SA words below never
 * move an area from one side of the scale to the other.
 */
export const quintileWord = (p: number) =>
  p < 20 ? "Very low" : p < 40 ? "Low" : p < 60 ? "Average" : p < 80 ? "High" : "Very high";
export const quintileTone = (p: number): Tone => (p < 40 ? "good" : p < 60 ? "fair" : "poor");

// ---- crime against the SA rate -----------------------------------------------------------------
//
// The crime words compare an area's recorded rate per resident with South Africa's, crime by crime.
// The reading behind the word is the harm-weighted mean of (area rate / SA rate) over the crimes in it
// (lib/scores.ts rateIndex): 1.0 is the SA rate. That mean is never shown as a number, because one crime
// can dominate it (Sea Point: theft from cars 35x, home burglary 1.9x). Only per-crime ratios are shown.

/** Band edges on the x-SA scale: under 0.5, 0.5-0.8, 0.8-1.25, 1.25-2, 2 and over. */
export const XSA_EDGES = [0.5, 0.8, 1.25, 2] as const;
export const XSA_WORDS = [
  "Well below the SA rate",
  "Below the SA rate",
  "About the SA rate",
  "Above the SA rate",
  "Well above the SA rate",
] as const;
/** Band 0-4 (well below ... well above). 2 is "About the SA rate". */
export type Band = 0 | 1 | 2 | 3 | 4;

/**
 * The band for a x-SA reading. The murder guard: when the area's smoothed (eb) murder rate is above the
 * national rate, violent crime never reads below "About the SA rate", whatever the other crimes do.
 */
export function xsaBand(index: number, murderAboveSA = false): Band {
  let b = XSA_EDGES.findIndex((e) => index < e);
  if (b === -1) b = 4;
  if (murderAboveSA && b < 2) b = 2;
  return b as Band;
}
export const bandWord = (b: Band | number): string => XSA_WORDS[Math.max(0, Math.min(4, b))]!;
export const bandTone = (b: Band | number): Tone => (b <= 1 ? "good" : b === 2 ? "fair" : "poor");
/** Meter level, 0-4, further right is better: well below the SA rate fills all five. */
export const bandLevel = (b: Band | number): number => 4 - Math.max(0, Math.min(4, b));

/** "1,9×", "35×": one crime's rate per resident over the SA rate (decimal comma, like every number on the site). */
export function ratioText(r: number): string {
  return r >= 10 ? `${num(r)}×` : `${num(r, 1)}×`;
}

export interface CrimeRatio {
  key: string;
  /** "murder", "theft from cars": lower case, to sit in a sentence. */
  label: string;
  /** Smoothed rate per resident over the national rate. */
  ratio: number;
  /** Cases recorded in the latest year. */
  count: number | null;
}

/** Below this many cases a crime's ratio is noise: the line gives the count instead. */
export const MIN_CASES_FOR_RATIO = 10;

const few = (c: CrimeRatio) => c.count !== null && c.count < MIN_CASES_FOR_RATIO;
const one = (c: CrimeRatio) =>
  few(c) ? `${c.label} ${c.count} ${c.count === 1 ? "case" : "cases"}` : `${c.label} ${ratioText(c.ratio)}`;
/** "Recorded: a, b the SA rate"; "the SA rate" only follows a ratio. */
function note(list: CrimeRatio[]): string {
  if (!list.length) return "";
  return `Recorded: ${list.map(one).join(", ")}${few(list.at(-1)!) ? "" : " the SA rate"}`;
}

/**
 * The tile note for violent crime: the murder line always, then the crime that drives the reading most
 * (the largest ratio among the others): "Recorded: murder 0.7×, carjacking 8.3× the SA rate".
 */
export function violentNote(ratios: CrimeRatio[]): string {
  const murder = ratios.find((r) => r.key === "murder");
  const driver = ratios
    .filter((r) => r.key !== "murder" && (r.count === null || r.count >= MIN_CASES_FOR_RATIO))
    .sort((a, b) => b.ratio - a.ratio)[0];
  return note([murder, driver].filter((x): x is CrimeRatio => Boolean(x)));
}

/** The tile note for break-ins: each crime on its own, "Recorded: home burglary 1.9×, theft from cars 35× the SA rate". */
export function propertyNote(ratios: CrimeRatio[]): string {
  const order = ["burglary-residential", "theft-from-motor-vehicle"];
  return note(order.map((k) => ratios.find((r) => r.key === k)).filter((x): x is CrimeRatio => Boolean(x)));
}

// ---- the visitor caveat -----------------------------------------------------------------------

/** Any rated crime at this many times the SA rate per resident or more triggers the visitor caveat. */
export const VISITOR_RATIO = 5;

export interface VisitorFacts {
  nonres: Nonresidential | null;
  /** The seven rated crimes' ratios to the SA rate (violent and break-ins). */
  ratios: CrimeRatio[];
  /** Night light percentile within 5 km, 0-100. */
  lightPct: number | null;
  /** Residential density percentile, 0-100. */
  densityPct: number | null;
}

export type VisitorReason =
  { kind: "nonres"; nonres: Nonresidential } | { kind: "ratio"; crime: CrimeRatio } | { kind: "light" };

/**
 * The visitor caveat, mechanically. An area's crime per resident overstates residents' own risk when far
 * more people pass through than live there. The caveat shows when any of these holds, checked in order:
 * 1. the area is a business district, harbour, airport or busy commercial area (pipeline flags.py);
 * 2. any one of the seven rated crimes is recorded at 5× the SA rate per resident or more (with at least
 *    10 cases), which residents alone rarely produce;
 * 3. it is in the brightest fifth of areas at night but below the 60th percentile for residential density.
 * Published on the about page. Pure; unit-tested.
 */
export function visitorReason(f: VisitorFacts): VisitorReason | null {
  if (f.nonres) return { kind: "nonres", nonres: f.nonres };
  const top = f.ratios
    .filter((r) => r.ratio >= VISITOR_RATIO && (r.count === null || r.count >= MIN_CASES_FOR_RATIO))
    .sort((a, b) => b.ratio - a.ratio)[0];
  if (top) return { kind: "ratio", crime: top };
  if ((f.lightPct ?? 0) >= 80 && (f.densityPct ?? 100) < 60) return { kind: "light" };
  return null;
}

// ---- schools ----------------------------------------------------------------------------------

export interface SchoolCounts {
  /** Secondary and combined schools: those that could write matric. */
  high: number;
  /** Of those, how many have a published NSC result. */
  rated: number;
}

/**
 * The schools gate: an area's schools are rated only when more than half of its high schools have a
 * published NSC (DBE) result. Independent schools mostly write the IEB, which publishes no school-level
 * results, so an area where most high schools are independent would be rated on a few public schools.
 */
export const schoolsGate = (c: SchoolCounts): boolean => c.high > 0 && c.rated * 2 > c.high;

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
