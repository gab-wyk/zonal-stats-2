import { describe, expect, it } from "vitest";
import { verdict, type VerdictFacts } from "../src/lib/verdict";

const base: VerdictFacts = {
  name: "Testville",
  status: "ok",
  nonres: null,
  population: 24000,
  violent: { word: "Very low", tone: "good" },
  property: { word: "Very high", tone: "poor" },
};

describe("verdict", () => {
  it("leads with safety, naming the area, and contrasts the two kinds of crime", () => {
    expect(verdict(base)).toBe(
      "Violent crime in Testville is very low for South Africa, but break-ins and theft from cars are very high.",
    );
  });

  it("adds the standout crime with its numbers", () => {
    const v = verdict({
      ...base,
      violent: { word: "High", tone: "poor" },
      property: { word: "Low", tone: "good" },
      standout: { crime: "armed robbery", rate: 521, national: 195, count: 120, year: "2025/26" },
    });
    expect(v).toContain("Armed robbery stands out at 521 per 100 000 residents (120 cases in 2025/26)");
    expect(v).toContain("though recorded break-ins are low");
  });

  it("never claims anything for areas without figures or with too few residents", () => {
    expect(verdict({ ...base, status: "no_data", neighbourName: "Harding" })).toBe(
      "SAPS publishes no crime figures for Testville, so this page gives it no safety rating. Crime here is probably recorded at Harding.",
    );
    const small = verdict({ ...base, status: "too_small", population: 18 });
    expect(small).toContain("About 20 people live in Testville");
    expect(small).not.toMatch(/violent|break-ins/i);
  });

  it("puts the visitor caveat first for business districts", () => {
    expect(verdict({ ...base, nonres: "cbd" })).toMatch(/^Testville is a business district: far more people/);
  });

  it("picks only clearly unusual extras, at most two, and never the old template", () => {
    const v = verdict({
      ...base,
      schools: { rank: 10, pass: 70, n: 5, year: 2024 },
      amenities: { pct: 95, total: 300, hospitalKm: 2 },
      commute: { hub: "Cape Town CBD", text: "6 min", min: 6 },
      council: { muni: "City of Test", code: "unqualified", year: 2024 },
    });
    expect(v).toContain("Matric results in Testville are weak");
    expect(v).toContain("Everyday places are close at hand");
    expect(v).not.toContain("Cape Town CBD"); // third-strongest: dropped
    expect(v).not.toMatch(/busy at night|well served by shops, schools/);
  });

  it("never praises schools when the schools rating is low", () => {
    const v = verdict({ ...base, schools: { rank: 5, pass: 60, n: 4, year: 2024 } });
    expect(v).not.toMatch(/schools passed.*strong|strong/);
    expect(v).toContain("weak");
  });

  it("reports a zero-count standout as no recorded cases, not a smoothed rate", () => {
    const v = verdict({
      ...base,
      standout: { crime: "murder", rate: 5.2, national: 37.2, count: 0, year: "2025/26" },
    });
    expect(v).toContain("No murders were recorded in Testville in 2025/26");
  });
});
