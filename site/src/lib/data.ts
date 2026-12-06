/** Build-time access to the generated data. Never imported by client scripts. */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { IndexRow, Meta, NationalAnalysis, Station } from "./types";

const DATA_DIR = join(process.cwd(), "public", "data");

function read<T>(file: string): T {
  return JSON.parse(readFileSync(join(DATA_DIR, file), "utf-8")) as T;
}

let meta: Meta | undefined;
let index: IndexRow[] | undefined;

export function getMeta(): Meta {
  return (meta ??= read<Meta>("meta.json"));
}

export function getIndex(): IndexRow[] {
  return (index ??= read<IndexRow[]>("index.json"));
}

let analysis: NationalAnalysis | undefined;
export function getAnalysis(): NationalAnalysis {
  return (analysis ??= read<NationalAnalysis>("analysis.json"));
}

export function getStation(id: string): Station {
  return read<Station>(join("stations", `${id}.json`));
}

export function categoryLabel(key: string): string {
  return getMeta().categories.find((c) => c.key === key)?.label ?? key;
}

export function tierOf(key: string | null) {
  return getMeta().model.tiers.find((t) => t.key === key) ?? null;
}

/** JSON safe to inline inside <script type="application/json">. */
export function inlineJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}
