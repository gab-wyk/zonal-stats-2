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
  const { schoolSummary } = await import("../src/lib/extras");
  const { areaFaq } = await import("../src/lib/faq");
  const { visitorText } = await import("../src/lib/glance");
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
    it("compares no gated area's pass rate with the national one, on the page, report or FAQ", () => {
      let gated = 0;
      for (const [id, s] of stations) {
        const c = schoolCounts(s);
        if (!s.schools || !(c.high > 0 && c.rated * 2 <= c.high) || s.schools.matric?.pct == null) continue;
        gated++;
        const text = [
          schoolSummary(s.name, s.schools, meta.area?.schools),
          ...areaFaq(s, cards.get(id)!, [], meta.latest_year, 0, meta.area ?? null).map((q) => q.a),
        ].join(" ");
        expect(text, id).not.toMatch(/the national [\d,]+%|(above|below|about the same as) the national/);
      }
      expect(gated).toBeGreaterThan(0);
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
    it("puts far fewer metro areas in red on violent crime than the quintile words did", () => {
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
      // An invariant, not a frozen count, so a SAPS refresh cannot fail it by one area: the x-SA bands put at
      // most 65% as many metro areas in red as the old quintile words (which put 40% in red by construction).
      // On the data the ruling counted (1,013 rankable, 265 metro) that was 169 -> 100, the ruling's limit.
      expect(metroRed.length).toBeLessThanOrEqual(Math.round(0.65 * before.length));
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

  /** "1,9×" -> 1.9, from the text a reader sees. */
  const shownRatios = (text: string) =>
    [...text.matchAll(/([\d\s]+(?:,\d)?)×/g)].map((m) => Number(m[1]!.replace(/\s/g, "").replace(",", ".")));
  const BELOW = /^(Well below|Below) the SA rate$/;

  describe("word and number agree, in the text a reader sees", () => {
    it("never says 'below the SA rate' beside a shown ratio of 1.25× or more (tile, verdict, FAQ)", () => {
      let checked = 0;
      for (const [id, s] of stations) {
        const c = cards.get(id)!;
        for (const key of ["violent", "property"] as const) {
          const t = tile(id, key);
          if (!BELOW.test(t.word)) continue;
          checked++;
          for (const r of shownRatios(t.note ?? ""))
            expect(r, `${id} ${key}: ${t.word}. ${t.note}`).toBeLessThan(1.25);
        }
        // The FAQ answer and the verdict repeat the word: each sentence that says "below the SA rate" too.
        const faq = areaFaq(s, c, [], meta.latest_year, 0, meta.area ?? null)
          .map((q) => q.a)
          .join(" ");
        for (const sentence of [...verdict(s, c).split(/(?<=\.) /), ...faq.split(/(?<=\.) /)]) {
          if (!/(well )?below the SA rate per resident\./i.test(sentence)) continue;
          for (const r of shownRatios(sentence)) expect(r, `${id}: ${sentence}`).toBeLessThan(1.25);
        }
      }
      expect(checked).toBeGreaterThan(100);
    });
    it("never reads break-ins 'below the SA rate' where the tile shows home burglary at or above it", () => {
      for (const [id] of stations) {
        const t = tile(id, "property");
        if (!BELOW.test(t.word)) continue;
        const b = /home burglary ([\d\s]+(?:,\d)?)×/.exec(t.note ?? "");
        if (b) expect(Number(b[1]!.replace(/\s/g, "").replace(",", ".")), `${id}: ${t.note}`).toBeLessThan(1);
        const r = rateOf(id, "burglary-residential");
        if (r) expect(r.ratio, `${id}: smoothed home burglary`).toBeLessThan(0.95);
      }
    });
  });

  describe("wording gates", () => {
    // The preset gate lives in tests/presets.test.ts (every preset offered, each can fail).
    it("never calls break-ins high where the home burglary it shows is below the SA rate", () => {
      // Checked on the words a reader sees, not on one retired phrase: any "high"/"above" word about
      // break-ins or burglary must sit beside a home-burglary figure at or above the SA rate.
      let below = 0;
      for (const [id, s] of stations) {
        const c = cards.get(id)!;
        const b = rateOf(id, "burglary-residential");
        if (!b || !c.property) continue;
        const t = tile(id, "property");
        const v = verdict(s, c);
        if (b.ratio < 1) {
          below++;
          expect(v, id).not.toMatch(
            /(high|above)[^.;]*(break-ins|burglary)|(break-ins|burglary)[^.;]*\b(high|above)\b/i,
          );
          // The verdict names home burglary with its own figure, never one "break-ins" word.
          expect(v, id).toMatch(/home burglary is /);
          const shown = /home burglary is ([\d\s]+(?:,\d)?)×/.exec(v);
          if (shown)
            expect(Number(shown[1]!.replace(/\s/g, "").replace(",", ".")), `${id}: ${v}`).toBeLessThanOrEqual(
              1,
            );
          // A tile word above the SA rate is only ever driven by theft from cars, which the note shows.
          if (/above/i.test(t.word)) {
            const car = /theft from cars ([\d\s]+(?:,\d)?)×/.exec(t.note ?? "");
            expect(
              car && Number(car[1]!.replace(/\s/g, "").replace(",", ".")),
              `${id}: ${t.word}. ${t.note}`,
            ).toBeGreaterThanOrEqual(1.25);
          }
        }
      }
      expect(below).toBeGreaterThan(0);
    });
    it("gives every area that meets the visitor rule its caveat, and no other (rule re-implemented here)", () => {
      const VISITOR = ["theft-from-motor-vehicle", "robbery-aggravating", "carjacking"];
      const RESIDENT = ["murder", "rape", "assault-gbh"];
      let n = 0;
      for (const [id, c] of [...cards].filter(([, x]) => x.violent)) {
        const s = stations.get(id)!;
        const resident = Math.max(0, ...RESIDENT.map((k) => rateOf(id, k)?.ratio ?? 0));
        const hot = VISITOR.some((k) => {
          const r = rateOf(id, k);
          const count = s.categories.find((x) => x.key === k)?.count ?? 0;
          return r !== null && r.ratio >= 5 && count >= 10 && r.ratio >= 4 * resident;
        });
        const light =
          (s.lights?.percentile_5km ?? 0) >= 80 && (s.area?.density_pct ?? 100) < 60 && resident < 2;
        const want = Boolean(c.status.nonres || hot || light);
        if (want) n++;
        expect(c.visitorCaveat, id).toBe(want);
      }
      console.info(`areas with the visitor caveat: ${n}`);
    });
    it("never softens crime residents bear: no caveat triggered by murder, rape, assault or home burglary", () => {
      for (const [id, c] of cards) {
        if (c.visitor?.kind !== "ratio") continue;
        expect(["theft-from-motor-vehicle", "robbery-aggravating", "carjacking"], id).toContain(
          c.visitor.crime.key,
        );
        expect(c.visitor.crime.ratio, id).toBeGreaterThanOrEqual(4 * c.visitor.resident);
        // The words name only the visitor crime as overstated, never "the ratings".
        expect(visitorText(stations.get(id)!.name, c.visitor), id).not.toMatch(/the ratings read higher/);
      }
    });
    it("dense townships with high murder carry no visitor caveat, on the page, report, compare or FAQ", () => {
      // Red Team round 1, B1: each was told its murder or carjacking rate was inflated by visitors.
      for (const id of ["philippi-east", "philippi", "new-brighton", "kwazakele", "lingelethu-west"]) {
        const s = stations.get(id)!;
        const c = cards.get(id)!;
        expect(c.visitorCaveat, id).toBe(false);
        const faq = areaFaq(s, c, [], meta.latest_year, 0, meta.area ?? null)
          .map((q) => q.a)
          .join(" ");
        expect(`${verdict(s, c)} ${faq}`, id).not.toMatch(/risk to residents|visitors, workers and shoppers/);
      }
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
        if (h?.name)
          expect(h.name, id).not.toMatch(
            /^(?!.*(hospital|medi[- ]?clinic|netcare|^life\b|\barwyp\b|\bcarstenhof\b)).*\b(clinic|health cent(re|er)|chc)\b/i,
          );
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
      // Invariants that hold after any refresh: the per-crime ratios shown are the data's own.
      const r = (k: string) => scale.ratioText(rateOf("sea-point", k)!.ratio);
      expect(c.violent!.note).toMatch(/^Recorded: murder /);
      expect(c.property!.note).toBe(
        `Recorded: home burglary ${r("burglary-residential")}, theft from cars ${r("theft-from-motor-vehicle")} the SA rate`,
      );
      expect(c.visitorCaveat).toBe(true);
      // GOLDEN (2025/26 data, refresh with each SAPS release): the ruling's A1 figures.
      if (meta.latest_year === "2025/26") {
        expect(c.violent!.word).toBe("Below the SA rate");
        expect(c.violent!.note).toMatch(/^Recorded: murder \d+ cases?/);
        expect(c.property!.note).toMatch(/^Recorded: home burglary 1,9×, theft from cars 3\d× the SA rate$/);
      }
    });
    it("A3 Bramley, Sandton, Randburg: different per-crime lines, each with the visitor caveat", () => {
      const ids = ["bramley", "sandton", "randburg"];
      const notes = ids.map((id) => cards.get(id)!.violent!.note);
      expect(new Set(notes).size).toBe(3);
      for (const id of ids) expect(cards.get(id)!.visitorCaveat, id).toBe(true);
      // GOLDEN (2025/26 data, refresh with each SAPS release): the ruling's A3 words.
      if (meta.latest_year === "2025/26") {
        expect(cards.get("bramley")!.violent!.word).toBe("Well above the SA rate");
        expect(cards.get("sandton")!.violent!.word).toBe("Above the SA rate");
        expect(cards.get("randburg")!.violent!.word).toBe("Well above the SA rate");
      }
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
