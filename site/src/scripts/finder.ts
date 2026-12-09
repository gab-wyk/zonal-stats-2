/** The area finder page. State lives in the URL; DOM is built with textContent only. */
import { FACTORS, PRESETS, rank, type Factor, type FinderRow, type Weights } from "../lib/finder";
import { areaUrl } from "../lib/paths";
import { amenityWord, crimeWord, districtLabel, schoolWord } from "../lib/scale";
import { loadRows } from "./rows";

const LEVELS = ["Doesn't matter", "Nice to have", "Important", "Essential"];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

const LABEL = Object.fromEntries(FACTORS.map((f) => [f.key, f.label.toLowerCase()])) as Record<
  Factor,
  string
>;

export async function initFinder(): Promise<void> {
  const form = document.getElementById("finder") as HTMLFormElement | null;
  const out = document.getElementById("finder-results");
  const status = document.getElementById("finder-status");
  if (!form || !out || !status) return;

  status.textContent = "Loading areas…";
  let rows: FinderRow[];
  try {
    rows = await loadRows();
  } catch (err) {
    console.warn("Finder data failed to load", err);
    status.textContent =
      "The area figures didn't load, so we can't rank areas right now. Check your connection and reload the page.";
    status.classList.add("error");
    return;
  }
  const region = form.querySelector<HTMLSelectElement>("#region")!;
  const sliders = new Map<Factor, HTMLInputElement>();
  for (const f of FACTORS) {
    const input = form.querySelector<HTMLInputElement>(`input[name="${f.key}"]`);
    if (input) sliders.set(f.key, input);
  }
  const presetButtons = [...form.querySelectorAll<HTMLButtonElement>("button[data-preset]")];

  const readUrl = () => {
    const q = new URLSearchParams(location.search);
    const preset = PRESETS.find((p) => p.key === q.get("for"));
    const want = q.get("in");
    if (want && [...region.options].some((o) => o.value === want)) region.value = want;
    // A shared custom link lists only the factors that matter; the rest are 0.
    const custom = !preset && FACTORS.some((f) => q.has(f.key));
    for (const [k, input] of sliders) {
      const v = q.has(k)
        ? Number(q.get(k))
        : (preset?.weights[k] ?? (preset || custom ? 0 : Number(input.value)));
      input.value = String(Math.max(0, Math.min(3, Number.isFinite(v) ? v : 0)));
    }
    markPreset(preset?.key ?? null);
  };

  const markPreset = (key: string | null) =>
    presetButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.preset === key)));

  const weights = (): Weights => {
    const w: Weights = {};
    for (const [k, input] of sliders) w[k] = Number(input.value);
    return w;
  };

  const render = (push: boolean) => {
    for (const [k, input] of sliders) {
      const label = form.querySelector(`[data-level="${k}"]`);
      if (label) label.textContent = LEVELS[Number(input.value)] ?? "";
      input.setAttribute("aria-valuetext", LEVELS[Number(input.value)] ?? "");
    }
    const w = weights();
    const r = region.value;
    const pool = rows.filter((x) =>
      r === ""
        ? false
        : r === "all"
          ? true
          : r.startsWith("metro:")
            ? x.district === r.slice(6)
            : x.province === r.slice(5),
    );
    const presetKey = presetButtons.find((b) => b.getAttribute("aria-pressed") === "true")?.dataset.preset;
    const preset = PRESETS.find((p) => p.key === presetKey);
    const all = rank(pool, w, undefined, preset?.floors);
    const ranked = all.slice(0, 20);
    const any = Object.values(w).some(Boolean);
    const left = pool.length - pool.filter((x) => x.ok !== false).length;
    status.classList.remove("error");
    status.textContent =
      r === ""
        ? "Choose a city or province to see its areas ranked."
        : !any
          ? "Pick at least one thing that matters."
          : `${ranked.length ? `Top ${ranked.length}` : "No"} matches out of ${pool.length} areas${
              left
                ? ` (${left} left out: too few residents, a business or visitor area, or no SAPS figures)`
                : ""
            }${preset ? `. ${all.length} meet the ${preset.label.toLowerCase()} minimums` : ""}.`;
    out.replaceChildren(
      ...(any && r !== "" ? ranked : []).map(({ r: x, m, missing, of }, i) => {
        const li = el("li", "finder-row");
        const a = el("a");
        a.href = areaUrl(x.id);
        a.append(el("span", "finder-rank", String(i + 1)), el("strong", undefined, x.name));
        const where = el(
          "span",
          "small muted",
          ` ${districtLabel(x.district).replace(/ District$/, "")}, ${x.province}`,
        );
        const meter = el("span", "finder-match");
        meter.style.setProperty("--m", `${m}%`);
        meter.textContent = `${m}% match`;
        const chips = el("span", "finder-chips small");
        chips.append(
          el(
            "span",
            undefined,
            `Violent crime: ${x.violent === null ? "no figure" : crimeWord(x.violent).toLowerCase()}`,
          ),
          el(
            "span",
            undefined,
            `Recorded break-ins: ${x.property === null ? "no figure" : crimeWord(x.property).toLowerCase()}`,
          ),
          el(
            "span",
            undefined,
            `Shops and services: ${x.amenities === null ? "none mapped" : amenityWord(x.amenities).toLowerCase()}`,
          ),
          el(
            "span",
            undefined,
            `Schools: ${x.schools === null || x.schools === undefined ? "too few to rate" : schoolWord(x.schools).toLowerCase()}`,
          ),
        );
        li.append(a, where, meter, chips);
        if (missing.length)
          li.append(
            el(
              "span",
              "finder-missing small muted",
              `Matched on ${of - missing.length} of ${of}: no figure for ${missing.map((f) => LABEL[f]).join(", ")}, so it was left out rather than counted against the area.`,
            ),
          );
        return li;
      }),
    );
    if (push) {
      const q = new URLSearchParams();
      if (r !== "") q.set("in", r);
      const preset = presetButtons.find((b) => b.getAttribute("aria-pressed") === "true")?.dataset.preset;
      if (preset) q.set("for", preset);
      else for (const [k, v] of Object.entries(w)) if (v) q.set(k, String(v));
      history.replaceState(null, "", `${location.pathname}${q.size ? `?${q}` : ""}`);
    }
  };

  presetButtons.forEach((b) =>
    b.addEventListener("click", () => {
      const p = PRESETS.find((x) => x.key === b.dataset.preset);
      if (!p) return;
      for (const [k, input] of sliders) input.value = String(p.weights[k] ?? 0);
      markPreset(p.key);
      render(true);
    }),
  );
  for (const input of sliders.values())
    input.addEventListener("input", () => {
      markPreset(null);
      render(true);
    });
  region.addEventListener("change", () => render(true));
  form.addEventListener("submit", (e) => e.preventDefault());

  readUrl();
  render(false);
}
