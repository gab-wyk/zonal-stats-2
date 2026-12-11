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
      if (!tr) continue;
      const q = tr.q ?? tr.p;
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

describe("suburb pilot words (lib/pilots.ts) and search (lib/search.ts)", async () => {
  const { pilotH1, pilotLead, pilotSchoolsLine, PILOT_BANNED } = await import("../src/lib/pilots");
  const { suburbPageFor } = await import("../src/lib/search");
  it("leads with the precinct, says the figures are the whole police area's, and never says safe", () => {
    expect(pilotH1({ name: "Bryanston" }, "Randburg")).toBe("Bryanston: crime for the Randburg police area");
    const lead = pilotLead({ name: "Bryanston" }, "Randburg");
    expect(lead.split(". ")[0]).toMatch(/Randburg police area/);
    expect(lead).toMatch(/for the whole Randburg police area, not for Bryanston alone/);
    expect(PILOT_BANNED.test("Is Bryanston safe?")).toBe(true);
    expect(PILOT_BANNED.test(pilotH1({ name: "Bryanston" }, "Randburg"))).toBe(false);
  });
  it("applies the schools gate to the suburb's own high schools", () => {
    const p = (high: number, rated: number) =>
      ({ name: "X", schools_near: { high, rated, km: 3 } }) as Parameters<typeof pilotSchoolsLine>[0];
    expect(pilotSchoolsLine(p(9, 2))).toMatch(/not rated/);
    expect(pilotSchoolsLine(p(4, 2))).toMatch(/not rated/);
    expect(pilotSchoolsLine(p(5, 3))).not.toMatch(/not rated|national/);
  });
  it("A2: 'Bryanston' finds its suburb page exactly; a prefix only suggests it", () => {
    const pages = [{ slug: "bryanston", name: "Bryanston", precinct: "Randburg" }];
    expect(suburbPageFor(pages, "bryanston")).toEqual({ page: pages[0], exact: true });
    expect(suburbPageFor(pages, " Bryanston ")?.exact).toBe(true);
    expect(suburbPageFor(pages, "Brya")?.exact).toBe(false);
    expect(suburbPageFor(pages, "Br")).toBeUndefined();
  });
});

describe.skipIf(!HAVE)("suburb pilot gates over the built data", async () => {
  const { getPilots, getIndex } = await import("../src/lib/data");
  const { getScorecard } = await import("../src/lib/scores");
  const { pilotH1, PILOT_BANNED } = await import("../src/lib/pilots");
  const pilots = getPilots();
  const name = (id: string) => getIndex().find((r) => r.id === id)!.name;
  it("is at most 50 pages, at most one per precinct, each with suburb-specific facts", () => {
    expect(pilots.length).toBeGreaterThan(0);
    expect(pilots.length).toBeLessThanOrEqual(50);
    expect(new Set(pilots.map((p) => p.station_id)).size).toBe(pilots.length);
    for (const p of pilots) {
      expect(PILOT_BANNED.test(pilotH1(p, name(p.station_id))), p.slug).toBe(false);
      expect(p.schools.length, p.slug).toBeGreaterThan(0);
      expect(p.amenities.length, p.slug).toBeGreaterThanOrEqual(3);
      expect(p.stations.length, p.slug).toBeGreaterThan(0);
      // The precinct's own schools tile keeps the Sprint 1 gate.
      const c = getScorecard(p.station_id);
      expect(c.status.status, p.slug).toBe("ok");
    }
    console.info(`suburb pilot: ${pilots.map((p) => `${p.name} (${name(p.station_id)})`).join(", ")}`);
  });
  it("A2: Bryanston has a page, for Randburg, naming Sandton too", () => {
    const b = pilots.find((p) => p.slug === "bryanston")!;
    expect(b.station_id).toBe("randburg");
    expect(b.also).toContain("sandton");
  });
});

describe("4R agent pack: the agent's details (lib/agent.ts)", async () => {
  const { agentLine, cleanAgent, whatsappHref, NOT_ENDORSED } = await import("../src/lib/agent");
  it("writes the locked line, with the non-endorsement sentence, from cleaned fields", () => {
    const a = cleanAgent({
      name: "  Pieter  Botha ",
      agency: "Example Realty",
      phone: "082 555 0101<script>",
    });
    expect(a).toEqual({ name: "Pieter Botha", agency: "Example Realty", phone: "082 555 0101" });
    expect(agentLine(a!)).toBe(
      "Prepared by Pieter Botha, Example Realty (082 555 0101) using za-stats. za-stats does not verify or endorse this agent.",
    );
    expect(NOT_ENDORSED).toBe("za-stats does not verify or endorse this agent.");
  });
  it("needs a name, limits lengths, and strips control and direction-override characters", () => {
    expect(cleanAgent({ agency: "X" })).toBeNull();
    expect(cleanAgent(null)).toBeNull();
    expect(cleanAgent({ name: "x".repeat(200) })!.name.length).toBe(60);
    // A right-to-left override could reorder the locked sentence on paper.
    expect(cleanAgent({ name: "Eve‮ tnega" })!.name).toBe("Eve tnega");
  });
  it("shares on WhatsApp with only the page address and a fixed text", () => {
    const h = whatsappHref(
      "Douglasdale: crime, schools and services",
      "https://example.org/area/douglasdale/",
    );
    expect(h).toBe(
      "https://wa.me/?text=Douglasdale%3A%20crime%2C%20schools%20and%20services%3A%20https%3A%2F%2Fexample.org%2Farea%2Fdouglasdale%2F",
    );
  });
});

describe("4R: branding switches off when a truth gate regresses (lib/branding.ts)", async () => {
  const { decide } = await import("../src/lib/branding");
  const pass = { name: "a", ok: true, detail: [] };
  const fail = { name: "schools gate", ok: false, detail: ["sandton"] };
  it("is on only when every gate passes and nobody switched it off", () => {
    expect(decide([pass, pass]).on).toBe(true);
    expect(decide([pass, fail]).on).toBe(false);
    expect(decide([pass, fail]).reason).toMatch(/schools gate/);
    expect(decide([pass], { PUBLIC_AGENT_BRANDING: "off" }).on).toBe(false);
    expect(decide([]).on).toBe(false);
  });
});

describe.skipIf(!HAVE)("4R: today's truth gates, over the built data", async () => {
  const { brandingGates, branding } = await import("../src/lib/branding");
  it("all pass, so branding is on", () => {
    const gates = brandingGates();
    for (const g of gates) expect(g.detail, g.name).toEqual([]);
    expect(gates.length).toBeGreaterThanOrEqual(8);
    expect(branding().on).toBe(true);
  });
  it("can fail: a regressed schools tile on Sandton turns branding off", async () => {
    const { getScorecards } = await import("../src/lib/scores");
    const { decide } = await import("../src/lib/branding");
    const c = getScorecards().get("sandton")!;
    const before = c.schools;
    c.schools = { pct: 70, word: "Above average", tone: "good", detail: "" };
    try {
      const gates = brandingGates();
      expect(gates.find((g) => g.name.startsWith("schools gate"))!.ok).toBe(false);
      expect(decide(gates).on).toBe(false);
    } finally {
      c.schools = before;
    }
  });
});
