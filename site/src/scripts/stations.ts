/** Load the compact station index once per page. */
import type { IndexRow } from "../lib/types";
import { dataUrl } from "../lib/paths";

let cached: Promise<IndexRow[]> | undefined;

export function loadIndex(): Promise<IndexRow[]> {
  cached ??= fetch(dataUrl("index.json")).then((r) => {
    if (!r.ok) throw new Error(`Could not load stations (HTTP ${r.status})`);
    return r.json() as Promise<IndexRow[]>;
  });
  return cached;
}

export const TIER_LABEL: Record<string, string> = {
  low: "Low",
  moderate: "Moderate",
  elevated: "Elevated",
  high: "High",
  critical: "Critical",
};
