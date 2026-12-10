/**
 * Compare page: the area page's ratings side by side, then residents and crime per resident.
 * State lives in the URL (?ids=a,b,c). DOM built with textContent only.
 */
import { num, pct } from "../lib/format";
import type { AreaCard } from "../lib/glance";
import { areaUrl, url } from "../lib/paths";
import { matchedPlace, searchAreas } from "../lib/search";
import { lineChart } from "./charts";
import { loadIndex } from "./stations";

const MAX = 3;
const SERIES = ["--series-1", "--series-2", "--series-3"];

interface Config {
  years: string[];
  latest: string;
  previous: string | null;
  pairs: { label: string; ids: string }[];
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

const cardCache = new Map<string, Promise<AreaCard>>();
function loadCard(id: string): Promise<AreaCard> {
  if (!cardCache.has(id)) {
    const p = fetch(url(`area/${encodeURIComponent(id)}/card.json`)).then((r) => {
      if (!r.ok) throw new Error(`Unknown area "${id}"`);
      return r.json() as Promise<AreaCard>;
    });
    p.catch(() => cardCache.delete(id));
    cardCache.set(id, p);
  }
  return cardCache.get(id) as Promise<AreaCard>;
}

/** "3,4× SA" for a rate against the national rate. */
const times = (rate: number, national: number) => {
  const r = rate / national;
  return r >= 0.87 && r <= 1.15 ? "about the SA rate" : `${num(r, r < 10 ? 1 : 0)}× SA`;
};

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
      const empty = el("div", "compare-empty");
      empty.append(el("p", "muted", "No areas picked yet. Try one of these:"));
      const ul = el("ul", "plain-links");
      for (const p of cfg.pairs) {
        const li = el("li");
        const a = el("a", undefined, p.label);
        a.href = `?ids=${p.ids}`;
        li.append(a);
        ul.append(li);
      }
      empty.append(ul);
      out.replaceChildren(...(note ? [note] : []), empty);
      return;
    }
    let cards: AreaCard[];
    try {
      cards = await Promise.all(ids.map(loadCard));
    } catch {
      out.replaceChildren(el("p", undefined, "Couldn't load the figures for these areas. Please try again."));
      return;
    }

    const table = el("table", "compare-table");
    const thead = el("thead");
    const hr = el("tr");
    hr.append(el("th", undefined, ""));
    cards.forEach((c, i) => {
      const th = el("th");
      th.scope = "col";
      const a = el("a", undefined, c.name);
      a.href = areaUrl(c.id);
      th.append(a, el("div", "small muted", c.where));
      th.style.borderBottom = `3px solid var(${SERIES[i]})`;
      hr.append(th);
    });
    thead.append(hr);
    const tbody = el("tbody");
    const section = (label: string) => {
      const tr = el("tr", "compare-section");
      const th = el("th", undefined, label);
      th.colSpan = cards.length + 1;
      th.scope = "colgroup";
      tr.append(th);
      tbody.append(tr);
    };
    const addRow = (label: string, cell: (c: AreaCard) => Node | string, cls = "") => {
      const tr = el("tr");
      const th = el("th", undefined, label);
      th.scope = "row";
      tr.append(th);
      for (const c of cards) {
        const td = el("td", cls);
        const v = cell(c);
        td.append(typeof v === "string" ? document.createTextNode(v) : v);
        tr.append(td);
      }
      tbody.append(tr);
    };
    const rating = (word: string, tone: string, note?: string) => {
      const span = el("span");
      span.append(el("b", `tone-${tone}`, word));
      if (note) span.append(el("div", "small muted", note));
      return span;
    };

    addRow("In short", (c) => el("span", "small", c.verdict));
    addRow("Residents (Census 2022)", (c) => num(c.population), "num");
    section("Ratings, the same as on each area page");
    for (const [i, t0] of (cards[0]?.tiles ?? []).entries()) {
      addRow(t0.label, (c) => {
        const t = c.tiles[i]!;
        return rating(t.word, t.tone, t.note);
      });
    }
    addRow("Crime trend", (c) =>
      c.trend ? rating(c.trend.word, c.trend.tone, c.trend.detail) : el("span", "muted", "Not rated"),
    );
    if (cards.some((c) => c.caveat))
      addRow("Visitors", (c) =>
        c.caveat ? el("span", "small", "Many visitors or commuters: per-resident crime reads high") : "–",
      );
    section(`Crime per 100 000 residents, ${cfg.latest} (smoothed where numbers are small)`);
    for (const [i, r0] of (cards[0]?.rates ?? []).entries()) {
      addRow(
        r0.label,
        (c) => {
          const r = c.rates[i]!;
          if (r.rate === null || !r.national)
            return el("span", "muted", c.status === "ok" ? "–" : "Not rated");
          const span = el("span");
          span.append(
            el("b", undefined, num(r.rate, r.rate < 10 ? 1 : 0)),
            el(
              "div",
              "small muted",
              `${times(r.rate, r.national)}; ${num(r.count)} ${r.count === 1 ? "case" : "cases"}`,
            ),
          );
          return span;
        },
        "num",
      );
    }
    addRow(`Serious crimes, ${cfg.latest}`, (c) => num(c.total), "num");
    addRow(
      `Change, financial year ${cfg.latest} on ${cfg.previous ?? "the year before"}`,
      (c) => pct(c.yoy),
      "num",
    );
    table.append(thead, tbody);

    const box = el("div", "chart-box");
    const canvas = el("canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute(
      "aria-label",
      `Line chart of yearly serious crime per 100,000 residents at ${cards.map((c) => c.name).join(", ")}.`,
    );
    box.append(canvas);
    const card = el("div", "card");
    const h = el("h2", undefined, "Serious crime per 100 000 residents, each year");
    h.style.marginTop = "0";
    const legend = el("div", "legend");
    cards.forEach((c, i) => {
      const span = el("span", undefined, c.name);
      span.style.setProperty("--swatch", `var(${SERIES[i]})`);
      legend.append(span);
    });
    card.append(
      h,
      legend,
      box,
      el(
        "p",
        "small muted",
        "Every year is divided by the Census 2022 population, so this shows the shape over time, not exact past rates.",
      ),
    );

    const tableCard = el("div", "card table-wrap");
    tableCard.tabIndex = 0;
    tableCard.setAttribute("role", "region");
    tableCard.setAttribute("aria-label", "Comparison table");
    tableCard.append(table);
    const wrap = el("div");
    wrap.style.marginTop = "1.5rem";
    card.style.marginTop = "1rem";
    wrap.append(tableCard, card);
    out.replaceChildren(...(note ? [note] : []), wrap);
    chart = lineChart(
      canvas,
      cfg.years,
      cards.map((c, i) => ({
        label: c.name,
        data: c.series.map((v) =>
          v === null || !c.population || c.status !== "ok" ? null : Math.round((v / c.population) * 1e5),
        ),
        colorVar: SERIES[i] as string,
      })),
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
