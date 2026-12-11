import { describe, expect, it } from "vitest";
import { match, matchDetail, meetsFloors, PRESETS, rank, type FinderRow } from "../src/lib/finder";

const row = (over: Partial<FinderRow>): FinderRow =>
  ({
    id: "x",
    name: "X",
    district: "D",
    province: "P",
    population: 10000,
    status: "ok",
    nonres: null,
    ok: true,
    violent: 10,
    property: 10,
    vband: 1,
    pband: 1,
    burglary: 0.5,
    murder: 10,
    trend: 50,
    amenities: 80,
    lively: 50,
    gov: 50,
    schools: 60,
    services: 60,
    hospital: 5,
    ...over,
  }) as FinderRow;

describe("finder match", () => {
  it("leaves a missing non-safety figure out instead of scoring it as the worst", () => {
    const known = matchDetail(row({}), { violent: 2, amenities: 1 });
    const unknown = matchDetail(row({ amenities: null }), { violent: 2, amenities: 1 });
    expect(known?.m).toBe(Math.round((90 * 2 + 80) / 3));
    expect(unknown?.m).toBe(90);
    expect(unknown?.missing).toEqual(["amenities"]);
    expect(unknown?.of).toBe(2);
  });
  it("leaves out areas with no safety figure when safety is weighted", () => {
    expect(match(row({ violent: null }), { violent: 1 })).toBeNull();
    expect(match(row({ murder: null }), { murder: 1 })).toBeNull();
  });
});

describe("finder floors and pool", () => {
  const families = PRESETS.find((p) => p.key === "families")!;
  it("keeps high violent crime, few amenities, far hospitals and poor services out of 'best for' lists", () => {
    expect(meetsFloors(row({}), families.floors)).toBe(true);
    expect(meetsFloors(row({ vband: 3 }), families.floors)).toBe(false);
    expect(meetsFloors(row({ vband: 2 }), families.floors)).toBe(true);
    expect(meetsFloors(row({ amenities: 10 }), families.floors)).toBe(false);
    expect(meetsFloors(row({ hospital: 80 }), families.floors)).toBe(false);
    expect(meetsFloors(row({ services: 5 }), families.floors)).toBe(false);
  });
  it("each preset's blurb (holds) is true of a row that meets its floors, and false of one that does not", () => {
    for (const p of PRESETS) {
      expect(meetsFloors(row({}), p.floors), p.key).toBe(true);
      expect(p.holds(row({})), p.key).toBe(true);
    }
    const retirees = PRESETS.find((p) => p.key === "retirees")!;
    // "Violent crime no higher than about the SA rate, home burglary below it": Above fails it, and so
    // does home burglary at the SA rate.
    expect(meetsFloors(row({ vband: 3 }), retirees.floors)).toBe(false);
    expect(retirees.holds(row({ vband: 3 }))).toBe(false);
    expect(meetsFloors(row({ burglary: 1.0 }), retirees.floors)).toBe(false);
    expect(retirees.holds(row({ burglary: 1.0 }))).toBe(false);
  });
  it("weights murder in every preset", () => {
    for (const p of PRESETS) expect(p.weights.murder ?? 0).toBeGreaterThan(0);
  });
  it("never ranks business districts, unrated or small areas", () => {
    const rows = [
      row({ id: "home" }),
      row({ id: "cbd", nonres: "cbd", ok: false }),
      row({ id: "tiny", population: 900, status: "too_small", ok: false }),
      row({ id: "blank", status: "no_data", violent: null, property: null, ok: false }),
      row({ id: "old", population: 3000 }),
    ];
    expect(rank(rows, { violent: 1 }).map((x) => x.r.id)).toEqual(["home"]);
  });
  it("drops factors that are the same for every area in the pool, and breaks ties by size", () => {
    const rows = [
      row({ id: "a", violent: 20, gov: 90, population: 9000 }),
      row({ id: "b", violent: 20, gov: 90, population: 50000 }),
      row({ id: "c", violent: 40, gov: 90 }),
    ];
    const out = rank(rows, { violent: 1, gov: 3 });
    expect(out.map((x) => x.r.id)).toEqual(["b", "a", "c"]);
    expect(out[0]!.m).toBe(80); // gov is constant: left out, so the match is on violent crime alone
  });
});
