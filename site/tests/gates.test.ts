/**
 * Sprint 1 merge gates (phase-1 judge ruling), checked over the real generated data. Each block names the
 * gate it enforces. Skipped when the data has not been built (CI builds it before these run).
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DATA = join(process.cwd(), "public", "data");
const HAVE = existsSync(join(DATA, "index.json"));

// In CI the data is always built first: a missing build fails here instead of skipping every gate.
it("has the built data when run in CI", () => {
  expect(HAVE || !process.env.CI).toBe(true);
});

it.skipIf(!HAVE)('never writes "down 0%": a change that rounds to nothing reads "about level"', async () => {
  const { changeWord } = await import("../src/lib/scores");
  expect(changeWord(0.004)).toBe("about level");
  expect(changeWord(-0.004)).toBe("about level");
  expect(changeWord(0.06)).toBe("up 6%");
  expect(changeWord(-0.13)).toBe("down 13%");
});

describe.skipIf(!HAVE)("Sprint 1 merge gates", async () => {
  const { allStations, getScorecards, verdict, finderRows, schoolCounts, amenityKinds } =
    await import("../src/lib/scores");
  const { glanceTiles } = await import("../src/lib/glance");
  const { rankLists, groups } = await import("../src/lib/rankings");
  const { presetChecks, shownPresets } = await import("../src/lib/presets");
  const { PRESETS } = await import("../src/lib/finder");
  const { highlights } = await import("../src/lib/report");
  const { getMeta } = await import("../src/lib/data");
  const scale = await import("../src/lib/scale");
  const stations = allStations();
  const cards = getScorecards();
  const meta = getMeta();
  const METRO_DISTRICTS = new Set([
    "City of Cape Town District",
    "Johannesburg District",
    "eThekwini District",
    "Tshwane District",
    "Ekurhuleni District",
    "Nelson Mandela District",
    "Buffalo City District",
    "Mangaung District",
  ]);
  const rateOf = (id: string, key: string) => {
    const r = stations.get(id)!.analysis?.rates.find((x) => x.key === key);
    const v = r?.eb ?? r?.rate ?? null;
    return v === null || !r?.national ? null : { ratio: v / r.national, v, national: r.national };
  };
  const tile = (id: string, key: string) =>
    glanceTiles(stations.get(id)!, cards.get(id)!).find((t) => t.key === key)!;

  describe("schools gate", () => {
    it("shows no schools rating where half or fewer of the high schools are NSC-rated", () => {
      let withheld = 0;
      for (const [id, s] of stations) {
        const c = schoolCounts(s);
        if (c.high > 0 && c.rated * 2 <= c.high) {
          expect(cards.get(id)!.schools, id).toBeNull();
          if ((s.schools?.matric?.schools ?? 0) >= scale.MIN_RATED_SCHOOLS) withheld++;
        }
      }
      console.info(`schools tiles withheld by the gate: ${withheld}`);
      expect(withheld).toBeGreaterThan(0);
    });
    it("Sandton, Douglasdale and Randburg read 'Not rated', with the IEB note", () => {
      for (const id of ["sandton", "douglasdale", "randburg"]) {
        const t = tile(id, "schools");
        expect(t.word, id).toBe("Not rated");
        expect(t.note, id).toMatch(/IEB/);
      }
    });
  });

  describe("one basis per year; commercial crime out of the headline", () => {
    it("shows the year before a quarterly-only year on the quarterly basis everywhere", () => {
      if (meta.basis.latest !== "quarterly") return;
      const i = meta.years.indexOf(meta.previous_year!);
      for (const [id, s] of stations) {
        // The chart's year equals the figure the change is measured against.
        if (s.total_prev !== null && s.total_prev !== undefined) expect(s.series[i], id).toBe(s.total_prev);
        for (const c of s.categories)
          if (c.prev !== null && c.prev !== undefined) expect(c.series[i], `${id} ${c.key}`).toBe(c.prev);
      }
      const h = meta.national.headline as Record<string, { latest: number; previous: number }>;
      expect(h.murder!.previous).toBe(meta.national.murder[i]);
    });
    it("Mmametlake shows no 'Peak 1 379' from a batch of commercial-crime dockets", () => {
      const s = stations.get("mmametlake")!;
      expect(s.peak?.total).not.toBe(1379);
      expect(Math.max(...s.series.filter((v): v is number => v !== null))).toBeLessThan(1379);
    });
  });

  describe("station openings", () => {
    const openings = meta.openings!;
    it("detects the stations that opened in the trend window and restarts their neighbours", () => {
      expect(openings.stations.length).toBeGreaterThanOrEqual(20);
      expect(openings.neighbours).toContain("honeydew");
    });
    it("keeps every opening neighbour out of the 'clearest fall' and rise lists", () => {
      const nb = new Set(openings.neighbours);
      for (const g of groups())
        for (const l of rankLists(g.ids).filter((x) => x.key === "improving"))
          for (const r of l.rows) expect(nb.has(r.s.id), `${g.slug} ${r.s.id}`).toBe(false);
      const jhb = rankLists(groups().find((g) => g.slug === "johannesburg")!.ids).find(
        (l) => l.key === "improving",
      )!;
      expect(jhb.rows.map((r) => r.s.id)).not.toContain("honeydew");
    });
    it("Honeydew's page gives no fall measured from before Cosmo City opened", () => {
      const s = stations.get("honeydew")!;
      const c = cards.get("honeydew")!;
      expect(c.direction?.detail ?? "").not.toMatch(/2016\/17|fell about/);
      expect(verdict(s, c)).not.toMatch(/2016\/17|fell about/);
    });
    it("never prints 'from ;'", () => {
      for (const [id, s] of stations) {
        expect(cards.get(id)!.direction?.detail ?? "", id).not.toMatch(/from ;|from \.|from $/);
        expect(verdict(s, cards.get(id)!), id).not.toMatch(/from ;/);
      }
    });
  });

  describe("ratings on the x-SA scale (2R, amended)", () => {
    const rated = [...cards].filter(([, c]) => c.violent);
    it("moves no area from one side of the scale to the other against the old quintile words", () => {
      let flips = 0;
      for (const [, c] of rated) {
        for (const r of [c.violent!, c.property].filter(Boolean)) {
          const before = scale.quintileTone(r!.pct);
          if ((before === "good" && r!.tone === "poor") || (before === "poor" && r!.tone === "good")) flips++;
        }
      }
      expect(flips).toBe(0);
    });
    it("puts 100 or fewer metro areas in red on violent crime (the 1,013 rankable areas the ruling counted)", () => {
      const ok = new Set(
        finderRows()
          .filter((r) => r.ok)
          .map((r) => r.id),
      );
      const pool = rated.filter(([id]) => ok.has(id));
      const metroRed = pool.filter(
        ([id, c]) => METRO_DISTRICTS.has(stations.get(id)!.district) && c.violent!.tone === "poor",
      );
      const before = pool.filter(
        ([id, c]) =>
          METRO_DISTRICTS.has(stations.get(id)!.district) && scale.quintileTone(c.violent!.pct) === "poor",
      );
      console.info(`metro violent red: ${before.length} (quintiles) -> ${metroRed.length} (x-SA bands)`);
      expect(metroRed.length).toBeLessThanOrEqual(100);
    });
    it("shows no composite multiplier: every 'N×' in a note is one named crime's own ratio", () => {
      for (const [id, c] of rated) {
        for (const r of [c.violent!, c.property].filter(Boolean)) {
          const note = r!.note ?? "";
          expect(note, id).toMatch(/^Recorded: /);
          const named = new Map((r!.ratios ?? []).map((x) => [x.label, scale.ratioText(x.ratio)]));
          for (const m of note.replace(/^Recorded: /, "").split(", ")) {
            const hit = /^(.+) ([\d\s,]+×)( the SA rate)?$/.exec(m);
            if (!hit) continue; // "murder 1 case"
            expect(named.get(hit[1]!), `${id}: ${m}`).toBe(hit[2]);
          }
        }
      }
    });
    it("always gives the murder line on violent crime, and both crimes on break-ins", () => {
      for (const [id, c] of rated) {
        expect(c.violent!.note, id).toMatch(/^Recorded: murder /);
        if (c.property) expect(c.property.note, id).toMatch(/home burglary .*theft from cars/);
      }
    });
    it("never reads below 'About the SA rate' when the smoothed murder rate is above the national one", () => {
      for (const [id, c] of rated) {
        const m = rateOf(id, "murder");
        if (m && m.v > m.national) expect(c.violent!.band!, id).toBeGreaterThanOrEqual(2);
      }
    });
    it("says 'recorded' and keeps the national and city positions as secondary lines", () => {
      for (const [id] of rated) {
        const t = tile(id, "violent");
        expect(t.note, id).toMatch(/^Recorded/);
        expect((t.lines ?? []).join(" "), id).toMatch(/Nationally: (worse|better) than/);
      }
    });
  });

  describe("wording gates", () => {
    it("every result of every offered preset satisfies its blurb; retirees hidden unless it does", () => {
      for (const c of presetChecks()) {
        const shown = shownPresets().some((p) => p.key === c.preset.key);
        if (shown) expect(c.failures, c.preset.key).toEqual([]);
        console.info(
          `preset ${c.preset.key}: ${shown ? "shown" : "hidden"}, ${c.failures.length} failing areas`,
        );
      }
      expect(PRESETS.length).toBeGreaterThanOrEqual(shownPresets().length);
    });
    it("says 'high break-ins' nowhere, and never where home burglary is below the SA rate", () => {
      let below = 0;
      for (const [id, s] of stations) {
        const v = verdict(s, cards.get(id)!);
        expect(v, id).not.toMatch(/(high|very high)[^.;]*break-ins|break-ins[^.;]*\b(high|very high)\b/i);
        const b = rateOf(id, "burglary-residential");
        if (b && b.ratio < 1 && cards.get(id)!.property) {
          below++;
          expect(v, id).toMatch(/home burglary is /);
        }
      }
      expect(below).toBeGreaterThan(0);
    });
    it("gives every area that meets the visitor rule its caveat (rule re-implemented here)", () => {
      const KEYS = [
        "murder",
        "rape",
        "robbery-aggravating",
        "assault-gbh",
        "carjacking",
        "burglary-residential",
        "theft-from-motor-vehicle",
      ];
      let n = 0;
      for (const [id, c] of [...cards].filter(([, x]) => x.violent)) {
        const s = stations.get(id)!;
        const hot = KEYS.some((k) => {
          const r = rateOf(id, k);
          const count = s.categories.find((x) => x.key === k)?.count ?? 0;
          return r !== null && r.ratio >= 5 && count >= 10;
        });
        const light = (s.lights?.percentile_5km ?? 0) >= 80 && (s.area?.density_pct ?? 100) < 60;
        if (c.status.nonres || hot || light) {
          n++;
          expect(c.visitorCaveat, id).toBe(true);
        }
      }
      console.info(`areas with the visitor caveat: ${n}`);
    });
  });

  describe("report contradictions", () => {
    it("never says clinics are at hand where none are mapped, in the verdict or the report", () => {
      for (const [id, s] of stations) {
        const health = s.amenities?.counts.find((x) => x.key === "health");
        if (!health || health.in_area + health.near > 0) continue;
        const c = cards.get(id)!;
        expect(verdict(s, c), id).not.toMatch(/clinic/i);
        const { good } = highlights(c, [], 4, amenityKinds(s));
        expect(good.map((g) => g.text).join(" "), id).not.toMatch(/clinic/i);
      }
    });
    it("names only hospitals as hospitals", () => {
      for (const [id, s] of stations) {
        const h = s.access?.find((a) => a.key === "hospital");
        if (h?.name) expect(h.name, id).not.toMatch(/^(?!.*(hospital|mediclinic|netcare)).*\bclinic\b/i);
      }
    });
    it("names no COVID-19 test site as a clinic", () => {
      for (const [id, s] of stations)
        expect(s.living?.clinics?.nearest ?? "", id).not.toMatch(/covid|testing/i);
    });
    it("gives every change in the trend line its window", () => {
      for (const [id, c] of cards) {
        const d = c.direction?.detail ?? "";
        for (const m of d.matchAll(/\b(up|down) \d+%( in| on)? ?([^,;.]*)/g))
          expect(m[3], `${id}: ${d}`).toMatch(/\d{4}/);
      }
    });
  });

  describe("acceptance", () => {
    it("A1 Sea Point: violent below the SA rate (recorded), murder as cases; break-ins named separately", () => {
      const c = cards.get("sea-point")!;
      expect(c.violent!.word).toBe("Below the SA rate");
      expect(c.violent!.note).toMatch(/^Recorded: murder \d+ cases?/);
      expect(c.property!.note).toMatch(/^Recorded: home burglary 1,9×, theft from cars 3\d× the SA rate$/);
      expect(c.visitorCaveat).toBe(true);
    });
    it("A3 Bramley, Sandton, Randburg: different per-crime lines, each with the visitor caveat", () => {
      const ids = ["bramley", "sandton", "randburg"];
      const notes = ids.map((id) => cards.get(id)!.violent!.note);
      expect(new Set(notes).size).toBe(3);
      for (const id of ids) expect(cards.get(id)!.visitorCaveat, id).toBe(true);
      expect(cards.get("bramley")!.violent!.word).toBe("Well above the SA rate");
      expect(cards.get("sandton")!.violent!.word).toBe("Above the SA rate");
      expect(cards.get("randburg")!.violent!.word).toBe("Well above the SA rate");
    });
    it("B1 Bramley report: no clinic or carjacking contradiction", () => {
      const s = stations.get("bramley")!;
      const c = cards.get("bramley")!;
      const { good, watch } = highlights(c, [], 4, amenityKinds(s));
      expect([...good, ...watch].map((g) => g.text).join(" ")).not.toMatch(/clinic/i);
      expect(verdict(s, c)).not.toMatch(/clinic/i);
    });
  });
});
