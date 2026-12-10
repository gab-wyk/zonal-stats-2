/**
 * The contract between the pipeline's JSON and the site. src/lib/types.ts mirrors what
 * pipeline/zastats/build.py writes, but nothing checks it at run time, so a renamed or dropped field
 * would blank figures on every page with all other tests green. This test records every field path in
 * the generated station files and fails when one appears or disappears: update types.ts and the pages
 * that read the field, then refresh tests/data-shape.json with `UPDATE_SHAPE=1 npx vitest run contract`.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DATA = join(process.cwd(), "public", "data");
const HAVE = existsSync(join(DATA, "index.json"));
const SHAPE = join(process.cwd(), "tests", "data-shape.json");

function paths(v: unknown, at: string, out: Set<string>): void {
  if (Array.isArray(v)) {
    for (const x of v) paths(x, `${at}[]`, out);
  } else if (v !== null && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) {
      // Keys that are ids or category names, not field names.
      const key =
        /^[a-z0-9-]+$/.test(k) && at.match(/(standing|by_category|median_rate|thresholds)$/) ? "*" : k;
      const p = at ? `${at}.${key}` : key;
      out.add(p);
      paths(x, p, out);
    }
  }
}

describe.skipIf(!HAVE)("pipeline JSON shape", () => {
  it("has exactly the fields the site was written against", () => {
    const found = new Set<string>();
    const dir = join(DATA, "stations");
    for (const f of readdirSync(dir)) {
      if (f.endsWith(".json")) paths(JSON.parse(readFileSync(join(dir, f), "utf8")), "station", found);
    }
    paths(JSON.parse(readFileSync(join(DATA, "meta.json"), "utf8")), "meta", found);
    const now = [...found].sort();
    if (process.env.UPDATE_SHAPE || !existsSync(SHAPE))
      writeFileSync(SHAPE, JSON.stringify(now, null, 1) + "\n");
    const want = JSON.parse(readFileSync(SHAPE, "utf8")) as string[];
    const missing = want.filter((p) => !found.has(p));
    const added = now.filter((p) => !want.includes(p));
    expect({ missing, added }).toEqual({ missing: [], added: [] });
  });
});
