import { describe, expect, it } from "vitest";
import { matchedPlace, searchAreas } from "../src/lib/search";

const rows = [
  {
    id: "makhanda",
    name: "Makhanda",
    district: "Sarah Baartman District",
    province: "Eastern Cape",
    aliases: ["grahamstown"],
  },
  {
    id: "sandton",
    name: "Sandton",
    district: "Johannesburg District",
    province: "Gauteng",
    aliases: [],
    places: ["Sandown", "Morningside"],
  },
  {
    id: "sea-point",
    name: "Sea Point",
    district: "Cape Town Metro",
    province: "Western Cape",
    aliases: [],
    places: ["Fresnaye", "Bantry Bay", "Three Anchor Bay"],
  },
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

describe("searchAreas", () => {
  it("ranks exact, then prefix matches", () => {
    expect(searchAreas(rows, "sandton").map((r) => r.id)).toEqual(["sandton"]);
    expect(searchAreas(rows, "sand").map((r) => r.id)).toEqual(["sandringham", "sandton"]);
  });

  it("finds areas by their former names", () => {
    expect(searchAreas(rows, "Grahams")[0]?.id).toBe("makhanda");
  });

  it("finds an area by a town or suburb inside it", () => {
    expect(searchAreas(rows, "Fresnaye")[0]?.id).toBe("sea-point");
    expect(searchAreas(rows, "bantry")[0]?.id).toBe("sea-point");
    expect(matchedPlace(rows[2]!, "fresnaye")).toBe("Fresnaye");
    expect(matchedPlace(rows[2]!, "sea")).toBeUndefined();
  });

  it("puts area names ahead of suburb names that merely start the same way", () => {
    expect(searchAreas(rows, "sand").map((r) => r.id)).toEqual(["sandringham", "sandton"]);
  });

  it("matches districts and provinces, ignores short queries", () => {
    expect(searchAreas(rows, "nelson mandela").map((r) => r.id)).toEqual(["kwazakele"]);
    expect(searchAreas(rows, "s")).toEqual([]);
  });
});
