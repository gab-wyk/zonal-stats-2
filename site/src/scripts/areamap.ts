/**
 * Area maps: the national explore map (home page) and the map on each area profile.
 * Both colour precinct polygons from data/areas.geojson by one metric at a time.
 * MapLibre (~800 kB) is only downloaded when a map scrolls into view.
 */
import type { ExpressionSpecification, Map as MlMap, MapLayerMouseEvent } from "maplibre-gl";
import type * as GeoJSON from "geojson";
import type { AreaProps } from "../lib/types";
import { dataUrl, stationUrl } from "../lib/paths";
import { cssVar } from "./theme";
import { TIER_LABEL } from "./stations";

const STYLE = "https://tiles.openfreemap.org/styles/positron";
const SA_BOUNDS: [[number, number], [number, number]] = [
  [16.3, -35],
  [33, -22],
];
const NO_DATA = "#d9d6cf";
const TIERS = ["low", "moderate", "elevated", "high", "critical"] as const;

export type MetricKey =
  "lights" | "density" | "tier" | "turnout" | "amenities" | "rate" | "excess" | "cluster";

interface Metric {
  key: MetricKey;
  label: string;
  /** CSS custom property holding five comma-separated colours, light to dark. */
  ramp: string;
  /** Text for one area's value, shown on hover. */
  describe: (p: AreaProps) => string;
  /** Values are already 0-100 percentiles: classes are fixed fifths. */
  percentile?: boolean;
}

const fmt = new Intl.NumberFormat("en-ZA");

const CLUSTERS = ["hot", "high-outlier", "low-outlier", "cold"] as const;
const CLUSTER_TEXT: Record<string, string> = {
  hot: "Serious-crime hotspot: high rate, high-rate neighbours",
  "high-outlier": "High rate among low-rate neighbours",
  "low-outlier": "Low rate among high-rate neighbours",
  cold: "Cold spot: low rate, low-rate neighbours",
};

export const METRICS: Record<MetricKey, Metric> = {
  lights: {
    key: "lights",
    label: "Night-time activity",
    ramp: "--ramp-lights",
    percentile: true,
    describe: (p) =>
      p.lights >= 0 ? `Brighter at night than ${p.lights}% of areas` : "No night-light figure",
  },
  density: {
    key: "density",
    label: "Population density",
    ramp: "--ramp-density",
    describe: (p) =>
      p.density >= 0 ? `${fmt.format(p.density)} people per km²` : "No population figure yet",
  },
  tier: {
    key: "tier",
    label: "Safety tier",
    ramp: "",
    describe: (p) => (p.tier !== "none" ? `Safety tier: ${TIER_LABEL[p.tier] ?? p.tier}` : "Not scored"),
  },
  turnout: {
    key: "turnout",
    label: "Voter turnout",
    ramp: "--ramp-turnout",
    describe: (p) =>
      p.turnout >= 0
        ? `${p.turnout.toFixed(1)}% turnout in the ${p.turnout_year} ward vote`
        : "No ward result",
  },
  rate: {
    key: "rate",
    label: "Crime per resident",
    ramp: "--ramp-crime",
    percentile: true,
    describe: (p) =>
      p.rate >= 0 ? `More serious crime per resident than ${p.rate}% of areas` : "No per-resident rate",
  },
  excess: {
    key: "excess",
    label: "Crime vs expected",
    ramp: "--ramp-diverging",
    describe: (p) =>
      p.excess > -50
        ? `${(2 ** p.excess).toFixed(1)}× the serious crime expected for an area like it`
        : "No model estimate",
  },
  cluster: {
    key: "cluster",
    label: "Crime hotspots",
    ramp: "",
    describe: (p) => CLUSTER_TEXT[p.cluster] ?? "Not part of a significant cluster",
  },
  amenities: {
    key: "amenities",
    label: "Amenities",
    ramp: "--ramp-amenities",
    describe: (p) =>
      p.amenities >= 0 ? `${fmt.format(p.amenities)} mapped amenities` : "No amenity count yet",
  },
};

