/**
 * Which finder presets may be shown (build-time). A preset is shown only when every area it would list, in
 * every city and province, satisfies its own blurb (lib/finder.ts Preset.holds). The CI test
 * (tests/presets.test.ts) asserts the same, so a preset whose blurb stops being true is hidden, and the
 * build's tests go red, rather than published.
 */
import { METROS, PRESETS, rank, type FinderRow, type Preset } from "./finder";
import { finderRows } from "./scores";

/** The regions the finder and rankings offer: each metro and each province. */
function regions(rows: FinderRow[]): FinderRow[][] {
  const metros = METROS.map((m) => rows.filter((r) => r.district === m.district));
  const provinces = [...new Set(rows.map((r) => r.province))].map((p) =>
    rows.filter((r) => r.province === p),
  );
  return [...metros, ...provinces];
}

let cache: { preset: Preset; failures: string[] }[] | undefined;

/** Every preset with the areas (in any region) that it would list but whose blurb does not hold. */
export function presetChecks(): { preset: Preset; failures: string[] }[] {
  if (cache) return cache;
  const rows = finderRows();
  cache = PRESETS.map((preset) => {
    const failures = new Set<string>();
    for (const pool of regions(rows)) {
      for (const x of rank(pool, preset.weights, undefined, preset.floors))
        if (!preset.holds(x.r)) failures.add(x.r.id);
    }
    return { preset, failures: [...failures] };
  });
  return cache;
}

/** The presets the site offers: those whose blurb holds for every area they list. */
export function shownPresets(): Preset[] {
  return presetChecks()
    .filter((c) => c.failures.length === 0)
    .map((c) => c.preset);
}
