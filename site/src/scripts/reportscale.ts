/**
 * Two jobs, both after layout:
 * 1. Each A4 sheet whose content runs past one page (a long list of places, many council figures) is
 *    scaled down until it fits, so the report always prints on exactly two pages.
 * 2. The sheets are fitted to the screen width (on screen only; print keeps true A4).
 * Without JavaScript the sheets scroll sideways instead, and a long sheet flows onto a third page.
 */
const PAGE_PX = (296 * 96) / 25.4; // a hair under A4, as in report.css

export function fitPages(root: HTMLElement): void {
  for (const page of root.querySelectorAll<HTMLElement>(".rp-page")) {
    page.style.setProperty("--fit", "1");
    page.classList.remove("rp-shrunk");
    // The content's own height, not the sheet's minimum (297 mm on screen).
    page.style.minHeight = "0";
    const h = page.scrollHeight;
    page.style.minHeight = "";
    const fit = h > PAGE_PX - 4 ? Math.floor(((PAGE_PX - 4) / h) * 1000) / 1000 : 1;
    page.style.setProperty("--fit", String(fit));
    page.classList.toggle("rp-shrunk", fit < 1);
  }
}

export function fitReport(root: HTMLElement | null): void {
  if (!root) return;
  const page = root.querySelector<HTMLElement>(".rp-page");
  if (!page) return;
  const fit = () => {
    root.style.setProperty("--rp-zoom", "1");
    fitPages(root);
    const natural = page.offsetWidth;
    const room = root.clientWidth;
    const zoom = natural > 0 && room > 0 ? Math.min(1, room / natural) : 1;
    root.style.setProperty("--rp-zoom", zoom.toFixed(4));
  };
  root.classList.add("rp-fit");
  fit();
  new ResizeObserver(fit).observe(root);
  // Fonts can change line breaks after first layout.
  void document.fonts?.ready.then(fit);
}
