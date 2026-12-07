/**
 * The area scorecard: six plain-language readings built only from figures the pipeline already
 * publishes. Build-time only (reads every area once, then caches).
 *
 * Every reading is a national percentile, so "Low" always means "lower than most of South Africa's
 * areas", never an absolute judgement.
 */
import { getIndex, getStation } from "./data";
import type { Station } from "./types";
import { METROS, type FinderRow } from "./finder";

export type Tone = "good" | "fair" | "poor" | "neutral";

export interface Reading {
  /** 0-100 national percentile. For crime: share of areas with LESS crime (higher = worse). */
  pct: number;
  word: string;
  tone: Tone;
  detail: string;
  /** The same reading within the area's own metro or province, e.g. "Lower than 70% of Cape Town's areas". */
  local?: string;
}

export interface Scorecard {
  violent: Reading | null;
  property: Reading | null;
  direction: Reading | null;
  convenience: Reading | null;
  lively: Reading | null;
  gov: Reading | null;
  /** Many visitors, few residents: per-resident crime rates overstate residents' own risk. */
  visitorCaveat: boolean;
}

const VIOLENT = ["murder", "rape", "assault-gbh", "robbery-aggravating", "carjacking"];
const PROPERTY = ["burglary-residential", "theft-from-motor-vehicle"];

function mean(xs: (number | null | undefined)[]): number | null {
  const v = xs.filter((x): x is number => typeof x === "number" && Number.isFinite(x));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

/** Percentile (0-100) of each value among all values; ties share the mid rank. */
function percentiles(values: Map<string, number>): Map<string, number> {
  const sorted = [...values.values()].sort((a, b) => a - b);
  const n = sorted.length;
  const out = new Map<string, number>();
  for (const [id, v] of values) {
    let lo = 0;
    let hi = n;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (sorted[m]! < v) lo = m + 1;
      else hi = m;
    }
    let eq = lo;
    while (eq < n && sorted[eq] === v) eq++;
    out.set(id, Math.round(((lo + eq) / 2 / Math.max(1, n)) * 100));
  }
  return out;
}

const crimeWord = (p: number) =>
  p < 20 ? "Very low" : p < 40 ? "Low" : p < 60 ? "Average" : p < 80 ? "High" : "Very high";
const crimeTone = (p: number): Tone => (p < 40 ? "good" : p < 60 ? "fair" : "poor");

function amenityRaw(s: Station): number | null {
  if (!s.amenities) return null;
  return s.amenities.counts.reduce((a, c) => a + Math.log1p(c.in_area + c.near), 0);
}

let cache: Map<string, Scorecard> | undefined;
let stationsCache: Map<string, Station> | undefined;

/** Every area, read once per build. */
export function allStations(): Map<string, Station> {
  if (!stationsCache) {
    stationsCache = new Map(getIndex().map((r) => [r.id, getStation(r.id)]));
  }
  return stationsCache;
}

function rateMean(s: Station, keys: string[]): number | null {
  const rates = s.analysis?.rates;
  if (!rates) return null;
  return mean(keys.map((k) => rates.find((r) => r.key === k)?.pct));
}

export function getScorecards(): Map<string, Scorecard> {
  if (cache) return cache;
  const stations = allStations();
  const violentRaw = new Map<string, number>();
  const propertyRaw = new Map<string, number>();
  const amenRaw = new Map<string, number>();
  for (const [id, s] of stations) {
    const v = rateMean(s, VIOLENT);
    if (v !== null) violentRaw.set(id, v);
    const p = rateMean(s, PROPERTY);
    if (p !== null) propertyRaw.set(id, p);
    const a = amenityRaw(s);
    if (a !== null) amenRaw.set(id, a);
  }
  const violentPct = percentiles(violentRaw);
  const propertyPct = percentiles(propertyRaw);
  const amenPct = percentiles(amenRaw);

  cache = new Map();
  for (const [id, s] of stations) {
    const vp = violentPct.get(id);
    const pp = propertyPct.get(id);
    const ap = amenPct.get(id);
    const lights = s.lights?.percentile_5km ?? null;

    const violent: Reading | null =
      vp === undefined
        ? null
        : {
            pct: vp,
            word: crimeWord(vp),
            tone: crimeTone(vp),
            detail: `Murder, rape, serious assault, armed robbery and carjacking per resident: lower than in ${Math.min(99, 100 - vp)}% of areas.`,
          };
    const property: Reading | null =
      pp === undefined
        ? null
        : {
            pct: pp,
            word: crimeWord(pp),
            tone: crimeTone(pp),
            detail: `Home burglary and theft from cars per resident: lower than in ${Math.min(99, 100 - pp)}% of areas.`,
          };

    cache.set(id, {
      violent,
      property,
      direction: directionReading(s),
      convenience:
        ap === undefined
          ? null
          : {
              pct: ap,
              word:
                ap < 20 ? "Sparse" : ap < 40 ? "Limited" : ap < 60 ? "Fair" : ap < 80 ? "Good" : "Excellent",
              tone: ap >= 60 ? "good" : ap >= 30 ? "fair" : "poor",
              detail: `Schools, clinics, pharmacies, food shops, transport stops, parks and libraries in and around the area: better served than ${Math.min(99, ap)}% of areas.`,
            },
      lively:
        lights === null
          ? null
          : {
              pct: lights,
              word:
                lights < 20
                  ? "Very quiet"
                  : lights < 40
                    ? "Quiet"
                    : lights < 60
                      ? "Moderate"
                      : lights < 80
                        ? "Busy"
                        : "Very busy",
              tone: "neutral",
              detail: `Light at night seen from space, a good guide to how built-up and busy it is: brighter than ${lights}% of areas.`,
            },
      gov: govReading(s),
      visitorCaveat: (lights ?? 0) >= 80 && (s.area?.density_pct ?? 100) < 60,
    });
  }
  addLocalContext(stations, cache, violentRaw, propertyRaw, amenRaw);
  return cache;
}

