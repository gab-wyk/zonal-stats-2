/**
 * The shortlist: areas someone is weighing up, kept in this browser only (localStorage): no
 * account, nothing sent anywhere. One list shared by area pages, search, the finder, rankings,
 * the home page and compare, with a tray at the foot of every page once it holds an area.
 * DOM is built with textContent only.
 */
import { areaUrl, url } from "../lib/paths";

export interface SavedArea {
  id: string;
  name: string;
  where: string;
}

/** The storage key predates the name "shortlist"; kept so earlier saves survive. */
const KEY = "za-stats:saved";
const CHANGE = "za-shortlist";
const MAX = 24;

export function getSaved(): SavedArea[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    return Array.isArray(raw)
      ? raw.filter((x): x is SavedArea => typeof x?.id === "string" && typeof x?.name === "string")
      : [];
  } catch {
    return [];
  }
}

function setSaved(list: SavedArea[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    /* storage full or blocked: the shortlist is a convenience only */
  }
  window.dispatchEvent(new CustomEvent(CHANGE));
}

export const isSaved = (id: string): boolean => getSaved().some((x) => x.id === id);

/** Add or remove an area; returns whether it is now on the list. */
export function toggleSaved(area: SavedArea): boolean {
  const list = getSaved();
  const on = list.some((x) => x.id === area.id);
  setSaved(on ? list.filter((x) => x.id !== area.id) : [area, ...list]);
  announce(on ? `${area.name} removed from your shortlist.` : `${area.name} added to your shortlist.`);
  return !on;
}

export function removeSaved(id: string): void {
  const gone = getSaved().find((x) => x.id === id);
  setSaved(getSaved().filter((x) => x.id !== id));
  if (gone) announce(`${gone.name} removed from your shortlist.`);
}

export const onShortlistChange = (fn: () => void): void => window.addEventListener(CHANGE, fn);

/** The compare page for some areas: this one first, then the shortlist, three at most. */
export function compareHref(first?: string): string {
  const ids = [...new Set([...(first ? [first] : []), ...getSaved().map((x) => x.id)])].slice(0, 3);
  return `${url("compare/")}${ids.length ? `?ids=${ids.map(encodeURIComponent).join(",")}` : ""}`;
}

function announce(msg: string): void {
  const s = document.getElementById("shortlist-status");
  if (s) s.textContent = msg;
}

/**
 * Wire every [data-save] button on the page to the area in its data attributes. Safe to call
 * again after adding buttons (the finder and search draw theirs later). Buttons keep one name;
 * aria-pressed says whether the area is on the list.
 */
export function initSaveButtons(root: ParentNode = document): void {
  for (const btn of root.querySelectorAll<HTMLButtonElement>("button[data-save]")) {
    if (btn.dataset.wired) continue;
    btn.dataset.wired = "1";
    const area: SavedArea = {
      id: btn.dataset.save ?? "",
      name: btn.dataset.name ?? "",
      where: btn.dataset.where ?? "",
    };
    if (!area.id) continue;
    const paint = () => btn.setAttribute("aria-pressed", String(isSaved(area.id)));
    btn.hidden = false;
    paint();
    onShortlistChange(paint);
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleSaved(area);
    });
  }
}

/** A small "+" button for a row in a list (finder, rankings, search). */
export function saveButton(area: SavedArea): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "save-mini";
  b.dataset.save = area.id;
  b.dataset.name = area.name;
  b.dataset.where = area.where;
  b.setAttribute("aria-label", `Shortlist ${area.name}`);
  b.title = "Add to or remove from your shortlist";
  return b;
}

/** Share the page with the system share sheet, or copy its link. */
export function initShareButtons(): void {
  for (const btn of document.querySelectorAll<HTMLButtonElement>("button[data-share]")) {
    btn.hidden = false;
    btn.addEventListener("click", async () => {
      const link = location.href.split("#")[0] ?? location.href;
      const data = { title: document.title, text: btn.dataset.text ?? document.title, url: link };
      try {
        if (navigator.share) {
          await navigator.share(data);
          return;
        }
        await navigator.clipboard.writeText(link);
        announce("Link copied.");
      } catch {
        /* cancelled */
      }
    });
  }
}

/** Fill a list with the shortlist; show its section only when there is something on it. */
export function renderSaved(section: HTMLElement | null, list: HTMLElement | null): void {
  if (!section || !list) return;
  const draw = () => {
    const saved = getSaved();
    section.hidden = saved.length === 0;
    list.replaceChildren(
      ...saved.map((s) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.className = "saved-link";
        a.href = areaUrl(s.id);
        const name = document.createElement("strong");
        name.textContent = s.name;
        const where = document.createElement("span");
        where.textContent = s.where;
        a.append(name, where);
        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "linklike small";
        rm.textContent = "Remove";
        rm.setAttribute("aria-label", `Remove ${s.name} from your shortlist`);
        rm.addEventListener("click", () => {
          removeSaved(s.id);
          (list.querySelector<HTMLElement>("button") ?? section.querySelector<HTMLElement>("h2"))?.focus();
        });
        li.append(a, rm);
        return li;
      }),
    );
    const cmp = section.querySelector<HTMLAnchorElement>("[data-compare-shortlist]");
    if (cmp) {
      cmp.href = compareHref();
      cmp.hidden = saved.length < 2;
    }
  };
  draw();
  onShortlistChange(draw);
}

/** The tray at the foot of every page: "Shortlist (3): Sea Point, … Compare". */
export function initTray(): void {
  const tray = document.getElementById("shortlist-tray");
  if (!tray) return;
  const names = tray.querySelector<HTMLElement>("[data-names]");
  const count = tray.querySelector<HTMLElement>("[data-count]");
  const cmp = tray.querySelector<HTMLAnchorElement>("[data-compare]");
  const clear = tray.querySelector<HTMLButtonElement>("[data-clear]");
  const onCompare = location.pathname.endsWith("/compare/");
  const draw = () => {
    const saved = getSaved();
    tray.hidden = saved.length === 0;
    document.body.classList.toggle("has-tray", saved.length > 0);
    if (count) count.textContent = String(saved.length);
    if (names) names.textContent = saved.map((s) => s.name).join(", ");
    if (cmp) {
      cmp.href = compareHref();
      cmp.hidden = saved.length < 2 || onCompare;
    }
  };
  clear?.addEventListener("click", () => {
    setSaved([]);
    announce("Shortlist cleared.");
  });
  draw();
  onShortlistChange(draw);
  // Another tab changed the list.
  window.addEventListener("storage", (e) => e.key === KEY && draw());
}
