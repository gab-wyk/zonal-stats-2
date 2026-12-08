// Adds every area id in public/data/index.json (ids and aliases) to published-ids.txt.
// The list only ever grows: tests/permanence.test.ts fails when a listed id stops resolving,
// which means a rename or removal needs an alias (data/canonical/aliases.csv) first.
// Run after a data refresh that adds areas:  node scripts/published-ids.mjs
import { readFileSync, writeFileSync } from "node:fs";

const file = new URL("../published-ids.txt", import.meta.url);
const text = readFileSync(file, "utf-8");
const head = text.split("\n").filter((l) => l.startsWith("#"));
const ids = new Set(text.split("\n").filter((l) => l && !l.startsWith("#")));
const before = ids.size;
const index = JSON.parse(readFileSync(new URL("../public/data/index.json", import.meta.url), "utf-8"));
for (const r of index) for (const id of [r.id, ...(r.aliases ?? [])]) ids.add(id);
writeFileSync(file, `${head.join("\n")}\n${[...ids].sort().join("\n")}\n`);
console.log(`published-ids.txt: ${ids.size} ids (${ids.size - before} new)`);
