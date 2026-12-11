/**
 * Which finder presets may be shown (build-time). A preset is shown only when every area it would list, in
 * every city and province, satisfies its own blurb (lib/finder.ts Preset.holds). The CI test
 * (tests/presets.test.ts) asserts that every preset in PRESETS is shown and lists enough areas, so a preset
 * whose blurb stops being true turns the build red (naming the areas) instead of quietly disappearing.
 */
import { METROS, PRESETS, rank, type FinderRow, type Preset } from "./finder";
import { finderRows } from "./scores";

/** The regions the finder and rankings offer: each metro and each province, by name. */
function regions(rows: FinderRow[]): [string, FinderRow[]][] {
  const metros = METROS.map((m): [string, FinderRow[]] => [
    m.name,
    rows.filter((r) => r.district === m.district),
  ]);
  const provinces = [...new Set(rows.map((r) => r.province))].map((p): [string, FinderRow[]] => [
    p,
    rows.filter((r) => r.province === p),
  ]);
  return [...metros, ...provinces];
}

export interface PresetCheck {
  preset: Preset;
  /** Areas the preset lists, in any region, whose blurb does not hold. */
  failures: string[];
  /** How many areas the preset lists in each region it is offered in, by region name. */
  listed: Map<string, number>;
}

/** Each preset against a set of finder rows: what it lists, region by region, and where its blurb fails. */
export function checkPresets(presets: Preset[], rows: FinderRow[]): PresetCheck[] {
  return presets.map((preset) => {
    const failures = new Set<string>();
    const listed = new Map<string, number>();
    for (const [name, pool] of regions(rows)) {
      const out = rank(pool, preset.weights, undefined, preset.floors);
      listed.set(name, out.length);
      for (const x of out) if (!preset.holds(x.r)) failures.add(x.r.id);
    }
    return { preset, failures: [...failures], listed };
  });
}

let cache: PresetCheck[] | undefined;

/** Every preset with the areas (in any region) that it would list but whose blurb does not hold. */
export function presetChecks(): PresetCheck[] {
  return (cache ??= checkPresets(PRESETS, finderRows()));
}

/** The presets the site offers: those whose blurb holds for every area they list. */
export function shownPresets(): Preset[] {
  return presetChecks()
    .filter((c) => c.failures.length === 0)
    .map((c) => c.preset);
}
