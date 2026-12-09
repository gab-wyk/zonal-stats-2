/** Load the compact station index once per page. */
import type { IndexRow } from "../lib/types";
import { dataUrl } from "../lib/paths";
import { displayName } from "../lib/scale";

let cached: Promise<IndexRow[]> | undefined;

export function loadIndex(): Promise<IndexRow[]> {
  cached ??= fetch(dataUrl("index.json")).then((r) => {
    if (!r.ok) throw new Error(`Could not load stations (HTTP ${r.status})`);
    return (r.json() as Promise<IndexRow[]>).then((rows) =>
      rows.map((x) => ({ ...x, name: displayName(x.id, x.name) })),
    );
  });
  return cached;
}
