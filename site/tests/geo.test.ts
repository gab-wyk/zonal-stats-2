import { describe, expect, it } from "vitest";
import { haversineKm, inSouthAfrica, nearest } from "../src/lib/geo";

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