let areasPromise: Promise<GeoJSON.FeatureCollection<GeoJSON.Geometry, AreaProps>> | undefined;
export function loadAreas() {
  areasPromise ??= fetch(dataUrl("areas.geojson")).then((r) => {
    if (!r.ok) throw new Error(`Could not load areas (HTTP ${r.status})`);
    return r.json() as Promise<GeoJSON.FeatureCollection<GeoJSON.Geometry, AreaProps>>;
  });
  return areasPromise;
}

function ramp(m: Metric): string[] {
  return cssVar(m.ramp)
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
}

/** Upper bounds of the lower four fifths of the values that exist. */
export function quintileBreaks(values: number[]): number[] {
  const v = values.filter((x) => x >= 0).sort((a, b) => a - b);
  if (v.length < 5) return [];
  return [0.2, 0.4, 0.6, 0.8].map((q) => v[Math.min(v.length - 1, Math.floor(q * v.length))] as number);
}

export function hasData(fc: GeoJSON.FeatureCollection<GeoJSON.Geometry, AreaProps>, key: MetricKey): boolean {
  if (key === "tier") return fc.features.some((f) => f.properties.tier !== "none");
  if (key === "cluster")
    return fc.features.some((f) => f.properties.cluster && f.properties.cluster !== "none");
  if (key === "excess") return fc.features.some((f) => f.properties.excess > -50);
  return fc.features.some((f) => (f.properties[key] as number) >= 0);
}

export interface Legend {
  colors: string[];
  labels: [string, string];
  /** Names of each colour, for categorical legends. */
  steps?: string[];
}

function colorFor(
  m: Metric,
  fc: GeoJSON.FeatureCollection<GeoJSON.Geometry, AreaProps>,
): { expr: ExpressionSpecification; legend: Legend } {
  if (m.key === "tier") {
    const colors = TIERS.map((t) => cssVar(`--tier-${t}`) || "#999");
    const expr = ["match", ["get", "tier"]] as unknown[];
    TIERS.forEach((t, i) => expr.push(t, colors[i]));
    expr.push(NO_DATA);
    return { expr: expr as ExpressionSpecification, legend: { colors, labels: ["Low", "Critical"] } };
  }
  if (m.key === "cluster") {
    const colors = ramp({ ...m, ramp: "--ramp-cluster" });
    const expr = ["match", ["get", "cluster"]] as unknown[];
    CLUSTERS.forEach((t, i) => expr.push(t, colors[i] ?? NO_DATA));
    expr.push(cssVar("--cluster-none") || "#eceae4");
    return {
      expr: expr as ExpressionSpecification,
      legend: {
        colors,
        labels: ["Hotspot", "Cold spot"],
        steps: ["Hotspot", "High outlier", "Low outlier", "Cold spot"],
      },
    };
  }
  if (m.key === "excess") {
    const colors = ramp(m);
    // log2(actual / expected): below ½×, ½–0.8×, 0.8–1.25×, 1.25–2×, above 2×.
    const step: unknown[] = [
      "step",
      ["get", "excess"],
      colors[0],
      -1,
      colors[1],
      -0.32,
      colors[2],
      0.32,
      colors[3],
      1,
      colors[4],
    ];
    const expr = ["case", ["<", ["get", "excess"], -50], NO_DATA, step] as unknown as ExpressionSpecification;
    return { expr, legend: { colors, labels: ["Under ½× expected", "Over 2× expected"] } };
  }
  const colors = ramp(m);
  const breaks = m.percentile
    ? [20, 40, 60, 80]
    : quintileBreaks(fc.features.map((f) => f.properties[m.key] as number));
  const step: unknown[] = ["step", ["get", m.key], colors[0]];
  breaks.forEach((b, i) => step.push(b, colors[i + 1]));
  const expr = ["case", ["<", ["get", m.key], 0], NO_DATA, step] as unknown as ExpressionSpecification;
  return { expr, legend: { colors, labels: ["Lowest fifth", "Highest fifth"] } };
}

