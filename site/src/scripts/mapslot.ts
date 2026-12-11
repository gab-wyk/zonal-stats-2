/**
 * A map slot shows a static picture of the map (drawn at build time, see lib/thumb.ts)
 * until a live MapLibre map is wanted: when someone presses "Show the interactive map",
 * or, for the main map on a wide screen, when it scrolls into view. Each live map is a
 * WebGL context, and phones cap and evict those, so only one map is live at a
 * time (the main map included): opening another puts the previous one back to its picture.
 */

export interface LiveMap {
  remove(): void;
}

export interface SlotOptions {
  /** Load by itself when scrolled into view, if this media query matches. */
  autoWhen?: string;
  /** Only one exclusive map is live at a time. */
  exclusive?: boolean;
  /** Shown in place of the map when it fails to load. */
  fallback: string;
  /** Tidy up whatever the map drew outside its container (its key, say). */
  onStop?: () => void;
}

let liveExclusive: (() => void) | undefined;
/** Order of requests: a map that finishes loading after a later request was made steps aside. */
let latest = 0;

export function mapSlot(
  container: HTMLElement | null,
  run: () => Promise<LiveMap | void>,
  o: SlotOptions,
): void {
  if (!container) return;
  const picture = [...container.childNodes].map((n) => n.cloneNode(true));
  const frame = container.closest<HTMLElement>(".zmap, .tmap");
  let started = false;

  const start = async () => {
    if (started) return;
    started = true;
    const mine = ++latest;
    const button = container.querySelector<HTMLButtonElement>("[data-load-map]");
    const hadFocus = button !== null && document.activeElement === button;
    // Never disable the focused button (focus would fall to the top of the page): mark it
    // busy instead, and move focus into the map frame.
    if (button) {
      button.setAttribute("aria-disabled", "true");
      button.textContent = "Loading the map…";
    }
    container.setAttribute("aria-busy", "true");
    if (hadFocus) {
      if (!container.hasAttribute("tabindex")) container.tabIndex = -1;
      container.focus({ preventScroll: true });
    }
    // Synchronously with the press, so any change in layout counts as expected (no CLS).
    frame?.classList.add("is-live");
    try {
      const live = await run();
      if (o.exclusive && live) {
        if (mine !== latest) {
          // Someone asked for another map while this one loaded: theirs wins.
          live.remove();
          restore();
          return;
        }
        liveExclusive?.();
        liveExclusive = () => {
          live.remove();
          restore();
        };
      }
      if (hadFocus) container.querySelector<HTMLElement>("canvas, [tabindex]")?.focus();
    } catch {
      frame?.classList.remove("is-live");
      container.replaceChildren();
      container.textContent = o.fallback;
      if (hadFocus) container.focus({ preventScroll: true });
    } finally {
      container.removeAttribute("aria-busy");
    }
  };

  const wire = () => {
    const button = container.querySelector<HTMLButtonElement>("[data-load-map]");
    if (!button) return;
    button.hidden = false;
    button.removeAttribute("aria-disabled");
    button.addEventListener("click", () => void start(), { once: true });
  };

  const restore = () => {
    started = false;
    const focusWasInside = container.contains(document.activeElement);
    frame?.classList.remove("is-live");
    container.replaceChildren(...picture.map((n) => n.cloneNode(true)));
    o.onStop?.();
    wire();
    if (focusWasInside)
      container.querySelector<HTMLElement>("[data-load-map]")?.focus({ preventScroll: true });
  };

  wire();
  // No button means there is nothing to map (no outline and no location).
  const mappable = container.querySelector("[data-load-map]") !== null;
  if (mappable && o.autoWhen && window.matchMedia(o.autoWhen).matches) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          void start();
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(container);
  }
}
