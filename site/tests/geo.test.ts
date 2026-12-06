import { describe, expect, it } from "vitest";
import { containingArea, haversineKm, inSouthAfrica, nearest } from "../src/lib/geo";

const capeTown = { lat: -33.9249, lon: 18.4241 };
const joburg = { lat: -26.2041, lon: 28.0473 };

describe("geo", () => {
  it("measures great-circle distance", () => {
    expect(haversineKm(capeTown, joburg)).toBeGreaterThan(1255);
    expect(haversineKm(capeTown, joburg)).toBeLessThan(1275);
    expect(haversineKm(capeTown, capeTown)).toBe(0);
  });

  it("finds the nearest stations and skips ones without coordinates", () => {
    const rows = [
      { id: "far", lat: joburg.lat, lon: joburg.lon },
      { id: "none", lat: null, lon: null },
      { id: "near", lat: -33.93, lon: 18.42 },
    ];
    const got = nearest(capeTown, rows, 2).map((r) => r.item.id);
    expect(got).toEqual(["near", "far"]);
  });

  it("knows roughly where South Africa is", () => {
    expect(inSouthAfrica(capeTown)).toBe(true);
    expect(inSouthAfrica({ lat: 51.5, lon: -0.12 })).toBe(false);
  });
});

describe("containingArea", () => {
  const square = (x: number, y: number, s: number) => [
    [x, y],
    [x + s, y],
    [x + s, y + s],
    [x, y + s],
    [x, y],
  ];
  const features = [
    {
      geometry: { type: "Polygon", coordinates: [square(0, 0, 10), square(4, 4, 2)] },
      properties: { id: "donut" },
    },
    {
      geometry: { type: "MultiPolygon", coordinates: [[square(4, 4, 2)], [square(20, 20, 1)]] },
      properties: { id: "multi" },
    },
  ];
  it("finds the polygon around a point and respects holes", () => {
    expect(containingArea({ lon: 1, lat: 1 }, features)?.properties.id).toBe("donut");
    expect(containingArea({ lon: 5, lat: 5 }, features)?.properties.id).toBe("multi");
    expect(containingArea({ lon: 20.5, lat: 20.5 }, features)?.properties.id).toBe("multi");
    expect(containingArea({ lon: 15, lat: 15 }, features)).toBeUndefined();
  });
});
