import { describe, expect, it } from "vitest";
import { match, type FinderRow } from "../src/lib/finder";

const row = (over: Partial<FinderRow>): FinderRow =>
  ({
    id: "x",
    name: "X",
    district: "D",
    province: "P",
    population: 10000,
    violent: 10,
    property: 10,
    trend: 50,
    amenities: 80,
    lively: 50,
    gov: 50,
    ...over,
  }) as FinderRow;

describe("finder match", () => {
  it("counts a missing non-safety figure as the worst score", () => {
    const known = match(row({}), { violent: 2, amenities: 1 });
    const unknown = match(row({ amenities: null }), { violent: 2, amenities: 1 });
    expect(known).toBe(Math.round((90 * 2 + 80) / 3));
    expect(unknown).toBe(Math.round((90 * 2) / 3));
  });
  it("leaves out areas with no safety figure when safety is weighted", () => {
    expect(match(row({ violent: null }), { violent: 1 })).toBeNull();
  });
});
