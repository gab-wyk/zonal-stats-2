/**
 * The short verdict under an area's name. It is written from the area's own standout facts, not
 * from a fixed template: the safety sentence names the area, then the most unusual crime figure
 * (with its numbers), then at most two of the area's strongest other facts. Pure; unit-tested.
 */
import { num } from "./format";
import { NONRES_NOTE, type Tone } from "./scale";
import type { DataStatus, Nonresidential } from "./types";

interface Word {
  word: string;
  tone: Tone;
}

export interface VerdictFacts {
  name: string;
  status: DataStatus;
  nonres: Nonresidential | null;
  population: number | null;
  /** Serious crimes in the latest year, and that year. */
  total?: number | null;
  year?: string;
  /** For areas without figures: the neighbouring station that probably records their crime. */
  neighbourName?: string | null;
  violent?: Word | null;
  property?: Word | null;
  /**
   * The crime furthest from the national rate per resident, if any is far from it. Low car crime is
   * never the standout: it mostly means few cars.
   */
  standout?: { crime: string; rate: number; national: number; count?: number; year?: string } | null;
  /** Several suburbs and a centre under one set of figures. */
  mixedSuburbs?: number | null;
  /** E.g. "fell about 2,1% a year from 2016/17 to 2025/26" (only for a tested trend). */
  trend?: { text: string; strong: boolean } | null;
  schools?: { rank: number; pass: number; n: number; year: number | string } | null;
  amenities?: { pct: number; total: number; hospitalKm: number | null } | null;
  commute?: { hub: string; text: string; min: number } | null;
  council?: { muni: string; code: string; year: number } | null;
}

const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const per = (v: number) => num(v, v < 10 ? 1 : 0);

function safetySentence(f: VerdictFacts): string {
  const v = f.violent;
  const p = f.property;
  if (!v) return "";
  const vw = lc(v.word);
  if (!p) return `Violent crime in ${f.name} is ${vw} for South Africa, per resident.`;
  const pw = lc(p.word);
  if (v.tone === "good" && p.tone === "good")
    return `${f.name} has ${vw} violent crime and ${pw} recorded break-ins for South Africa, per resident.`;
  if (v.tone === "good")
    return `Violent crime in ${f.name} is ${vw} for South Africa, but break-ins and theft from cars are ${pw === "average" ? "about average" : pw}.`;
  if (v.tone === "poor" && p.tone === "good")
    return `Violent crime in ${f.name} is ${vw} for South Africa, though recorded break-ins are ${pw}.`;
  if (v.tone === "poor")
    return `${f.name} has ${vw} violent crime and ${pw === "average" ? "about average" : pw} break-ins for South Africa, per resident.`;
  return `Violent crime in ${f.name} is about average for South Africa, and break-ins are ${pw === "average" ? "about average too" : pw}.`;
}

function standoutSentence(f: VerdictFacts): string {
  const s = f.standout;
  if (!s || !s.national) return "";
  const ratio = s.rate / s.national;
  const cases =
    s.count !== undefined
      ? ` (${num(s.count)} ${s.count === 1 ? "case" : "cases"}${s.year ? ` in ${s.year}` : ""})`
      : "";
  if (ratio >= 1.5)
    return `${cap(s.crime)} stands out at ${per(s.rate)} per 100 000 residents${cases}, ${num(ratio, ratio < 10 ? 1 : 0)} times the national rate.`;
  if (ratio <= 0.5)
    return s.count === 0
      ? `No ${s.crime === "murder" ? "murders were" : `cases of ${s.crime} were`} recorded in ${f.name}${s.year ? ` in ${s.year}` : ""}; the national rate is ${per(s.national)} per 100 000 residents.`
      : s.count !== undefined && s.count < 10
        ? // Too few cases for a rate worth quoting: the smoothed rate would not match the count beside it.
          `${cap(s.crime)} is rare in ${f.name}: ${num(s.count)} ${s.count === 1 ? "case" : "cases"}${s.year ? ` in ${s.year}` : ""}, against ${per(s.national)} per 100 000 residents nationally.`
        : `${cap(s.crime)} is rare in ${f.name}: ${per(s.rate)} per 100 000 residents${cases}, against ${per(s.national)} nationally.`;
  return "";
}

