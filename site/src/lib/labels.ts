/** Short everyday names for SAPS categories. */
export const PLAIN_LABEL: Record<string, string> = {
  "theft-from-motor-vehicle": "Theft from cars",
  "theft-motor-vehicle": "Car theft",
  "other-theft": "Other theft",
  "commercial-crime": "Commercial crime",
  "common-robbery": "Common robbery",
  "robbery-aggravating": "Armed robbery",
  "assault-gbh": "Serious assault",
  "common-assault": "Common assault",
  "burglary-residential": "Home burglary",
  "burglary-non-residential": "Business burglary",
  "malicious-damage": "Malicious damage",
  "attempted-murder": "Attempted murder",
  "stock-theft": "Stock theft",
  shoplifting: "Shoplifting",
  murder: "Murder",
  carjacking: "Carjacking",
};

export function shortLabel(key: string, fallback: string): string {
  return PLAIN_LABEL[key] ?? fallback;
}
