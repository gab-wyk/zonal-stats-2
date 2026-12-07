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
  { key: "homes", label: "Homes", classes: ["residential"], color: "#efc77a" },
  { key: "shops", label: "Shops and offices", classes: ["commercial", "retail"], color: "#ef8f86" },
  {
    key: "industry",
    label: "Industry",
    classes: ["industrial", "garages", "railway", "quarry", "dam"],
    color: "#a991cf",
  },
  {
    key: "civic",
    label: "Schools, hospitals",
    classes: ["school", "university", "college", "kindergarten", "hospital"],
    color: "#7fb3de",
  },
  {
    key: "sport",
    label: "Sport",
    classes: ["stadium", "pitch", "track", "playground"],
    color: "#86c77b",
  },
  { key: "cemetery", label: "Cemeteries", classes: ["cemetery"], color: "#a9b59a" },
  { key: "military", label: "Military", classes: ["military"], color: "#b9977a" },
];

/** OpenMapTiles `poi` classes, grouped; anything else is "Other". */
export const POI_GROUPS: LayerClass[] = [
  {
    key: "food",
    label: "Food and drink",
    classes: ["restaurant", "fast_food", "cafe", "bar", "beer", "ice_cream", "bakery"],
    color: "#e0742a",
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
    color: "#c9446b",
  },
  {
    key: "health",
    label: "Health",
    classes: ["hospital", "doctors", "dentist", "pharmacy", "veterinary"],
    color: "#d23c3c",
  },
  {
    key: "learn",
    label: "Learning",
    classes: ["school", "college", "kindergarten", "library", "university"],
    color: "#2f6fb5",
  },
  { key: "worship", label: "Worship", classes: ["place_of_worship"], color: "#7a4fb0" },
  {
    key: "outdoors",
    label: "Sport and parks",
    classes: ["park", "pitch", "playground", "sports", "stadium", "swimming", "golf", "garden", "campsite"],
    color: "#2e8b4a",
  },
  {
    key: "transport",
    label: "Transport and fuel",
    classes: ["bus", "railway", "fuel", "parking", "car_rental", "ferry_terminal", "aerialway", "harbor"],
    color: "#5b6b7a",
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
    color: "#2a8a8a",
  },
  { key: "stay", label: "Places to stay", classes: ["lodging"], color: "#b0567d" },
];
export const POI_OTHER = "#8a8f96";

/** Matric pass rate bands for school dots. */
export const SCHOOL_BANDS = [
  { key: "high", label: "Matric pass 80% or more", min: 80, color: "#1f8a5b" },
  { key: "mid", label: "60 to 79%", min: 60, color: "#e0a419" },
  { key: "low", label: "Under 60%", min: 0, color: "#cf4a32" },
] as const;
export const SCHOOL_NONE = { label: "No matric class (primary)", color: "#8c95a3" };

export function schoolColor(pass: number | null | undefined): string {
  if (pass === null || pass === undefined) return SCHOOL_NONE.color;
  return (SCHOOL_BANDS.find((b) => pass >= b.min) ?? SCHOOL_BANDS[2]).color;
}

/** "fast_food" -> "Fast food". */
export function humanise(s: string): string {
  const t = s.replace(/_/g, " ").trim();
  return t ? t[0]!.toUpperCase() + t.slice(1) : "";
}
