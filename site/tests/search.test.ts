import { describe, expect, it } from "vitest";
import { matchedPlace, searchAreas, umbrellaFor } from "../src/lib/search";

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

describe("search aliases and size", () => {
  const metro = [
    {
      id: "moroka",
      name: "Moroka",
      district: "Johannesburg District",
      province: "Gauteng",
      aliases: [],
      population: 247000,
    },
    {
      id: "orlando",
      name: "Orlando",
      district: "Johannesburg District",
      province: "Gauteng",
      aliases: [],
      population: 120000,
    },
    {
      id: "meadowlands",
      name: "Meadowlands",
      district: "Johannesburg District",
      province: "Gauteng",
      aliases: [],
      places: ["Soweto"],
      population: 90000,
    },
    {
      id: "sandton",
      name: "Sandton",
      district: "Johannesburg District",
      province: "Gauteng",
      aliases: [],
      population: 200000,
    },
    {
      id: "kwazakele",
      name: "Kwazakele",
      district: "Nelson Mandela District",
      province: "Eastern Cape",
      aliases: [],
      places: ["Soweto on Sea"],
      population: 80000,
    },
    {
      id: "humewood",
      name: "Humewood",
      district: "Nelson Mandela District",
      province: "Eastern Cape",
      aliases: [],
      population: 30000,
    },
    {
      id: "pearston",
      name: "Pearston",
      district: "Sarah Baartman District",
      province: "Eastern Cape",
      aliases: [],
      population: 3000,
    },
  ];
  it("finds every Soweto precinct, the one named Soweto first, then by size", () => {
    expect(searchAreas(metro, "Soweto").map((r) => r.id)).toEqual([
      "meadowlands",
      "moroka",
      "orlando",
      "kwazakele",
    ]);
    expect(umbrellaFor("soweto")?.label).toBe("Soweto");
  });
  it("knows Joburg, Jozi and PE", () => {
    expect(searchAreas(metro, "joburg").map((r) => r.id)).toEqual([
      "moroka",
      "sandton",
      "orlando",
      "meadowlands",
    ]);
    expect(searchAreas(metro, "Jozi")[0]?.id).toBe("moroka");
    expect(
      searchAreas(metro, "PE")
        .map((r) => r.id)
        .slice(0, 2),
    ).toEqual(["kwazakele", "humewood"]);
    expect(searchAreas(metro, "Port Elizabeth")[0]?.id).toBe("kwazakele");
  });
});

describe("suburb names shared by several areas", () => {
  it("prefers the metro area when the match is equally good", () => {
    const rows = [
      {
        id: "kwadukuza",
        name: "KwaDukuza",
        district: "Ilembe District",
        province: "KwaZulu-Natal",
        aliases: [],
        places: ["Melville"],
      },
      {
        id: "brixton",
        name: "Brixton",
        district: "Johannesburg District",
        province: "Gauteng",
        aliases: [],
        places: ["Melville"],
      },
    ];
    expect(searchAreas(rows, "Melville")[0]!.id).toBe("brixton");
  });
});
