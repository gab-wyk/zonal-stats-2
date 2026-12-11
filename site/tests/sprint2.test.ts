/**
 * Sprint 2 gates (Sprint 1 judge follow-ups F1-F6), checked over the real generated data and on pure
 * functions. Each block names the follow-up it enforces. Data blocks skip when the data has not been built
 * (CI builds it first; gates.test.ts fails in CI if it is missing).
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { firstWithData } from "../src/lib/format";
import { carNote, type CrimeRatio } from "../src/lib/scale";
import { verdict as writeVerdict, type VerdictFacts } from "../src/lib/verdict";

const DATA = join(process.cwd(), "public", "data");
const HAVE = existsSync(join(DATA, "index.json"));

const r = (key: string, ratio: number, count: number | null = 50): CrimeRatio => ({
  key,
  label: key,
  ratio,
  count,
});

describe("F2 theft-from-cars note: the rule", () => {
  const base = { nonres: null, lightPct: 50, densityPct: 90 };
  // Point, Durban: theft from cars 9.9x, murder 2.5x, home burglary 0.4x. Contrast 3.98 < 4: no caveat.
  const point = [r("theft-from-motor-vehicle", 9.9), r("murder", 2.49), r("burglary-residential", 0.41)];
  it("applies to a town centre that misses the visitor caveat", () => {
    expect(carNote({ ...base, ratios: point })).toEqual({ ratio: 9.9, resident: 2.49 });
  });
  it("never applies where the visitor caveat already does, below 5x, on few cases, or where another crime is higher", () => {
    expect(carNote({ ...base, ratios: [r("theft-from-motor-vehicle", 35), r("murder", 0.4)] })).toBeNull();
    expect(carNote({ ...base, ratios: [r("theft-from-motor-vehicle", 4.9), r("murder", 2)] })).toBeNull();
    expect(carNote({ ...base, ratios: [r("theft-from-motor-vehicle", 9, 9), r("murder", 3)] })).toBeNull();
    expect(
      carNote({ ...base, ratios: [r("theft-from-motor-vehicle", 6), r("murder", 3), r("carjacking", 7)] }),
    ).toBeNull();
  });
});

describe("F3 charts start at their first figure", () => {
  it("skips the empty years before 2015/16", () => {
    expect(firstWithData([null, null, 3, 4], [null, 1, 2, 3])).toBe(1);
    expect(firstWithData([null, null, 3, 4])).toBe(2);
    expect(firstWithData([null, null], [])).toBe(0);
  });
});

describe("F6 murder on one basis", () => {
  const facts = (count: number, rate: number): VerdictFacts =>
    ({
      name: "Testville",
      status: "ok",
      nonres: null,
      population: 54_000,
      total: 1000,
      year: "2025/26",
      neighbourName: null,
      violent: null,
      property: null,
      standout: { crime: "murder", rate, national: 37.2, count, year: "2025/26" },
      mixedSuburbs: null,
      trend: null,
      schools: null,
      amenities: null,
      commute: null,
      council: null,
    }) as unknown as VerdictFacts;
  it("sets a small count against the count the national rate implies, never against a rate", () => {
    const v = writeVerdict(facts(1, 2.1)).replace(/[\u00a0\u202f]/g, " ");
    expect(v).toMatch(
      /1 case in 2025\/26, where the national rate of 37 per 100 000 residents would mean about 20 for its 54 000 residents/,
    );
    expect(v).not.toMatch(/case[^.]*against 37 per 100 000/);
  });
  it("does the same where none were recorded", () => {
    expect(writeVerdict(facts(0, 0)).replace(/[\u00a0\u202f]/g, " ")).toMatch(
      /No murders were recorded[^.]*would mean about 20/,
    );
  });
});

describe.skipIf(!HAVE)("Sprint 2 data gates (F1-F6)", async () => {
  const { allStations, getScorecards, verdict, FRAGILE_TEXT } = await import("../src/lib/scores");
  const { glanceTiles, carNoteText } = await import("../src/lib/glance");
  const { healthOutside } = await import("../src/lib/report");
  const { rankLists, groups } = await import("../src/lib/rankings");
  const stations = allStations();
  const cards = getScorecards();

  it("F1: Bramley's report reconciles 0 mapped clinics with Masakhane Clinic 0,8 km away", () => {
    expect(healthOutside(stations.get("bramley")!)).toMatch(
      /Masakhane Clinic, is under 1 km from the centre, outside the area/,
    );
    // And says nothing where clinics are mapped inside.
    expect(healthOutside(stations.get("sea-point")!)).toBeNull();
  });
  it("F1: every area with 0 mapped health facilities and a clinic within 5 km gets the line", () => {
    let n = 0;
    for (const [id, s] of stations) {
      const h = s.amenities?.counts.find((c) => c.key === "health");
      const c = s.living?.clinics;
      if (!h || h.in_area > 0 || !c?.nearest || c.nearest_km === null || c.nearest_km > 5) continue;
      n++;
      expect(healthOutside(s), id).toMatch(new RegExp(c.nearest.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    }
    console.info(`F1 clinic lines: ${n}`);
    expect(n).toBeGreaterThanOrEqual(3);
  });
  it("F1: no verdict or FAQ counts an amenity twice (near is a subset of in_area)", () => {
    for (const [, s] of stations)
      for (const c of s.amenities?.counts ?? []) expect(c.near).toBeLessThanOrEqual(c.in_area);
    const s = stations.get("bramley")!;
    const total = s.amenities!.counts.filter((c) => c.key !== "schools").reduce((a, c) => a + c.in_area, 0);
    const v = verdict(s, cards.get("bramley")!);
    if (/are mapped in Bramley/.test(v)) expect(v).toContain(`${total} are mapped in Bramley`);
  });

  it("F2: the six town centres the judge named get the theft-from-cars note, and no township gets it", () => {
    const got = [...cards].filter(([, c]) => c.carNote).map(([id]) => id);
    console.info(`F2 theft-from-cars notes: ${got.join(", ")}`);
    for (const id of ["point", "brixton", "potchefstroom", "madeira", "kroonstad", "kimberley"])
      expect(got, id).toContain(id);
    for (const id of ["philippi-east", "philippi", "new-brighton", "kwazakele", "lingelethu-west"])
      expect(got, id).not.toContain(id);
    for (const id of got) {
      const c = cards.get(id)!;
      expect(c.visitorCaveat, id).toBe(false);
      const text = carNoteText(stations.get(id)!.name, c.carNote!);
      // Theft from cars only; the caveat's own phrases stay with the caveat.
      expect(text, id).not.toMatch(/risk to residents|visitors, workers and shoppers|the ratings/);
      expect(text, id).toMatch(/Nothing else is discounted/);
    }
  });

  it("F3: every area's trend chart has a figure in its first year", () => {
    for (const [id, s] of stations) {
      const i = firstWithData(s.series);
      if (s.series.some((v) => v !== null)) expect(s.series[i], id).not.toBeNull();
    }
  });

  it("F4: a label within 0.01 of the cut-off is marked fragile, and the tile and 'clearest fall' list say so", () => {
    const t = stations.get("rondebosch")!.analysis!.trends.find((x) => x.key === "total")!;
    expect(t.label).toBe("falling");
    expect(t.fragile).toBe(true);
    expect(cards.get("rondebosch")!.direction!.detail).toContain(FRAGILE_TEXT);
    let fragile = 0;
    for (const [id, s] of stations) {
      const tr = s.analysis?.trends.find((x) => x.key === "total");
      if (!tr || tr.q === undefined) continue;
      const q = (tr as { q?: number | null }).q ?? tr.p;
      if (q === null || q === undefined) continue;
      expect(Boolean(tr.fragile), `${id} q=${q}`).toBe(Math.abs(q - 0.05) <= 0.01);
      if (tr.fragile) fragile++;
    }
    console.info(`F4 fragile trend labels: ${fragile}`);
    for (const g of groups())
      for (const l of rankLists(g.ids).filter((x) => x.key === "improving"))
        for (const row of l.rows) {
          const tr = row.s.analysis?.trends.find((x) => x.key === "total");
          if (tr?.fragile) expect(row.value, `${g.slug} ${row.s.id}`).toMatch(/borderline/);
        }
  });

  it("F5: 'About the SA rate' never stands alone: every About tile carries per-crime ratios and positions", () => {
    let about = 0;
    let rated = 0;
    for (const [id, c] of cards) {
      if (!c.violent) continue;
      rated++;
      const t = glanceTiles(stations.get(id)!, c).find((x) => x.key === "violent")!;
      if (t.word !== "About the SA rate") continue;
      about++;
      expect(t.note, id).toMatch(/^Recorded: murder /);
      expect((t.lines ?? []).join(" "), id).toMatch(/Nationally: (worse|better) than \d+%/);
      expect(t.lines!.length, id).toBeGreaterThanOrEqual(2);
    }
    console.info(`F5 violent 'About': ${about} of ${rated} rated areas`);
    // Monitored, not frozen: an alarm if the middle band swallows most areas (548 of 1,101 at Sprint 1).
    expect(about / rated).toBeLessThan(0.6);
  });

  it("F6: no verdict sets a murder count against a national rate", () => {
    for (const [id, s] of stations) {
      const v = verdict(s, cards.get(id)!);
      expect(v, id).not.toMatch(/\d+ cases?( in \d{4}\/\d{2})?, against [\d,]+ per 100 000/);
      expect(v, id).not.toMatch(/recorded in [^.;]*; the national rate is/);
    }
  });
});
