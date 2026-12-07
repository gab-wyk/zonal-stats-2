/** Ranked lists of areas per metro and province, from the scorecard. Build-time only. */
import { slug } from "./format";
import { allStations, getScorecards, type Scorecard } from "./scores";
import type { Station } from "./types";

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

/** Fewer residents than this and per-resident rates are mostly visitors and noise. */
export const MIN_RESIDENTS = 5000;

export interface Group {
  slug: string;
  name: string;
  kind: "metro" | "province";
  ids: string[];
}

export function groups(): Group[] {
  const st = [...allStations().values()];
  const metros: Group[] = METROS.map((m) => ({
    slug: m.slug,
    name: m.name,
    kind: "metro",
    ids: st.filter((s) => s.district === m.district).map((s) => s.id),
  }));
  const provinces: Group[] = [...new Set(st.map((s) => s.province))].sort().map((p) => ({
    slug: slug(p),
    name: p,
    kind: "province",
    ids: st.filter((s) => s.province === p).map((s) => s.id),
  }));
  return [...metros, ...provinces];
}

const lowerThan = (pct: number) => `Lower than ${Math.min(99, 100 - pct)}% of SA`;

export interface Ranked {
  s: Station;
  c: Scorecard;
  value: string;
}

export interface RankList {
  key: string;
  title: string;
  blurb: string;
  rows: Ranked[];
}

export function rankLists(ids: string[], n = 10): RankList[] {
  const stations = allStations();
  const cards = getScorecards();
  const pool = ids
    .map((id) => ({ s: stations.get(id)!, c: cards.get(id)! }))
    .filter((x) => x.s && x.c && (x.s.area?.population ?? 0) >= MIN_RESIDENTS);
  const take = (
    filter: (x: { s: Station; c: Scorecard }) => boolean,
    sort: (x: { s: Station; c: Scorecard }) => number,
    value: (x: { s: Station; c: Scorecard }) => string,
  ) =>
    pool
      .filter(filter)
      .sort((a, b) => sort(a) - sort(b))
      .slice(0, n)
      .map((x) => ({ ...x, value: value(x) }));
  const trend = (s: Station) => s.analysis?.trends.find((t) => t.key === "total");

  return [
    {
      key: "violent",
      title: "Lowest violent crime",
      blurb: "Murder, rape, serious assault, armed robbery and carjacking per resident.",
      rows: take(
        (x) => x.c.violent !== null,
        (x) => x.c.violent!.pct,
        (x) => lowerThan(x.c.violent!.pct),
      ),
    },
    {
      key: "property",
      title: "Lowest burglary and car crime",
      blurb: "Home burglary and theft from cars per resident.",
      rows: take(
        (x) => x.c.property !== null,
        (x) => x.c.property!.pct,
        (x) => lowerThan(x.c.property!.pct),
      ),
    },
    {
      key: "improving",
      title: "Most improved",
      blurb: "Clearest ten-year fall in serious crime (tested trend, not one good year).",
      rows: take(
        (x) => trend(x.s)?.label === "falling",
        (x) => trend(x.s)?.slope_pct ?? 0,
        (x) => `${String(Math.abs(trend(x.s)?.slope_pct ?? 0).toFixed(1)).replace(".", ",")}% a year`,
      ),
    },
    {
      key: "amenities",
      title: "Best served",
      blurb: "Most schools, clinics, shops, transport stops, parks and libraries in and around the area.",
      rows: take(
        (x) => x.c.convenience !== null,
        (x) => -x.c.convenience!.pct,
        (x) => x.c.convenience!.word,
      ),
    },
  ];
}
