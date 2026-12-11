/**
 * Branding switches off if a Sprint 1 gate regresses (Sprint 2 gate, phase-1 judge ruling; Red Team Bet 4:
 * never put an agent's name under a false statement). Build-time only.
 *
 * How: every build evaluates the Sprint 1 truth gates, plus F1 and F2 (which the Sprint 1 judge required
 * before branding ships), over the data being built. Only when all pass do the report and the area pack get
 * the agent panel and the "Prepared by ..." line; otherwise they build unbranded and the agents page says
 * branding is paused. The same checks fail CI (tests/gates.test.ts, tests/sprint2.test.ts,
 * scripts/check-release.mjs); this flag is the belt to those braces, so a deploy that skipped tests still
 * cannot brand a regressed report. `branding.json` publishes the result, and check-release fails if any page
 * carries the agent panel while a gate is failing. PUBLIC_AGENT_BRANDING=off switches it off by hand.
 */
import { getMeta } from "./data";
import { schoolSummary } from "./extras";
import { glanceTiles } from "./glance";
import { groups, rankLists } from "./rankings";
import { allStations, getScorecards, schoolCounts, verdict } from "./scores";
import { HEALTH_NOTE_KM, healthOutside } from "./report";

export interface Gate {
  name: string;
  ok: boolean;
  /** The first few failures, for the build log and branding.json. */
  detail: string[];
}

const BELOW = /^(Well below|Below) the SA rate$/;
const shownRatios = (text: string) =>
  [...text.matchAll(/([\d\s]+(?:,\d)?)×/g)].map((m) => Number(m[1]!.replace(/\s/g, "").replace(",", ".")));

function gate(name: string, failures: string[]): Gate {
  return { name, ok: failures.length === 0, detail: failures.slice(0, 5) };
}

/** The gates, evaluated over the built data. */
export function brandingGates(): Gate[] {
  const stations = allStations();
  const cards = getScorecards();
  const meta = getMeta();
  const schools: string[] = [];
  const words: string[] = [];
  const townships: string[] = [];
  const clinics: string[] = [];
  const cars: string[] = [];
  const murder: string[] = [];
  for (const [id, s] of stations) {
    const c = cards.get(id)!;
    // Schools: no rating where half or fewer high schools are NSC-rated, and no pass-rate comparison.
    const n = schoolCounts(s);
    if (n.high > 0 && n.rated * 2 <= n.high) {
      if (c.schools) schools.push(id);
      if (
        s.schools?.matric?.pct != null &&
        /(above|below|about the same as) the national/.test(
          schoolSummary(s.name, s.schools, meta.area?.schools),
        )
      )
        schools.push(`${id} (pass-rate comparison)`);
    }
    // Word and number agree: no "below" beside a shown ratio of 1.25x+, or break-ins below with burglary 1.0x+.
    if (c.violent || c.property)
      for (const t of glanceTiles(s, c).filter((x) => x.key === "violent" || x.key === "property")) {
        if (!BELOW.test(t.word)) continue;
        if (shownRatios(t.note ?? "").some((r) => r >= 1.25)) words.push(`${id} ${t.key}`);
        const b = /home burglary ([\d\s]+(?:,\d)?)×/.exec(t.note ?? "");
        if (b && Number(b[1]!.replace(/\s/g, "").replace(",", ".")) >= 1) words.push(`${id} break-ins`);
      }
    // The murder guard on the smoothed rate.
    const m = s.analysis?.rates.find((r) => r.key === "murder");
    const mv = m?.eb ?? m?.rate ?? null;
    if (c.violent && m?.national && mv !== null && mv > m.national && (c.violent.band ?? 0) < 2)
      murder.push(id);
    // F1: "Clinics and hospitals 0" never stands alone beside a nearby clinic.
    const h = s.amenities?.counts.find((x) => x.key === "health");
    const cl = s.living?.clinics;
    if (h && h.in_area === 0 && cl?.nearest && cl.nearest_km !== null && cl.nearest_km <= HEALTH_NOTE_KM)
      if (!healthOutside(s)) clinics.push(id);
    // F2: the theft-from-cars note never sits on a caveated area.
    if (c.carNote && c.visitorCaveat) cars.push(id);
  }
  for (const id of ["philippi-east", "philippi", "new-brighton", "kwazakele", "lingelethu-west"]) {
    const s = stations.get(id);
    const c = cards.get(id);
    if (s && c && (c.visitorCaveat || /risk to residents|visitors, workers and shoppers/.test(verdict(s, c))))
      townships.push(id);
  }
  for (const id of ["sandton", "douglasdale", "randburg"]) {
    const s = stations.get(id);
    const c = cards.get(id);
    if (s && c && glanceTiles(s, c).find((t) => t.key === "schools")?.word !== "Not rated")
      schools.push(`${id} (should read Not rated)`);
  }
  // Baseline: Mmametlake's commercial-crime batch is not a peak.
  const mm = stations.get("mmametlake");
  const baseline =
    mm && (mm.peak?.total === 1379 || mm.series.includes(1379)) ? ["mmametlake peak 1379"] : [];
  // Openings: no neighbour of a new station in "clearest fall"; Honeydew no fall from before Cosmo City.
  const nb = new Set(meta.openings?.neighbours ?? []);
  const openings: string[] = [];
  for (const g of groups())
    for (const l of rankLists(g.ids).filter((x) => x.key === "improving"))
      for (const r of l.rows) if (nb.has(r.s.id)) openings.push(`${g.slug} ${r.s.id}`);
  const hd = cards.get("honeydew");
  if (hd && /2016\/17|fell about/.test(hd.direction?.detail ?? "")) openings.push("honeydew trend");
  return [
    gate(
      "schools gate (Sandton, Douglasdale, Randburg Not rated; no tile or comparison at half or fewer)",
      schools,
    ),
    gate("one basis per year, commercial crime out of the headline (Mmametlake)", baseline),
    gate("station openings out of trend rankings (Honeydew)", openings),
    gate("crime words agree with the ratios beside them", words),
    gate("murder guard on the smoothed rate", murder),
    gate("no visitor caveat on the five named townships", townships),
    gate("F1 clinic count reconciled with the nearest clinic", clinics),
    gate("F2 theft-from-cars note only where the caveat is absent", cars),
  ];
}

export interface Branding {
  on: boolean;
  gates: Gate[];
  reason: string;
}

/** Pure: branding is on only when every gate passes and nobody switched it off. */
export function decide(gates: Gate[], env: Record<string, string | undefined> = {}): Branding {
  const failed = gates.filter((g) => !g.ok);
  const manual = /^(off|0|false|no)$/i.test(env.PUBLIC_AGENT_BRANDING ?? "");
  return {
    on: gates.length > 0 && failed.length === 0 && !manual,
    gates,
    reason: manual
      ? "switched off by PUBLIC_AGENT_BRANDING"
      : failed.length
        ? `a truth gate failed: ${failed.map((g) => g.name).join("; ")}`
        : "every truth gate passes",
  };
}

let cached: Branding | undefined;

/** Whether the agent panel and the "Prepared by" line are built, and why not if they are not. */
export function branding(): Branding {
  if (cached) return cached;
  cached = decide(brandingGates(), { ...process.env, ...import.meta.env });
  if (!cached.on) console.warn(`Agent branding is OFF: ${cached.reason}`);
  return cached;
}
