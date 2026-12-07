/**
 * Saved areas, kept in this browser only (localStorage): no account, nothing sent anywhere.
 * DOM is built with textContent only.
 */
import { areaUrl } from "../lib/paths";

export interface SavedArea {
  id: string;
  name: string;
  where: string;
}

const KEY = "za-stats:saved";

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
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 24)));
  } catch {
    /* storage full or blocked: saving is a convenience only */
  }
}

/** Wire every [data-save] button on the page to the area described by its data attributes. */
export function initSaveButtons(): void {
  for (const btn of document.querySelectorAll<HTMLButtonElement>("button[data-save]")) {
    const area: SavedArea = {
      id: btn.dataset.save ?? "",
      name: btn.dataset.name ?? "",
      where: btn.dataset.where ?? "",
    };
    if (!area.id) continue;
    const label = btn.querySelector(".label") ?? btn;
    const paint = () => {
      const on = getSaved().some((x) => x.id === area.id);
      btn.setAttribute("aria-pressed", String(on));
      label.textContent = on ? "Saved" : "Save area";
    };
    btn.hidden = false;
    paint();
    btn.addEventListener("click", () => {
      const list = getSaved();
      const on = list.some((x) => x.id === area.id);
      setSaved(on ? list.filter((x) => x.id !== area.id) : [area, ...list]);
      paint();
    });
  }
}

/** Share the page with the system share sheet, or copy its link. */
export function initShareButtons(): void {
  for (const btn of document.querySelectorAll<HTMLButtonElement>("button[data-share]")) {
    btn.hidden = false;
    const label = btn.querySelector(".label") ?? btn;
    btn.addEventListener("click", async () => {
      const data = { title: document.title, url: location.href.split("#")[0] ?? location.href };
      try {
        if (navigator.share) {
          await navigator.share(data);
          return;
        }
        await navigator.clipboard.writeText(data.url);
        label.textContent = "Link copied";
        setTimeout(() => (label.textContent = "Share"), 2000);
      } catch {
        /* cancelled */
      }
    });
  }
}

/** Fill a list with the areas saved in this browser; show its section only when there are some. */
export function renderSaved(section: HTMLElement | null, list: HTMLElement | null): void {
  if (!section || !list) return;
  const saved = getSaved();
  if (!saved.length) return;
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
      li.append(a);
      return li;
    }),
  );
  section.hidden = false;
}