/** The region an area is read against locally: its metro, else its province. */
export function regionOf(s: Station): { key: string; name: string } {
  const metro = METROS.find((m) => m.district === s.district);
  return metro
    ? { key: metro.district, name: metro.name.replace(/ \(.*\)$/, "") }
    : { key: s.province, name: s.province };
}

function addLocalContext(
  stations: Map<string, Station>,
  cards: Map<string, Scorecard>,
  violentRaw: Map<string, number>,
  propertyRaw: Map<string, number>,
  amenRaw: Map<string, number>,
): void {
  const byRegion = new Map<string, string[]>();
  for (const [id, s] of stations) {
    const k = regionOf(s).key;
    byRegion.set(k, [...(byRegion.get(k) ?? []), id]);
  }
  for (const ids of byRegion.values()) {
    const sub = (m: Map<string, number>) =>
      percentiles(new Map(ids.filter((i) => m.has(i)).map((i) => [i, m.get(i)!])));
    const v = sub(violentRaw);
    const p = sub(propertyRaw);
    const a = sub(amenRaw);
    for (const id of ids) {
      const c = cards.get(id)!;
      const region = regionOf(stations.get(id)!).name;
      const n = ids.length;
      if (n < 5) continue;
      if (c.violent && v.has(id))
        c.violent.local = `In ${region}: lower than ${Math.min(99, 100 - v.get(id)!)}% of its ${n} areas`;
      if (c.property && p.has(id))
        c.property.local = `In ${region}: lower than ${Math.min(99, 100 - p.get(id)!)}% of its ${n} areas`;
      if (c.convenience && a.has(id))
        c.convenience.local = `In ${region}: better served than ${Math.min(99, a.get(id)!)}% of its ${n} areas`;
    }
  }
}

/** Every area's readings in the compact shape the finder uses. */
let rowsCache: FinderRow[] | undefined;
export function finderRows(): FinderRow[] {
  if (rowsCache) return rowsCache;
  const cards = getScorecards();
  const stations = [...allStations().values()];
  const collect = (f: (s: Station) => number | null | undefined) =>
    percentiles(
      new Map(
        stations.flatMap((s) => {
          const v = f(s);
          return v === null || v === undefined || !Number.isFinite(v) ? [] : [[s.id, v] as [string, number]];
        }),
      ),
    );
  const SERVICE_KEYS = ["piped_water", "flush_toilet", "electricity", "refuse_weekly"];
  const schools = collect((s) =>
    s.schools?.matric?.pct_rank !== null ? (s.schools?.matric?.pct ?? null) : null,
  );
  const services = collect((s) => {
    const v = (s.municipality?.services ?? []).filter((x) => SERVICE_KEYS.includes(x.key)).map((x) => x.pct);
    return v.length === SERVICE_KEYS.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  });
  const rail = collect((s) => {
    const km = s.access?.find((a) => a.key === "rail")?.km;
    return km === undefined ? null : -km;
  });
  return (rowsCache = stations.map((s) => {
    const c = cards.get(s.id)!;
    return {
      id: s.id,
      name: s.name,
      district: s.district,
      province: s.province,
      population: s.area?.population ?? null,
      violent: c.violent?.pct ?? null,
      property: c.property?.pct ?? null,
      trend: c.direction?.pct ?? null,
      amenities: c.convenience?.pct ?? null,
      lively: c.lively?.pct ?? null,
      gov: c.gov?.pct ?? null,
      schools: schools.get(s.id) ?? null,
      services: services.get(s.id) ?? null,
      rail: rail.get(s.id) ?? null,
    };
  }));
}

