/** National station map. MapLibre (~800 kB) is only downloaded when the map scrolls into view. */
import type { MapLayerMouseEvent } from "maplibre-gl";
import { stationUrl } from "../lib/paths";
import { cssVar } from "./theme";
import { loadIndex, TIER_LABEL } from "./stations";

const STYLE = "https://tiles.openfreemap.org/styles/positron";
const SA_BOUNDS: [[number, number], [number, number]] = [
  [16.3, -35],
  [33, -22],
];

async function render(container: HTMLElement): Promise<void> {
  const [maplibregl, worker, rows] = await Promise.all([
    import("maplibre-gl"),
    // Bundle MapLibre's worker as one file so it loads from our own origin.
    import("maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"),
    loadIndex(),
  ]);
  maplibregl.setWorkerUrl(worker.default);
  await import("maplibre-gl/dist/maplibre-gl.css");
  container.replaceChildren();
  const map = new maplibregl.Map({
    container,
    style: STYLE,
    bounds: SA_BOUNDS,
    attributionControl: { compact: true },
    cooperativeGestures: true,
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

  const features = rows
    .filter((r) => r.lat !== null && r.lon !== null)
    .map((r) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [r.lon as number, r.lat as number] },
      properties: { id: r.id, name: r.name, tier: r.tier ?? "none", score: r.score ?? -1 },
    }));

  map.on("load", () => {
    map.addSource("stations", { type: "geojson", data: { type: "FeatureCollection", features } });
    const color = (k: string) => cssVar(`--tier-${k}`) || "#999";
    map.addLayer({
      id: "stations",
      type: "circle",
      source: "stations",
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 3, 9, 7],
        "circle-color": [
          "match",
          ["get", "tier"],
          "low",
          color("low"),
          "moderate",
          color("moderate"),
          "elevated",
          color("elevated"),
          "high",
          color("high"),
          "critical",
          color("critical"),
          "#999999",
        ],
        "circle-stroke-color": cssVar("--surface"),
        "circle-stroke-width": 1,
      },
    });
    const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 8 });
    map.on("mousemove", "stations", (e: MapLayerMouseEvent) => {
      const f = e.features?.[0];
      if (!f) return;
      map.getCanvas().style.cursor = "pointer";
      const p = f.properties as { name: string; tier: string; score: number };
      const box = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = p.name;
      box.append(
        strong,
        document.createElement("br"),
        `${TIER_LABEL[p.tier] ?? "Not scored"}${p.score >= 0 ? ` · ${p.score}/100` : ""}`,
      );
      popup.setLngLat(e.lngLat).setDOMContent(box).addTo(map);
    });
    map.on("mouseleave", "stations", () => {
      map.getCanvas().style.cursor = "";
      popup.remove();
    });
    map.on("click", "stations", (e: MapLayerMouseEvent) => {
      const id = (e.features?.[0]?.properties as { id?: string } | undefined)?.id;
      if (id) window.location.assign(stationUrl(id));
    });
  });
}

export function lazyMap(container: HTMLElement | null): void {
  if (!container) return;
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        render(container).catch(() => {
          container.textContent = "The map could not load. Every station is listed on the province pages.";
        });
      }
    },
    { rootMargin: "200px" },
  );
  io.observe(container);
}
