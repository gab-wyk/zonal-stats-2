/** Compare page: state lives in the URL (?ids=a,b,c). DOM built with textContent only. */
import { direction, num, pct } from "../lib/format";
import { dataUrl, areaUrl } from "../lib/paths";
import { matchedPlace, searchAreas } from "../lib/search";
import type { Station } from "../lib/types";
import { lineChart } from "./charts";
import { loadIndex, TIER_LABEL } from "./stations";

const MAX = 3;
const SERIES = ["--series-1", "--series-2", "--series-3"];

interface Config {
  years: string[];
  latest: string;
  previous: string | null;
  headline: string[];
  labels: Record<string, string>;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function delta(change: number | null): HTMLSpanElement {
  const span = el("span", `delta ${direction(change)}`, pct(change));
  return span;
}

const stationCache = new Map<string, Promise<Station>>();
function loadStation(id: string): Promise<Station> {
  if (!stationCache.has(id)) {
    stationCache.set(
      id,
      fetch(dataUrl(`stations/${encodeURIComponent(id)}.json`)).then((r) => {
        if (!r.ok) throw new Error(`Unknown area "${id}"`);
        return r.json() as Promise<Station>;
      }),
    );
  }
  return stationCache.get(id) as Promise<Station>;
}

function idsFromUrl(): string[] {
  const raw = new URLSearchParams(window.location.search).get("ids") ?? "";
  return [
    ...new Set(
      raw
        .split(",")
        .map((s) => s.trim())
        .filter((s) => /^[a-z0-9-]+$/.test(s)),
    ),
  ].slice(0, MAX);
}

function writeUrl(ids: string[]): void {
  const u = new URL(window.location.href);
  if (ids.length) u.searchParams.set("ids", ids.join(","));
  else u.searchParams.delete("ids");
  history.replaceState(null, "", u);
}

export async function initCompare(): Promise<void> {
  const cfg = JSON.parse(document.getElementById("compare-config")?.textContent ?? "{}") as Config;
  const input = document.getElementById("add") as HTMLInputElement;
  const suggestions = document.getElementById("add-results") as HTMLDivElement;
  const picked = document.getElementById("picked") as HTMLDivElement;
  const out = document.getElementById("out") as HTMLDivElement;
  const index = await loadIndex();
  const alias = new Map(index.flatMap((r) => r.aliases.map((a) => [a, r.id] as const)));
  const known = new Set(index.map((r) => r.id));
  const asked = idsFromUrl().map((id) => alias.get(id) ?? id);
  // Drop ids we don't have (an old or mistyped link) rather than blanking the whole comparison.
  const unknown = asked.filter((id) => !known.has(id));
  let ids = [...new Set(asked.filter((id) => known.has(id)))].slice(0, MAX);
  let chart: { destroy(): void } | undefined;

  const renderPicked = () => {
    picked.replaceChildren(
      ...ids.map((id, i) => {
        const row = index.find((r) => r.id === id);
        const b = el("button", "chip", `${row?.name ?? id} ✕`);
        b.type = "button";
        b.style.borderColor = `var(${SERIES[i]})`;
        b.setAttribute("aria-label", `Remove ${row?.name ?? id}`);
        b.addEventListener("click", () => {
          ids = ids.filter((x) => x !== id);
          update();
        });
        return b;
      }),
    );
    input.disabled = ids.length >= MAX;
    input.placeholder =
      ids.length >= MAX ? "Remove an area to add another" : "Start typing an area, town or suburb";
  };

  const render = async () => {
    chart?.destroy();
    const note = unknown.length
      ? el(
          "p",
          "small muted",
          `We don't have an area called ${unknown.map((u) => `"${u}"`).join(", ")}, so it was left out.`,
        )
      : null;
    if (!ids.length) {
      out.replaceChildren(...(note ? [note] : []), el("p", "muted", "No areas selected yet."));
      return;
    }
    let stations: Station[];
    try {
      stations = await Promise.all(ids.map(loadStation));
    } catch {
      out.replaceChildren(el("p", undefined, "Couldn't load the figures for these areas. Please try again."));
      return;
    }

    const table = el("table");
    const thead = el("thead");
    const hr = el("tr");
    hr.append(el("th", undefined, ""));
    stations.forEach((s, i) => {
      const th = el("th", "r");
      const a = el("a", undefined, s.name);
      a.href = areaUrl(s.id);
      th.append(a);
      th.style.borderBottom = `3px solid var(${SERIES[i]})`;
      hr.append(th);
    });
    thead.append(hr);
    const tbody = el("tbody");
    const addRow = (label: string, cells: (s: Station) => Node | string) => {
      const tr = el("tr");
      tr.append(el("th", undefined, label));
      for (const s of stations) {
        const td = el("td", "r num");
        const c = cells(s);
        td.append(typeof c === "string" ? document.createTextNode(c) : c);
        tr.append(td);
      }
      tbody.append(tr);
    };
    addRow("Overall crime level", (s) =>
      el("span", `tier tier-${s.tier ?? "none"}`, s.tier ? TIER_LABEL[s.tier] : "Not scored"),
    );
    addRow("Province", (s) => s.province);
    addRow(`Serious crimes ${cfg.latest}`, (s) => num(s.total));
    addRow(`Change vs ${cfg.previous}`, (s) => delta(s.yoy));
    addRow("National rank", (s) => (s.nat_rank ? `#${num(s.nat_rank)}` : "–"));
    for (const key of cfg.headline) {
      addRow(cfg.labels[key] ?? key, (s) => num(s.categories.find((c) => c.key === key)?.count));
    }
    table.append(thead, tbody);

    const card = el("div", "card");
    const h = el("h2", undefined, "Yearly serious crimes");
    h.style.marginTop = "0";
    const legend = el("div", "legend");
    stations.forEach((s, i) => {
      const span = el("span", undefined, s.name);
      span.style.setProperty("--swatch", `var(${SERIES[i]})`);
      legend.append(span);
    });
    const box = el("div", "chart-box");
    const canvas = el("canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute(
      "aria-label",
      `Line chart comparing yearly serious crimes at ${stations.map((s) => s.name).join(", ")}. The table below has the figures.`,
    );
    box.append(canvas);
    card.append(h, legend, box);

    const tableCard = el("div", "card table-wrap");
    tableCard.style.marginTop = "1rem";
    tableCard.tabIndex = 0;
    tableCard.setAttribute("role", "region");
    tableCard.setAttribute("aria-label", "Comparison table");
    tableCard.append(table);
    const wrap = el("div");
    wrap.style.marginTop = "1.5rem";
    wrap.append(card, tableCard);
    out.replaceChildren(...(note ? [note] : []), wrap);
    chart = lineChart(
      canvas,
      cfg.years,
      stations.map((s, i) => ({ label: s.name, data: s.series, colorVar: SERIES[i] as string })),
    );
  };

  const update = () => {
    writeUrl(ids);
    renderPicked();
    void render();
  };

  input.addEventListener("input", () => {
    const hits = searchAreas(
      index.filter((r) => !ids.includes(r.id)),
      input.value,
      6,
    );
    suggestions.replaceChildren(
      ...hits.map((r) => {
        const place = matchedPlace(r, input.value);
        const b = el("button", "chip", `${r.name}${place ? ` (takes in ${place})` : ""} · ${r.province}`);
        b.type = "button";
        b.addEventListener("click", () => {
          if (ids.length >= MAX) return;
          ids = [...ids, r.id];
          input.value = "";
          suggestions.replaceChildren();
          update();
        });
        return b;
      }),
    );
  });

  // Enter adds the first suggestion.
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    suggestions.querySelector<HTMLButtonElement>("button")?.click();
  });

  update();
}
