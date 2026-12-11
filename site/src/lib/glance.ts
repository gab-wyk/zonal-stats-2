/**
 * The five ratings at the top of every area page, in one place so the area page, the embed, the
 * report and compare show exactly the same words. Pure: takes a station and its scorecard.
 */
import { getMeta } from "./data";
import { num } from "./format";
import type { Scorecard } from "./scores";
import { crimeShare, fifth, MIN_RATED_RESIDENTS, MIN_RATED_SCHOOLS, type Tone } from "./scale";
import type { Station } from "./types";

export interface Tile {
  key: "violent" | "property" | "schools" | "convenience" | "gov";
  label: string;
  word: string;
  tone: Tone | "none";
  /** 0-4: which fifth of areas, worst to best. Absent for categories and unrated tiles. */
  level?: number | undefined;
  note?: string | undefined;
}

/** What a meter says to a screen reader, the same words on every page. */
export const meterLabel = (level: number): string =>
  `${["Worst", "Second-worst", "Middle", "Second-best", "Best"][Math.max(0, Math.min(4, Math.round(level)))]} fifth of areas`;

/** The area-page section each rating is explained in. */
export const TILE_SECTION: Record<Tile["key"], string> = {
  violent: "h-safety",
  property: "h-safety",
  schools: "h-schools",
  convenience: "h-living",
  gov: "h-council",
};

export function glanceTiles(s: Station, card: Scorecard): Tile[] {
  const st = card.status.status;
  const unrated =
    st === "no_data"
      ? { word: "No SAPS figures", note: "SAPS publishes none for this station" }
      : st === "too_small"
        ? { word: "Not rated", note: `Fewer than ${num(MIN_RATED_RESIDENTS)} residents` }
        : { word: "No figure", note: undefined };
  const crime = (key: "violent" | "property", label: string): Tile => {
    const r = card[key];
    return r
      ? { key, label, word: r.word, tone: r.tone, level: 4 - fifth(r.pct), note: crimeShare(r.pct) }
      : { key, label, word: unrated.word, tone: "none", note: unrated.note };
  };
  const m = s.schools?.matric ?? null;
  const unplaced = !s.schools && (getMeta().area?.schools?.unplaced_provinces ?? []).includes(s.province);
  const schools: Tile = card.schools
    ? {
        key: "schools",
        label: "Schools",
        word: card.schools.word,
        tone: card.schools.tone,
        level: fifth(card.schools.pct),
        note:
          m?.pct !== null && m?.pct !== undefined
            ? `Matric pass ${num(m.pct, 0)}%, ${m.schools} schools`
            : undefined,
      }
    : {
        key: "schools",
        label: "Schools",
        word: s.schools ? "Too few to rate" : unplaced ? "Not mapped" : "No schools",
        tone: "none",
        note: s.schools
          ? `${m?.schools ?? 0} of ${num(s.schools.count)} schools wrote matric; a rating needs ${MIN_RATED_SCHOOLS}`
          : unplaced
            ? `The DBE list gives no locations for ${s.province} schools`
            : undefined,
      };
  const hospital = s.access?.find((a) => a.key === "hospital");
  const audit = s.municipality?.audit.at(-1);
  return [
    crime("violent", "Violent crime"),
    crime("property", "Break-ins and car crime"),
    schools,
    {
      key: "convenience",
      label: "Shops and services",
      word: card.convenience?.word ?? (st === "too_small" ? "Not rated" : "No figure"),
      tone: card.convenience?.tone ?? "none",
      level: card.convenience ? fifth(card.convenience.pct) : undefined,
      note: hospital ? `Hospital ${num(hospital.km, hospital.km < 10 ? 1 : 0)} km` : undefined,
    },
    {
      key: "gov",
      label: "Council",
      word: card.gov?.word ?? (st === "too_small" ? "Not rated" : "No figure"),
      tone: card.gov?.tone ?? "none",
      // A category, not a percentile: no meter.
      note: audit ? `${s.municipality?.name ?? "Municipality"}, audit ${audit.year}` : undefined,
    },
  ];
}

/** One area as the compare page sees it (pages/area/[id]/card.json.ts). */
export interface AreaCard {
  id: string;
  name: string;
  where: string;
  status: string;
  nonres: string | null;
  population: number | null;
  verdict: string;
  caveat: boolean;
  mixed: boolean;
  tiles: Tile[];
  trend: { word: string; tone: string; detail: string } | null;
  rates: { key: string; label: string; rate: number | null; national: number | null; count: number | null }[];
  total: number | null;
  yoy: number | null;
  series: (number | null)[];
}
