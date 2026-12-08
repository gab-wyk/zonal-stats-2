/**
 * The plain-language summary and key figures for each topic of an area: shared by the area page
 * and its printable report, so both always say the same thing.
 */
import { categoryLabel, getIndex, getMeta } from "./data";
import type { DistKey } from "./dist";
import { aroundText } from "./extras";
import { monthLabel, num } from "./format";
import { shortLabel } from "./labels";
import {
  commuteLine,
  driveTime,
  environmentLede,
  environmentNums,
  internetLine,
  serviceLede,
  serviceNums,
  type KeyNum,
} from "./living";
import { getScorecard, getScorecards, verdict } from "./scores";
import type { Station } from "./types";

export type { KeyNum };

const listed = (xs: string[]) =>
  xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`;

export function areaTopics(s: Station) {
  const meta = getMeta();
  const index = getIndex();
  const latest = meta.latest_year;
  const partial = meta.partial;
  const areaMeta = meta.area;
  const audit = s.municipality?.audit ?? [];
  const lastAudit = audit.at(-1) ?? null;

  // What stands out: crimes well above and well below the average station.
  const comparable = s.categories.filter((c) => {
    const m = meta.categories.find((x) => x.key === c.key);
    return m && !m.aggregate && ["contact", "contact-related", "property", "other-serious"].includes(m.group);
  });
  const above = comparable
    .filter((c) => (c.vs_nat ?? 0) >= 1.5 && (c.count ?? 0) >= 10)
    .sort((a, b) => (b.vs_nat ?? 0) - (a.vs_nat ?? 0))
    .slice(0, 4);
  const below = comparable
    .filter(
      (c) =>
        c.vs_nat !== null &&
        c.vs_nat <= 0.67 &&
        ["murder", "assault-gbh", "robbery-aggravating", "rape", "burglary-residential"].includes(c.key),
    )
    .sort((a, b) => (a.vs_nat ?? 0) - (b.vs_nat ?? 0))
    .slice(0, 3);
  const short = (key: string) => shortLabel(key, categoryLabel(key));

  const card = getScorecard(s.id);
  const cards = getScorecards();
  const indexById = new Map(index.map((r) => [r.id, r]));
  // Alternatives: areas most like this one (pipeline peers) and neighbours, with less crime.
  const safety = (id: string) => {
    const c = cards.get(id);
    return c?.violent && c.property ? (c.violent.pct + c.property.pct) / 2 : null;
  };
  const mine = safety(s.id);
  const alt = (ids: string[]) =>
    mine === null
      ? []
      : ids
          .map((id) => ({ id, v: safety(id), row: indexById.get(id), c: cards.get(id) }))
          // Lower overall, and no worse on either kind of crime, so the list never contradicts its heading.
          .filter(
            (x) =>
              x.v !== null &&
              x.row &&
              x.c &&
              x.v < mine - 5 &&
              x.c.violent!.pct <= card.violent!.pct &&
              x.c.property!.pct <= card.property!.pct,
          )
          .sort((a, b) => a.v! - b.v!)
          .slice(0, 4);
  const saferPeers = alt((s.analysis?.peers?.areas ?? []).map((p) => p.id));
  const saferNear = alt(s.neighbours.map((n) => n.id)).filter((x) => !saferPeers.some((y) => y.id === x.id));
  const dataTo = partial ? monthLabel(partial.last_month) : latest;
  // Plain-language summaries and three key numbers per topic.
  const ebRate = (key: string) => s.analysis?.rates.find((r) => r.key === key)?.eb ?? null;
  const RATE_DIST: Record<string, DistKey> = {
    murder: "rate-murder",
    "burglary-residential": "rate-burglary",
    carjacking: "rate-carjacking",
    "robbery-aggravating": "rate-robbery",
    "assault-gbh": "rate-assault",
    "theft-from-motor-vehicle": "rate-car-theft",
    rape: "rate-rape",
  };
  const withRate = (key: string) => (RATE_DIST[key] ? { dist: RATE_DIST[key], v: ebRate(key) } : {});
  const change = (c: { yoy: number | null }) =>
    c.yoy === null
      ? ""
      : Math.round(c.yoy * 100) === 0
        ? ", no change"
        : `, ${c.yoy > 0 ? "up" : "down"} ${num(Math.abs(c.yoy * 100), 0)}%`;
  const cat = (key: string) => s.categories.find((c) => c.key === key);
  const trendWord: Record<string, string> = {
    Steady: "Overall crime has held steady for ten years.",
    Improving: "Overall crime has been falling.",
    Worsening: "Overall crime has been rising.",
    Mixed: "Overall crime is mixed: the long trend and the last year point different ways.",
    "Rising lately": "Crime has risen over the last twelve months.",
    "Easing lately": "Crime has eased over the last twelve months.",
  };
  const safetyLede =
    [
      above[0]
        ? `The biggest problem is ${short(above[0].key).toLowerCase()}: ${num(above[0].vs_nat, 0)} times the average area, ${num(above[0].count)} cases in ${latest}.`
        : "",
      below.length
        ? `${listed(below.map((c, i) => (i === 0 ? short(c.key) : short(c.key).toLowerCase())))} ${below.length > 1 ? "are" : "is"} well below the national average.`
        : "",
      card.direction ? (trendWord[card.direction.word] ?? "") : "",
    ]
      .filter(Boolean)
      .join(" ") || verdict(s.name, card);
  const safetyNums: KeyNum[] = [
    ...(cat("murder")
      ? [{ value: num(cat("murder")!.count), label: `Murders in ${latest}`, ...withRate("murder") }]
      : []),
    ...(cat("burglary-residential")
      ? [
          {
            value: num(cat("burglary-residential")!.count),
            label: `Home burglaries${change(cat("burglary-residential")!)}`,
            ...withRate("burglary-residential"),
          },
        ]
      : []),
    ...(above[0] && above[0].key !== "burglary-residential"
      ? [
          {
            value: num(above[0].count),
            label: `${short(above[0].key)}${change(above[0])}`,
            ...withRate(above[0].key),
          },
        ]
      : cat("carjacking")
        ? [
            {
              value: num(cat("carjacking")!.count),
              label: `Carjackings${change(cat("carjacking")!)}`,
              ...withRate("carjacking"),
            },
          ]
        : []),
  ];
  const people = s.area?.population ? num(Math.round(s.area.population / 100) * 100) : null;
  const livingLede = [
    people ? `About ${people} people live here.` : "",
    commuteLine(s.living),
    internetLine(s.living, areaMeta),
    s.access?.length ? aroundText(s.name, s.access) : "",
  ]
    .filter(Boolean)
    .join(" ");
  const near1 = (key: string) => s.access?.find((a) => a.key === key);
  const km = (k: number) => `${num(k, k < 10 ? 1 : 0)} km`;
  const commute = s.living?.commute;
  const fixedDown = s.living?.internet?.fixed_down;
  const livingNums: KeyNum[] = [
    ...(people
      ? [{ value: people, label: "Residents", dist: "density" as DistKey, v: s.area?.density ?? null }]
      : []),
    ...(commute?.hub
      ? [
          {
            value: driveTime(commute.min),
            label: `Drive to ${commute.hub}, no traffic`,
            dist: "commute" as DistKey,
            v: commute.min,
          },
        ]
      : []),
    ...(fixedDown !== null && fixedDown !== undefined
      ? [
          {
            value: `${num(fixedDown)} Mbps`,
            label: "Home internet, average speed test",
            dist: "internet" as DistKey,
            v: fixedDown,
          },
        ]
      : []),
    ...(near1("hospital")
      ? [
          {
            value: km(near1("hospital")!.km),
            label: near1("hospital")!.name || "Nearest hospital",
            dist: "hospital" as DistKey,
            v: near1("hospital")!.km,
          },
        ]
      : []),
    ...(near1("rail") && near1("rail")!.km <= 30
      ? [
          {
            value: km(near1("rail")!.km),
            label: /station/i.test(near1("rail")!.name)
              ? near1("rail")!.name
              : `${near1("rail")!.name || "Nearest"} station`,
          },
        ]
      : near1("mall")
        ? [{ value: km(near1("mall")!.km), label: near1("mall")!.name || "Nearest shopping centre" }]
        : []),
  ].slice(0, 3);
  const svcLede = serviceLede(s, areaMeta);
  const svcNums = serviceNums(s, areaMeta);
  const envLede = environmentLede(s, areaMeta);
  const envNums = environmentNums(s);
  const fin = s.municipality?.finance ?? null;
  const water = s.municipality?.services?.find((v) => v.key === "piped_water");
  const cleanRun = audit.length
    ? audit
        .slice()
        .reverse()
        .findIndex((a) => a.code !== "unqualified")
    : -1;
  const muniName = s.municipality?.name ?? "The municipality";
  const councilLede = s.municipality
    ? [
        lastAudit
          ? `${muniName}: ${
              lastAudit.code === "unqualified" && (cleanRun === -1 || cleanRun > 1)
                ? `${cleanRun === -1 ? audit.length : cleanRun} clean audits in a row`
                : `${lastAudit.label.toLowerCase()} in ${lastAudit.year}`
            }.`
          : `${muniName}.`,
        fin?.collection_rate !== null && fin?.collection_rate !== undefined
          ? `It collects ${num(Math.min(fin.collection_rate, 100), 0)}% of what it bills${fin.cash_months !== null ? ` and holds ${num(fin.cash_months, 1)} months of cash` : ""}.`
          : "",
        water ? `${num(water.pct, 0)}% of its households have piped water.` : "",
      ]
        .filter(Boolean)
        .join(" ")
    : "No municipality is linked to this area yet.";
  const councilNums: KeyNum[] = [
    ...(water
      ? [
          {
            value: `${num(water.pct, 0)}%`,
            label: "Homes with piped water",
            dist: "piped-water" as DistKey,
            v: water.pct,
          },
        ]
      : []),
    ...(fin?.collection_rate !== null && fin?.collection_rate !== undefined
      ? [
          {
            value: `${num(Math.min(fin.collection_rate, 100), 0)}%`,
            label: `Of bills collected, ${fin.year}`,
            dist: "collection" as DistKey,
            v: Math.min(fin.collection_rate, 100),
          },
        ]
      : []),
    ...(fin?.cash_months !== null && fin?.cash_months !== undefined
      ? [
          {
            value: num(fin.cash_months, 1),
            label: "Months of cash in hand",
            dist: "cash" as DistKey,
            v: fin.cash_months,
          },
        ]
      : []),
  ];

  const schoolFigs: KeyNum[] = s.schools
    ? [
        { value: num(s.schools.count), label: "Schools in the area", dist: "schools", v: s.schools.count },
        ...(s.schools.matric?.pct !== null && s.schools.matric?.pct !== undefined
          ? [
              {
                value: `${num(s.schools.matric.pct, 0)}%`,
                label: `Matric pass, ${areaMeta?.schools?.nsc_year ?? ""}`,
                dist: "matric" as DistKey,
                v: s.schools.matric.pct,
              },
            ]
          : []),
        { value: num(s.schools.learners), label: "Learners", dist: "learners", v: s.schools.learners },
      ]
    : [];

  return {
    card,
    above,
    below,
    short,
    cat,
    dataTo,
    saferPeers,
    saferNear,
    safetyLede,
    safetyNums,
    livingLede,
    livingNums,
    svcLede,
    svcNums,
    envLede,
    envNums,
    councilLede,
    councilNums,
    schoolFigs,
    muniName,
  };
}