export function renderLegend(el: HTMLElement | null, legend: Legend): void {
  if (!el) return;
  const steps = document.createElement("span");
  steps.className = "steps";
  steps.setAttribute("aria-hidden", "true");
  legend.colors.forEach((c, n) => {
    const i = document.createElement("i");
    i.style.background = c;
    if (legend.steps?.[n]) i.title = legend.steps[n];
    steps.append(i);
  });
  if (legend.steps) {
    const items = legend.steps.map((label, n) => {
      const span = document.createElement("span");
      span.className = "key";
      const sw = document.createElement("i");
      sw.style.background = legend.colors[n] ?? NO_DATA;
      sw.setAttribute("aria-hidden", "true");
      span.append(sw, document.createTextNode(label));
      return span;
    });
    const rest = document.createElement("span");
    rest.className = "muted";
    rest.textContent = "· pale: no significant cluster";
    el.replaceChildren(...items, rest);
    return;
  }
  const lo = document.createElement("span");
  lo.textContent = legend.labels[0];
  const hi = document.createElement("span");
  hi.textContent = legend.labels[1];
  const none = document.createElement("span");
  none.className = "muted";
  none.textContent = "· grey: no figure";
  el.replaceChildren(lo, steps, hi, none);
}

async function maplibre() {
  const [ml, worker] = await Promise.all([
    import("maplibre-gl"),
    import("maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"),
  ]);
  ml.setWorkerUrl(worker.default);
  await import("maplibre-gl/dist/maplibre-gl.css");
  return ml;
}

function boundsOf(geoms: GeoJSON.Geometry[]): [[number, number], [number, number]] | null {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const walk = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === "number") {
      const [x, y] = c as [number, number];
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    } else if (Array.isArray(c)) c.forEach(walk);
  };
  for (const g of geoms) if ("coordinates" in g) walk(g.coordinates);
  return Number.isFinite(minX)
    ? [
        [minX, minY],
        [maxX, maxY],
      ]
    : null;
}

interface Controls {
  /** Buttons with data-metric="<key>"; exactly one is pressed. */
  buttons: HTMLButtonElement[];
  legend: HTMLElement | null;
  initial: MetricKey;
}

function wireMetrics(map: MlMap, fc: GeoJSON.FeatureCollection<GeoJSON.Geometry, AreaProps>, c: Controls) {
  const apply = (key: MetricKey) => {
    const { expr, legend } = colorFor(METRICS[key], fc);
    map.setPaintProperty("areas-fill", "fill-color", expr);
    renderLegend(c.legend, legend);
    for (const b of c.buttons) b.setAttribute("aria-pressed", String(b.dataset.metric === key));
  };
  for (const b of c.buttons) {
    const key = b.dataset.metric as MetricKey;
    if (!hasData(fc, key)) {
      b.hidden = true;
      continue;
    }
    b.addEventListener("click", () => apply(key));
  }
  const first = c.buttons.find((b) => !b.hidden)?.dataset.metric as MetricKey | undefined;
  apply(hasData(fc, c.initial) ? c.initial : (first ?? c.initial));
}

function addAreaLayers(map: MlMap, fc: GeoJSON.FeatureCollection, opacity: number) {
  map.addSource("areas", { type: "geojson", data: fc, promoteId: "id" });
  map.addLayer({
    id: "areas-fill",
    type: "fill",
    source: "areas",
    paint: { "fill-color": NO_DATA, "fill-opacity": opacity },
  });
  map.addLayer({
    id: "areas-line",
    type: "line",
    source: "areas",
    paint: { "line-color": "#ffffff", "line-width": ["interpolate", ["linear"], ["zoom"], 5, 0.3, 10, 1.2] },
  });
}

// ---------------------------------------------------------------------------
// Home page: every precinct in South Africa
// ---------------------------------------------------------------------------

export interface ExploreOptions extends Controls {
  /** Filled with the hovered area's name, figure and link. */
  panel: HTMLElement | null;
}

function shown(p: AreaProps, k: MetricKey): boolean {
  if (k === "tier") return p.tier !== "none";
  if (k === "cluster") return Boolean(p.cluster) && p.cluster !== "none";
  if (k === "excess") return p.excess > -50;
  return (p[k] as number) >= 0;
}

