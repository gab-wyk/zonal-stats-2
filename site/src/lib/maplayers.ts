/**
 * Detail layers for the single-area map: things that vary inside an area,
 * drawn from the OpenMapTiles vectors (land use, points of interest) and
 * from the Department of Basic Education's school list.
 */

export interface LayerClass {
  key: string;
  label: string;
  /** OpenMapTiles `class` values drawn in this colour. */
  classes: string[];
  color: string;
}

/** OpenMapTiles `landuse` classes, grouped into what a resident would call them. */
export const LANDUSE: LayerClass[] = [
  { key: "homes", label: "Homes", classes: ["residential"], color: "#e8dcc0" },
  { key: "shops", label: "Shops and offices", classes: ["commercial", "retail"], color: "#dcc8a6" },
  {
    key: "industry",
    label: "Industry",
    classes: ["industrial", "garages", "railway", "quarry", "dam"],
    color: "#cfc9bd",
  },
  {
    key: "civic",
    label: "Schools, hospitals",
    classes: ["school", "university", "college", "kindergarten", "hospital"],
    color: "#cdd6df",
  },
  {
    key: "sport",
    label: "Sport",
    classes: ["stadium", "pitch", "track", "playground"],
    color: "#d3dcc8",
  },
  { key: "cemetery", label: "Cemeteries", classes: ["cemetery"], color: "#d9d9cf" },
  { key: "military", label: "Military", classes: ["military"], color: "#d2c7b8" },
];

/** OpenMapTiles `poi` classes, grouped; anything else is "Other". */
export const POI_GROUPS: LayerClass[] = [
  {
    key: "food",
    label: "Food and drink",
    classes: ["restaurant", "fast_food", "cafe", "bar", "beer", "ice_cream", "bakery"],
    color: "#b7801a",
  },
  {
    key: "shops",
    label: "Shops",
    classes: [
      "shop",
      "grocery",
      "alcohol_shop",
      "clothing_store",
      "hardware",
      "furniture",
      "jewelry",
      "mobile_phone",
      "electronics",
      "books",
      "shoe",
      "toys",
      "florist",
      "gift",
      "music",
      "art_gallery",
      "car",
      "bicycle",
      "laundry",
      "hairdresser",
      "optician",
    ],
    color: "#8a5a3a",
  },
  {
    key: "health",
    label: "Health",
    classes: ["hospital", "doctors", "dentist", "pharmacy", "veterinary"],
    color: "#3d5a80",
  },
  {
    key: "learn",
    label: "Learning",
    classes: ["school", "college", "kindergarten", "library", "university"],
    color: "#1a1a17",
  },
  { key: "worship", label: "Worship", classes: ["place_of_worship"], color: "#7a4fb0" },
  {
    key: "outdoors",
    label: "Sport and parks",
    classes: ["park", "pitch", "playground", "sports", "stadium", "swimming", "golf", "garden", "campsite"],
    color: "#6b7a3a",
  },
  {
    key: "transport",
    label: "Transport and fuel",
    classes: ["bus", "railway", "fuel", "parking", "car_rental", "ferry_terminal", "aerialway", "harbor"],
    color: "#2a7a8a",
  },
  {
    key: "services",
    label: "Services",
    classes: [
      "bank",
      "atm",
      "post",
      "police",
      "fire_station",
      "town_hall",
      "office",
      "information",
      "prison",
    ],
    color: "#5f5a50",
  },
  { key: "stay", label: "Places to stay", classes: ["lodging"], color: "#9a6a8a" },
];
export const POI_OTHER = "#a39d8f";

/** Matric pass rate bands for school dots. */
export const SCHOOL_BANDS = [
  // One hue, dark to light: position on the pass-rate axis carries the value, and the schools
  // rating (relative to all of South Africa) carries the judgement, so no traffic lights here.
  { key: "high", label: "Matric pass 85% or more", min: 85, color: "#2e4766" },
  { key: "mid", label: "70 to 84%", min: 70, color: "#6f87a8" },
  { key: "low", label: "Under 70%", min: 0, color: "#b3c2d6" },
] as const;
export const SCHOOL_NONE = { label: "No matric class (primary)", color: "#d9d3c5" };

export function schoolColor(pass: number | null | undefined): string {
  if (pass === null || pass === undefined) return SCHOOL_NONE.color;
  return (SCHOOL_BANDS.find((b) => pass >= b.min) ?? SCHOOL_BANDS[2]).color;
}

/** "fast_food" -> "Fast food". */
export function humanise(s: string): string {
  const t = s.replace(/_/g, " ").trim();
  return t ? t[0]!.toUpperCase() + t.slice(1) : "";
}
