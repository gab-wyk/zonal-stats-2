/** Pure formatting helpers, shared by pages and client scripts. Unit-tested. */

const nf = new Intl.NumberFormat("en-ZA");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function num(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "–";
  return digits
    ? new Intl.NumberFormat("en-ZA", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(
        value,
      )
    : nf.format(Math.round(value));
}

/** 0.1234 -> "+12.3%"; null -> "–". */
export function pct(change: number | null | undefined, digits = 1): string {
  if (change === null || change === undefined || !Number.isFinite(change)) return "–";
  const v = (change * 100).toFixed(digits);
  return `${change > 0 ? "+" : change < 0 ? "−" : ""}${v.replace("-", "")}%`;
}

export type Direction = "up" | "down" | "flat" | "none";

/** Direction of a change, with a dead band so tiny moves read as "flat". */
export function direction(change: number | null | undefined, deadBand = 0.02): Direction {
  if (change === null || change === undefined || !Number.isFinite(change)) return "none";
  if (Math.abs(change) < deadBand) return "flat";
  return change > 0 ? "up" : "down";
}

/** "2025-04" -> "Apr 2025". */
export function monthLabel(period: string): string {
  const [y, m] = period.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

/** "2025-04".."2025-09" -> "Apr–Sep 2025"; spans years when needed. */
export function monthRange(first: string, last: string): string {
  const [fy, fm] = first.split("-");
  const [ly, lm] = last.split("-");
  const a = MONTHS[Number(fm) - 1];
  const b = MONTHS[Number(lm) - 1];
  return fy === ly ? `${a}–${b} ${ly}` : `${a} ${fy}–${b} ${ly}`;
}

export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

export function slug(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** "king-william-s-town" -> "King William S Town"; used for former station names. */
export function titleCase(id: string): string {
  return id
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
