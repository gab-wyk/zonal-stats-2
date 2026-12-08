import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { aliasTargets, resolveId, type AliasRow } from "../src/lib/redirects";

const index = JSON.parse(
  readFileSync(new URL("../public/data/index.json", import.meta.url), "utf-8"),
) as AliasRow[];
const published = readFileSync(new URL("../published-ids.txt", import.meta.url), "utf-8")
  .split("\n")
  .filter((l) => l && !l.startsWith("#"));

describe("permanent area URLs", () => {
  it("every area id ever published still resolves, directly or through an alias", () => {
    const lost = published.filter((id) => resolveId(id, index) === null);
    // A rename or removal needs an alias in data/canonical/aliases.csv; see scripts/published-ids.mjs.
    expect(lost).toEqual([]);
  });

  it("every current id is in the published list", () => {
    const listed = new Set(published);
    expect(index.map((r) => r.id).filter((id) => !listed.has(id))).toEqual([]);
  });

  it("maps aliases to the current id and never shadows a live id", () => {
    const rows: AliasRow[] = [
      { id: "makhanda", aliases: ["grahamstown", "makhanda"] },
      { id: "bhityi", aliases: ["bityi", "makhanda"] },
    ];
    const t = aliasTargets(rows);
    expect(t.get("grahamstown")).toBe("makhanda");
    expect(t.get("bityi")).toBe("bhityi");
    expect(t.has("makhanda")).toBe(false);
    expect(resolveId("grahamstown", rows)).toBe("makhanda");
    expect(resolveId("nowhere", rows)).toBeNull();
  });
});
