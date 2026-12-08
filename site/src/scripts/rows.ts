/** The compact per-area readings (finder-data.json), loaded once per page, for search, finder and compare. */
import type { FinderRow } from "../lib/finder";
import { url } from "../lib/paths";
import { displayName } from "../lib/scale";

let cached: Promise<FinderRow[]> | undefined;

export function loadRows(): Promise<FinderRow[]> {
  const p =
    cached ??
    fetch(url("finder-data.json")).then(async (r) => {
      if (!r.ok) throw new Error(`Could not load area readings (HTTP ${r.status})`);
      const rows = (await r.json()) as FinderRow[];
      return rows.map((x) => ({ ...x, name: displayName(x.id, x.name) }));
    });
  cached = p;
  // A failed load can be retried on the next call.
  p.catch(() => (cached = undefined));
  return p;
}