export function getScorecard(id: string): Scorecard {
  return (
    getScorecards().get(id) ?? {
      violent: null,
      property: null,
      direction: null,
      convenience: null,
      lively: null,
      gov: null,
      visitorCaveat: false,
    }
  );
}

function directionReading(s: Station): Reading | null {
  const t = s.analysis?.trends.find((x) => x.key === "total");
  const m = s.analysis?.momentum;
  if (!t?.label && !m) return null;
  const slope = t?.slope_pct ?? null;
  const yr = slope !== null ? `${Math.abs(slope).toFixed(1).replace(".", ",")}% a year` : "";
  const recent =
    m?.change !== null && m?.change !== undefined
      ? `${m.change > 0 ? "up" : "down"} ${Math.abs(Math.round(m.change * 100))}% in the last 12 months`
      : "";
  const recentBad = Boolean(m?.notable && (m.change ?? 0) > 0);
  const recentGood = Boolean(m?.notable && (m.change ?? 0) < 0);
  if (t?.label === "falling") {
    return {
      pct: 25,
      word: recentBad ? "Mixed" : "Improving",
      tone: recentBad ? "fair" : "good",
      detail: `Serious crime has fallen about ${yr} since ${t.from}${recent ? `; ${recent}` : ""}.`,
    };
  }
  if (t?.label === "rising") {
    return {
      pct: 75,
      word: recentGood ? "Mixed" : "Worsening",
      tone: recentGood ? "fair" : "poor",
      detail: `Serious crime has risen about ${yr} since ${t.from}${recent ? `; ${recent}` : ""}.`,
    };
  }
  if (recentBad)
    return {
      pct: 65,
      word: "Rising lately",
      tone: "poor",
      detail: `No clear ten-year trend, but serious crime is ${recent}, more than normal year-to-year noise.`,
    };
  if (recentGood)
    return {
      pct: 35,
      word: "Easing lately",
      tone: "good",
      detail: `No clear ten-year trend, but serious crime is ${recent}, more than normal year-to-year noise.`,
    };
  return {
    pct: 50,
    word: "Steady",
    tone: "fair",
    detail: `No clear rise or fall over ten years${recent ? `; ${recent}, within normal ups and downs` : ""}.`,
  };
}

function govReading(s: Station): Reading | null {
  const a = s.municipality?.audit.at(-1);
  if (!a) return null;
  const muni = s.municipality?.name ?? "The municipality";
  const map: Record<string, [string, Tone, number]> = {
    unqualified: ["Clean audit", "good", 90],
    unqualified_emphasis_of_matter: ["Sound, with findings", "fair", 65],
    qualified: ["Qualified audit", "fair", 40],
    adverse: ["Failed audit", "poor", 10],
    disclaimer: ["Failed audit", "poor", 10],
    outstanding: ["Accounts late", "poor", 5],
  };
  const [word, tone, pct] = map[a.code] ?? [a.label, "neutral" as Tone, 50];
  return {
    pct,
    word,
    tone,
    detail: `${muni}, Auditor-General ${a.year}: ${a.label.toLowerCase()}. A clean audit means the books are in order, a fair test of how well a council is run.`,
  };
}

/** One sentence answering "what's it like here?", from the scorecard only. */
export function verdict(name: string, c: Scorecard): string {
  const out: string[] = [];
  if (c.violent && c.property) {
    const v = c.violent.word.toLowerCase();
    const p = c.property.word.toLowerCase();
    out.push(
      v === p
        ? `${name} has ${v} levels of both violent crime and burglary or car crime for South Africa.`
        : `${name} has ${v} violent crime for South Africa${c.violent.tone !== c.property.tone ? ", but" : " and"} ${p} levels of burglary and car crime.`,
    );
  } else if (c.violent)
    out.push(`${name} has ${c.violent.word.toLowerCase()} violent crime for South Africa.`);
  const life: string[] = [];
  if (c.lively) life.push(`${c.lively.word.toLowerCase()} at night`);
  if (c.convenience)
    life.push(
      c.convenience.tone === "good"
        ? "well served by shops, schools and transport"
        : c.convenience.tone === "poor"
          ? "has few amenities close by"
          : "has a fair spread of everyday amenities",
    );
  if (life.length) out.push(`It is ${life.join(" and ")}.`.replace("It is has", "It has"));
  const d = c.direction?.word;
  if (d === "Improving") out.push("Crime has been falling for years.");
  else if (d === "Worsening") out.push("Crime has been rising for years.");
  else if (d === "Rising lately") out.push("Crime has picked up over the last year.");
  else if (d === "Easing lately") out.push("Crime has eased over the last year.");
  return out.join(" ");
}