function fillPanel(panel: HTMLElement | null, p: AreaProps, key: MetricKey) {
  if (!panel) return;
  const h = document.createElement("h3");
  h.textContent = p.name;
  const line = document.createElement("p");
  line.textContent = METRICS[key].describe(p);
  const other = document.createElement("p");
  other.className = "small muted";
  other.textContent = (Object.keys(METRICS) as MetricKey[])
    .filter((k) => k !== key && shown(p, k))
    .map((k) => METRICS[k].describe(p))
    .join(" · ");
  const a = document.createElement("a");
  a.href = stationUrl(p.id);
  a.textContent = `Open the ${p.name} area profile →`;
  panel.replaceChildren(h, line, other, a);
}

async function renderExplore(container: HTMLElement, opts: ExploreOptions) {
  const [ml, fc] = await Promise.all([maplibre(), loadAreas()]);
  container.replaceChildren();
  const map = new ml.Map({
    container,
    style: STYLE,
    bounds: SA_BOUNDS,
    attributionControl: { compact: true },
    cooperativeGestures: true,
  });
  map.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
  let current: MetricKey = opts.initial;
  for (const b of opts.buttons) b.addEventListener("click", () => (current = b.dataset.metric as MetricKey));
  map.on("load", () => {
    const firstLabel = map.getStyle().layers.find((l) => l.type === "symbol")?.id;
    addAreaLayers(map, fc, 0.78);
    if (firstLabel) {
      map.moveLayer("areas-fill", firstLabel);
      map.moveLayer("areas-line", firstLabel);
    }
    map.addLayer({
      id: "areas-hover",
      type: "line",
      source: "areas",
      paint: {
        "line-color": cssVar("--ink") || "#17202a",
        "line-width": ["case", ["boolean", ["feature-state", "hover"], false], 2.5, 0],
      },
    });
    wireMetrics(map, fc, opts);
    let hovered: string | number | undefined;
    map.on("mousemove", "areas-fill", (e: MapLayerMouseEvent) => {
      const f = e.features?.[0];
      if (!f) return;
      map.getCanvas().style.cursor = "pointer";
      if (hovered !== undefined) map.setFeatureState({ source: "areas", id: hovered }, { hover: false });
      hovered = f.id;
      if (hovered !== undefined) map.setFeatureState({ source: "areas", id: hovered }, { hover: true });
      fillPanel(opts.panel, f.properties as AreaProps, current);
    });
    map.on("mouseleave", "areas-fill", () => {
      map.getCanvas().style.cursor = "";
      if (hovered !== undefined) map.setFeatureState({ source: "areas", id: hovered }, { hover: false });
      hovered = undefined;
    });
    map.on("click", "areas-fill", (e: MapLayerMouseEvent) => {
      const id = (e.features?.[0]?.properties as { id?: string } | undefined)?.id;
      if (id) window.location.assign(stationUrl(id));
    });
  });
}

// ---------------------------------------------------------------------------
// Area profile: one precinct, its neighbours and its amenities
// ---------------------------------------------------------------------------

export interface ProfileOptions extends Controls {
  id: string;
  lat: number | null;
  lon: number | null;
  /** The "Amenities" pins toggle; hidden when there are no points. */
  pins: HTMLButtonElement | null;
  /** Category colours, in the pipeline's category order. */
  pinColors: string[];
  pinLabels: string[];
}

