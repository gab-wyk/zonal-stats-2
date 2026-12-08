/** The area finder page. State lives in the URL; DOM is built with textContent only. */
import { FACTORS, PRESETS, rank, type Factor, type FinderRow, type Weights } from "../lib/finder";
import { areaUrl, url } from "../lib/paths";

const LEVELS = ["Doesn't matter", "Nice to have", "Important", "Essential"];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

const word = (p: number | null, crime: boolean) => {
  if (p === null) return crime ? "no figure" : "none mapped";
  if (crime) return p < 20 ? "Very low" : p < 40 ? "Low" : p < 60 ? "Average" : p < 80 ? "High" : "Very high";
  return p < 20 ? "Very few" : p < 40 ? "Few" : p < 60 ? "Fair" : p < 80 ? "Good" : "Excellent";
};

export async function initFinder(): Promise<void> {
  const form = document.getElementById("finder") as HTMLFormElement | null;
  const out = document.getElementById("finder-results");
  const status = document.getElementById("finder-status");
  if (!form || !out || !status) return;

  const rows = (await fetch(url("finder-data.json")).then((r) => r.json())) as FinderRow[];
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
      r === "all" ? true : r.startsWith("metro:") ? x.district === r.slice(6) : x.province === r.slice(5),
    );
    const ranked = rank(pool, w).slice(0, 20);
    const any = Object.values(w).some(Boolean);
    status.textContent = !any
      ? "Pick at least one thing that matters."
      : `${ranked.length ? "Top " + ranked.length : "No"} matches out of ${pool.length} areas.`;
    out.replaceChildren(
      ...(any ? ranked : []).map(({ r: x, m }, i) => {
        const li = el("li", "finder-row");
        const a = el("a");
        a.href = areaUrl(x.id);
        a.append(el("span", "finder-rank", String(i + 1)), el("strong", undefined, x.name));
        const where = el("span", "small muted", ` ${x.district.replace(/ District$/, "")}, ${x.province}`);
        const meter = el("span", "finder-match");
        meter.style.setProperty("--m", `${m}%`);
        meter.textContent = `${m}% match`;
        const chips = el("span", "finder-chips small");
        chips.append(
          el("span", undefined, `Violent crime: ${word(x.violent, true)}`),
          el("span", undefined, `Burglary: ${word(x.property, true)}`),
          el("span", undefined, `Amenities: ${word(x.amenities, false)}`),
        );
        li.append(a, where, meter, chips);
        return li;
      }),
    );
    if (push) {
      const q = new URLSearchParams();
      if (r !== "all") q.set("in", r);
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
