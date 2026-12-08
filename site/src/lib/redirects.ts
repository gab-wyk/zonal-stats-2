/**
 * Permanent area URLs. Area ids are slugs of SAPS station names, so a renamed station
 * gets a new id; its old id is kept as an alias (data/canonical/aliases.csv, carried into
 * index.json). Every alias gets a forwarding page at each URL the area ever had, so old
 * links, search results and embedded iframes keep working. Unit-tested.
 */

export interface AliasRow {
  id: string;
  aliases?: string[];
}

/** Old id -> current id, for every alias that is not itself a current id. */
export function aliasTargets(index: readonly AliasRow[]): Map<string, string> {
  const live = new Set(index.map((r) => r.id));
  const out = new Map<string, string>();
  for (const r of index)
    for (const a of r.aliases ?? []) if (a && a !== r.id && !live.has(a) && !out.has(a)) out.set(a, r.id);
  return out;
}

/** The pages each area has, relative to area/<id>/. */
export const AREA_SUBPAGES = ["", "embed/", "report/"] as const;

/** Where a once-published id lives now, or null if it no longer resolves. */
export function resolveId(id: string, index: readonly AliasRow[]): string | null {
  if (index.some((r) => r.id === id)) return id;
  return aliasTargets(index).get(id) ?? null;
}