async function renderProfile(container: HTMLElement, opts: ProfileOptions) {
  const [ml, fc, points] = await Promise.all([
    maplibre(),
    loadAreas(),
    (opts.pins
      ? fetch(dataUrl(`amenities/${encodeURIComponent(opts.id)}.json`))
      : Promise.resolve(new Response(null, { status: 204 }))
    )
      .then((r) => (r.ok ? (r.json() as Promise<[number, number, number, string][]>) : []))
      .catch(() => [] as [number, number, number, string][]),
  ]);
  container.replaceChildren();
  const self = fc.features.find((f) => f.properties.id === opts.id);
  const bounds =
    (self && boundsOf([self.geometry])) ??
    (opts.lat !== null && opts.lon !== null
      ? ([
          [opts.lon - 0.05, opts.lat - 0.05],
          [opts.lon + 0.05, opts.lat + 0.05],
        ] as [[number, number], [number, number]])
      : SA_BOUNDS);
  const map = new ml.Map({
    container,
    style: STYLE,
    bounds,
    fitBoundsOptions: { padding: 70, maxZoom: 13 },
    attributionControl: { compact: true },
    cooperativeGestures: true,
  });
  map.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
  map.on("load", () => {
    const firstLabel = map.getStyle().layers.find((l) => l.type === "symbol")?.id;
    addAreaLayers(map, fc, 0.62);
    if (firstLabel) {
      map.moveLayer("areas-fill", firstLabel);
      map.moveLayer("areas-line", firstLabel);
    }
    map.addLayer({
      id: "self-line",
      type: "line",
      source: "areas",
      filter: ["==", ["get", "id"], opts.id],
      paint: { "line-color": cssVar("--accent") || "#0f5c63", "line-width": 3.5 },
    });
    wireMetrics(map, fc, opts);

    if (points.length && opts.pins) {
      const pinData: GeoJSON.FeatureCollection = {
        type: "FeatureCollection",
        features: points.map(([x, y, c, name]) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: [x, y] },
          properties: { c, name, label: opts.pinLabels[c] ?? "" },
        })),
      };
      map.addSource("pins", { type: "geojson", data: pinData });
      const color = ["match", ["get", "c"]] as unknown[];
      opts.pinColors.forEach((col, i) => color.push(i, col));
      color.push("#666666");
      map.addLayer({
        id: "pins",
        type: "circle",
        source: "pins",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 2.5, 14, 6],
          "circle-color": color as ExpressionSpecification,
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 1,
        },
      });
      opts.pins.hidden = false;
      opts.pins.setAttribute("aria-pressed", "true");
      opts.pins.addEventListener("click", () => {
        const on = opts.pins?.getAttribute("aria-pressed") !== "true";
        opts.pins?.setAttribute("aria-pressed", String(on));
        map.setLayoutProperty("pins", "visibility", on ? "visible" : "none");
      });
      const popup = new ml.Popup({ closeButton: false, closeOnClick: false, offset: 8 });
      map.on("mousemove", "pins", (e: MapLayerMouseEvent) => {
        const p = e.features?.[0]?.properties as { name?: string; label?: string } | undefined;
        if (!p) return;
        const box = document.createElement("div");
        const strong = document.createElement("strong");
        strong.textContent = p.name || p.label || "";
        box.append(strong);
        if (p.name) box.append(document.createElement("br"), p.label ?? "");
        popup.setLngLat(e.lngLat).setDOMContent(box).addTo(map);
      });
      map.on("mouseleave", "pins", () => popup.remove());
    }

    if (opts.lat !== null && opts.lon !== null) {
      const station: GeoJSON.Feature = {
        type: "Feature",
        geometry: { type: "Point", coordinates: [opts.lon, opts.lat] },
        properties: {},
      };
      map.addSource("station", { type: "geojson", data: station });
      map.addLayer({
        id: "station",
        type: "circle",
        source: "station",
        paint: {
          "circle-radius": 7,
          "circle-color": "#ffffff",
          "circle-stroke-color": cssVar("--ink") || "#17202a",
          "circle-stroke-width": 3,
        },
      });
    }

    map.on("click", "areas-fill", (e: MapLayerMouseEvent) => {
      const id = (e.features?.[0]?.properties as { id?: string } | undefined)?.id;
      if (id && id !== opts.id) window.location.assign(stationUrl(id));
    });
    map.on("mousemove", "areas-fill", (e: MapLayerMouseEvent) => {
      const id = (e.features?.[0]?.properties as { id?: string } | undefined)?.id;
      map.getCanvas().style.cursor = id && id !== opts.id ? "pointer" : "";
    });
  });
}

function whenVisible(container: HTMLElement, run: () => Promise<void>, fallback: string) {
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        run().catch(() => {
          container.textContent = fallback;
        });
      }
    },
    { rootMargin: "200px" },
  );
  io.observe(container);
}

export function lazyExplore(container: HTMLElement | null, opts: ExploreOptions): void {
  if (!container) return;
  whenVisible(
    container,
    () => renderExplore(container, opts),
    "The map could not load. Every area is listed on the province pages.",
  );
}

export function lazyProfile(container: HTMLElement | null, opts: ProfileOptions): void {
  if (!container) return;
  whenVisible(
    container,
    () => renderProfile(container, opts),
    "The map could not load. The figures below do not depend on it.",
  );
}
