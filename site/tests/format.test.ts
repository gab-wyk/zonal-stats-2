import { describe, expect, it } from "vitest";
import { direction, monthLabel, monthRange, num, ordinal, pct, slug, titleCase } from "../src/lib/format";

describe("format", () => {
  it("formats numbers the South African way and handles missing values", () => {
    expect(num(1452038)).toMatch(/^1\s452\s038$/);
    expect(num(null)).toBe("–");
    expect(num(2.549, 1)).toMatch(/^2[.,]5$/);
  });

  it("signs percentages with a true minus", () => {
    expect(pct(0.1234)).toBe("+12.3%");
    expect(pct(-0.0925)).toBe("−9.3%");
    expect(pct(0)).toBe("0.0%");
    expect(pct(null)).toBe("–");
    expect(pct(Number.NaN)).toBe("–");
  });

  it("treats small changes as flat", () => {
    expect(direction(0.01)).toBe("flat");
    expect(direction(0.05)).toBe("up");
    expect(direction(-0.05)).toBe("down");
    expect(direction(null)).toBe("none");
  });

  it("labels months and ranges", () => {
    expect(monthLabel("2026-09")).toBe("Sep 2026");
    expect(monthRange("2026-04", "2026-09")).toBe("Apr–Sep 2026");
    expect(monthRange("2025-10", "2026-03")).toBe("Oct 2025–Mar 2026");
  });

  it("builds ordinals, slugs and former names", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101].map(ordinal)).toEqual([
      "1st",
      "2nd",
      "3rd",
      "4th",
      "11th",
      "12th",
      "13th",
      "21st",
      "22nd",
      "101st",
    ]);
    expect(slug("KwaZulu-Natal")).toBe("kwazulu-natal");
    expect(slug("Pretoria Moot")).toBe("pretoria-moot");
    expect(titleCase("east-london")).toBe("East London");
  });
});
