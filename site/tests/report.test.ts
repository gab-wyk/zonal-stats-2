import { describe, expect, it } from "vitest";
import { highlights, questions, type PlacedFig } from "../src/lib/report";
import type { Reading, Scorecard } from "../src/lib/scores";

const r = (pct: number, tone: Reading["tone"], word = "x"): Reading => ({ pct, tone, word, detail: "" });
const card = (over: Partial<Scorecard>): Scorecard => ({
  status: { status: "ok", nonres: null, neighbour: null },
  violent: null,
  property: null,
  direction: null,
  convenience: null,
  lively: null,
  gov: null,
  schools: null,
  visitorCaveat: false,
  mixed: false,
  ...over,
});
const fig = (label: string, better: number, dist: PlacedFig["dist"] = "hospital"): PlacedFig => ({
  value: "1",
  label,
  dist,
  v: 1,
  pos: better,
  better,
  text: `Better than ${better}% of areas`,
  tone: better >= 60 ? "good" : "poor",
});

describe("report highlights", () => {
  it("splits strengths and watch-outs, strongest first", () => {
    const c = card({ violent: r(5, "good", "Very low"), property: r(95, "poor", "Very high") });
    const { good, watch } = highlights(c, [fig("Hospital", 90), fig("Clinic", 10, "clinic")], 3);
    expect(good[0]?.key).toBe("violent");
    expect(watch[0]?.key).toBe("property");
    expect(good.map((g) => g.key)).toContain("hospital");
    expect(watch.map((g) => g.key)).toContain("clinic");
  });
  it("uses the schools rating, and never claims schools from the amenities rating", () => {
    const c = card({ convenience: r(90, "good", "Excellent"), schools: r(10, "poor", "Low") });
    const { good, watch } = highlights(c, [], 3);
    expect(good.find((g) => g.key === "convenience")?.text).not.toMatch(/school/i);
    expect(watch.find((g) => g.key === "schools")?.head).toBe("Schools: low.");
  });
  it("ignores middling figures", () => {
    const { good, watch } = highlights(card({}), [fig("Hospital", 50)], 3);
    expect(good).toEqual([]);
    expect(watch).toEqual([]);
  });
});

describe("questions to ask", () => {
  it("leads with the watch-outs, then general checks", () => {
    const qs = questions([{ key: "property", head: "", text: "" }]);
    expect(qs).toHaveLength(4);
    expect(qs[0]).toMatch(/security/);
  });
});
