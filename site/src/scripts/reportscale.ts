/**
 * Fit the report's A4 sheets to the screen width (on screen only; print keeps true A4).
 * Without JavaScript the sheets scroll sideways instead, as before.
 */
export function fitReport(root: HTMLElement | null): void {
  if (!root) return;
  const page = root.querySelector<HTMLElement>(".rp-page");
  if (!page) return;
  const fit = () => {
    root.style.setProperty("--rp-zoom", "1");
    const natural = page.offsetWidth;
    const room = root.clientWidth;
    const zoom = natural > 0 && room > 0 ? Math.min(1, room / natural) : 1;
    root.style.setProperty("--rp-zoom", zoom.toFixed(4));
  };
  root.classList.add("rp-fit");
  fit();
  new ResizeObserver(fit).observe(root);
}
