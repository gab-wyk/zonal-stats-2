import { describe, expect, it } from "vitest";
import {
  betterShare,
  crimeShare,
  crimeTone,
  crimeWord,
  displayName,
  districtLabel,
  fifth,
  rankable,
  schoolWord,
  statusOf,
} from "../src/lib/scale";

describe("the one rating scale", () => {
  it("names crime fifths and their tones", () => {
    expect([5, 25, 50, 70, 95].map(crimeWord)).toEqual(["Very low", "Low", "Average", "High", "Very high"]);
    expect([5, 45, 95].map(crimeTone)).toEqual(["good", "fair", "poor"]);
    expect([0, 19, 20, 99, 100].map(fifth)).toEqual([0, 0, 1, 4, 4]);
    expect(schoolWord(85)).toBe("Very good");
  });

  it("says a bad result as 'higher than', a good one as 'lower than', never 0% or 100%", () => {
    expect(crimeShare(94)).toBe("Higher than in 94% of areas");
    expect(crimeShare(18)).toBe("Lower than in 82% of areas");
    expect(crimeShare(100)).toBe("Higher than in 99% of areas");
    expect(crimeShare(0)).toBe("Lower than in 99% of areas");
    expect(betterShare(0, "councils")).toBe("Worse than 99% of councils");
  });
});

describe("statusOf: the data contract with defaults", () => {
  it("uses the pipeline's fields when present", () => {
    expect(statusOf({ data_status: "too_small", nonresidential: "cbd", neighbour: "x" })).toEqual({
      status: "too_small",
      nonres: "cbd",
      neighbour: "x",
    });
  });
  it("falls back: all-zero or missing series is no data, never zero crime", () => {
    expect(statusOf({ total: 0, series: [0, 0, null] }).status).toBe("no_data");
    expect(statusOf({ total: null, series: [] }).status).toBe("no_data");
    expect(statusOf({ total: 8, series: [5, 8], population: 18 }).status).toBe("too_small");
    expect(statusOf({ total: 800, series: [5, 8], population: 20000 })).toEqual({
      status: "ok",
      nonres: null,
      neighbour: null,
    });
  });
  it("ranks only rated, residential areas with 5,000+ residents", () => {
    const ok = { status: "ok" as const, nonres: null, neighbour: null };
    expect(rankable(ok, 6000)).toBe(true);
    expect(rankable(ok, 4000)).toBe(false);
    expect(rankable({ ...ok, nonres: "cbd" }, 40000)).toBe(false);
    expect(rankable({ ...ok, status: "no_data" }, 40000)).toBe(false);
  });
});

describe("display names", () => {
  it("fixes raw SAPS names", () => {
    expect(displayName("int-airp-king-shaka", "Int Airp King Shaka")).toBe(
      "King Shaka International Airport",
    );
    expect(displayName("heidelberg-c", "Heidelberg(C)")).toBe("Heidelberg (Western Cape)");
    expect(displayName("x", "Somewhere(EC)")).toBe("Somewhere (Eastern Cape)");
    expect(displayName("sea-point", "Sea Point")).toBe("Sea Point");
  });
  it("names metros and port groups plainly", () => {
    expect(districtLabel("Johannesburg District")).toBe("City of Johannesburg");
    expect(districtLabel("Kwazulu-Natal: ports of entry: Air")).toBe("Airports, KwaZulu-Natal");
    expect(districtLabel("Ugu District")).toBe("Ugu District");
  });
});