/** Other facts, strongest first; only the clearly unusual ones make the verdict. */
function extras(f: VerdictFacts): { text: string; strength: number }[] {
  const out: { text: string; strength: number }[] = [];
  if (f.mixedSuburbs)
    out.push({
      text: `One set of figures covers ${f.name}'s centre and its ${f.mixedSuburbs} suburbs, so streets differ far more than the ratings show.`,
      strength: 100,
    });
  if (f.trend)
    out.push({
      text: `Recorded serious crime in ${f.name} ${f.trend.text}.`,
      strength: f.trend.strong ? 40 : 28,
    });
  if (f.schools) {
    const { rank, pass, n, year } = f.schools;
    if (rank >= 80)
      out.push({
        text: `Matric results in ${f.name} are strong: ${num(pass, 0)}% of candidates at its ${n} schools passed in ${year}.`,
        strength: rank - 50,
      });
    else if (rank < 20)
      out.push({
        text: `Matric results in ${f.name} are weak: ${num(pass, 0)}% of candidates at its ${n} schools passed in ${year}.`,
        strength: 50 - rank,
      });
  }
  if (f.amenities) {
    const { pct, total, hospitalKm } = f.amenities;
    if (pct >= 85)
      out.push({
        text: `Everyday places are close at hand: ${num(total)} shops, clinics, transport stops and parks are mapped in and around ${f.name}.`,
        strength: pct - 55,
      });
    else if (pct < 15)
      out.push({
        text: `Only ${num(total)} shops, clinics, transport stops and parks are mapped in and around ${f.name}${hospitalKm !== null && hospitalKm >= 15 ? `, and the nearest hospital is ${num(hospitalKm)} km away` : ""}.`,
        strength: 45 - pct,
      });
  }
  if (f.commute) {
    if (f.commute.min <= 15)
      out.push({
        text: `From ${f.name}, ${f.commute.hub} is ${f.commute.text} away by car on an empty road.`,
        strength: 26,
      });
    else if (f.commute.min >= 120)
      out.push({
        text: `The nearest big job centre to ${f.name}, ${f.commute.hub}, is ${f.commute.text} away by car.`,
        strength: 27,
      });
  }
  if (f.council) {
    const { muni, code, year } = f.council;
    if (code === "adverse" || code === "disclaimer")
      out.push({
        text: `${muni}, the council for ${f.name}, failed its ${year} audit by the Auditor-General.`,
        strength: 45,
      });
    else if (code === "outstanding")
      out.push({
        text: `${muni}, the council for ${f.name}, did not hand in its ${year} accounts for audit on time.`,
        strength: 45,
      });
  }
  return out.sort((a, b) => b.strength - a.strength);
}

export function verdict(f: VerdictFacts): string {
  if (f.status === "no_data")
    return `SAPS publishes no crime figures for ${f.name}, so this page gives it no safety rating.${
      f.neighbourName ? ` Crime here is probably recorded at ${f.neighbourName}.` : ""
    }`;
  if (f.status === "too_small") {
    const people = f.population
      ? `about ${num(Math.max(10, Math.round(f.population / 10) * 10))}`
      : "very few";
    return f.nonres
      ? `${f.name} is ${NONRES_NOTE[f.nonres]} with ${people} residents: too few to rate crime per resident, so this page shows counts without ratings.`
      : `${cap(people)} people live in ${f.name}: too few to rate crime per resident fairly, so this page shows counts without ratings.`;
  }
  const out: string[] = [];
  if (f.nonres)
    out.push(
      `${f.name} is ${NONRES_NOTE[f.nonres]}: far more people work, shop or travel through it than live in it, so crime per resident reads high.`,
    );
  if (!f.violent && f.total)
    out.push(
      `SAPS recorded ${num(f.total)} serious crimes in ${f.name}${f.year ? ` in ${f.year}` : ""}, but there is no Census population for this area yet, so crime can't be rated per resident.`,
    );
  out.push(safetySentence(f), standoutSentence(f));
  // Three sentences at most: the reader came for a short answer.
  const room = 3 - out.filter(Boolean).length;
  const more = extras(f)
    .filter((x) => x.strength >= 25)
    .slice(0, Math.max(0, room))
    .map((x) => x.text);
  out.push(...more);
  return out.filter(Boolean).join(" ");
}
