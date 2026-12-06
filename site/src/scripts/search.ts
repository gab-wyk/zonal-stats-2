/** Home page search. All DOM is built with textContent: no HTML strings, nothing to inject. */
import { containingArea, nearest } from "../lib/geo";
import { num } from "../lib/format";
import { searchStations } from "../lib/search";
import { stationUrl } from "../lib/paths";
import type { IndexRow } from "../lib/types";
import { geocode } from "./geocode";
import { loadAreas } from "./areamap";
import { loadIndex, TIER_LABEL } from "./stations";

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

function resultItem(row: IndexRow, extra?: string): HTMLLIElement {
  const li = el("li");
  const a = el("a", "result");
  a.href = stationUrl(row.id);
  const left = el("div");
  left.append(
    el("div", undefined, `${row.name} police station`),
    el("div", "where", extra ?? `${row.district}, ${row.province}`),
  );
  const tier = el("span", `tier tier-${row.tier ?? "none"}`, row.tier ? TIER_LABEL[row.tier] : "Not scored");
  a.append(left, tier);
  li.append(a);
  return li;
}

export function initSearch(): void {
  const form = document.getElementById("search-form") as HTMLFormElement | null;
  const input = document.getElementById("q") as HTMLInputElement | null;
  const list = document.getElementById("results") as HTMLUListElement | null;
  const status = document.getElementById("status");
  const locate = document.getElementById("locate") as HTMLButtonElement | null;
  if (!form || !input || !list || !status) return;

  const say = (msg: string) => (status.textContent = msg);
  const show = (items: HTMLLIElement[]) => list.replaceChildren(...items);

  const showNearest = async (lat: number, lon: number, label: string) => {
    const rows = await loadIndex();
    const areas = await loadAreas().catch(() => undefined);
    const inside = areas ? containingArea({ lat, lon }, areas.features) : undefined;
    const home = inside ? rows.find((r) => r.id === inside.properties.id) : undefined;
    const hits = nearest({ lat, lon }, rows, home ? 4 : 3)
      .filter((h) => h.item.id !== home?.id)
      .slice(0, 3);
    const items = hits.map((h) => resultItem(h.item, `${num(h.km, 1)} km away · ${h.item.district}`));
    if (home) {
      say(
        `${label.charAt(0).toUpperCase()}${label.slice(1)} is in the ${home.name} police precinct. Nearby precincts follow.`,
      );
      show([resultItem(home, `Precinct this address falls in · ${home.district}`), ...items]);
    } else {
      say(`Nearest police stations to ${label}:`);
      show(items);
    }
  };

  // Station names: instant, local.
  input.addEventListener("input", async () => {
    const q = input.value;
    if (q.trim().length < 2) {
      show([]);
      say("");
      return;
    }
    const rows = await loadIndex();
    const hits = searchStations(rows, q, 6);
    show(hits.map((r) => resultItem(r)));
    say(hits.length ? "" : "No station by that name. Press Search to look up the address.");
  });

  // Addresses: only on submit (Nominatim policy).
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const q = input.value.trim();
    if (q.length < 2) return;
    const rows = await loadIndex();
    const exact = searchStations(rows, q, 1)[0];
    if (exact && exact.name.toLowerCase() === q.toLowerCase()) {
      window.location.assign(stationUrl(exact.id));
      return;
    }
    say("Looking up the address…");
    try {
      const hit = await geocode(q);
      if (!hit) {
        say("We couldn't find that address in South Africa. Try adding the suburb or town.");
        return;
      }
      await showNearest(hit.lat, hit.lon, hit.label);
    } catch (err) {
      say(`${(err as Error).message}. You can still search by station name.`);
    }
  });

  locate?.addEventListener("click", () => {
    if (!("geolocation" in navigator)) {
      say("Your browser can't share its location.");
      return;
    }
    locate.disabled = true;
    say("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        locate.disabled = false;
        await showNearest(pos.coords.latitude, pos.coords.longitude, "your location");
      },
      (err) => {
        locate.disabled = false;
        say(
          err.code === err.PERMISSION_DENIED
            ? "Location permission was denied."
            : "Couldn't get your location.",
        );
      },
      { timeout: 10_000, maximumAge: 300_000 },
    );
  });

  const initial = new URLSearchParams(window.location.search).get("q");
  if (initial) {
    input.value = initial;
    input.dispatchEvent(new Event("input"));
  }
}
