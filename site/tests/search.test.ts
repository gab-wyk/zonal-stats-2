import { describe, expect, it } from "vitest";
import { searchStations } from "../src/lib/search";

const rows = [
  {
    id: "makhanda",
    name: "Makhanda",
    district: "Sarah Baartman District",
    province: "Eastern Cape",
    aliases: ["grahamstown"],
  },
  { id: "sandton", name: "Sandton", district: "Johannesburg District", province: "Gauteng", aliases: [] },
  {
    id: "sandringham",
    name: "Sandringham",
    district: "Johannesburg District",
    province: "Gauteng",
    aliases: [],
  },
  {
    id: "kwazakele",
    name: "Kwazakele",
    district: "Nelson Mandela District",
    province: "Eastern Cape",
    aliases: [],
  },
];

describe("searchStations", () => {
  it("ranks exact, then prefix matches", () => {
    expect(searchStations(rows, "sandton").map((r) => r.id)).toEqual(["sandton"]);
    expect(searchStations(rows, "sand").map((r) => r.id)).toEqual(["sandringham", "sandton"]);
  });

  it("finds stations by their former names", () => {
    expect(searchStations(rows, "Grahams")[0]?.id).toBe("makhanda");
  });

  it("matches districts and provinces, ignores short queries", () => {
    expect(searchStations(rows, "nelson mandela").map((r) => r.id)).toEqual(["kwazakele"]);
    expect(searchStations(rows, "s")).toEqual([]);
  });
});
