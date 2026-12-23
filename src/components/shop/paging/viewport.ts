// The filter bar and retry message stop sticking on laptops. A hidden dock
// must not reserve space, and a wrapped filter bar can be taller than 52px.
export function shopViewport() {
  const bars = document.querySelectorAll<HTMLElement>(
    '.showroom-header, .shop-bar, .shop-bar + [role="status"], [data-qa="mobile-dock"]',
  );
  let top = 0;
  let bottom = Infinity;
  for (const bar of bars) {
    const style = getComputedStyle(bar);
    if (style.visibility === "hidden" || (style.position !== "fixed" && style.position !== "sticky")) continue;
    const bounds = bar.getBoundingClientRect();
    if (!bounds.height) continue;
    if (bar.dataset.qa === "mobile-dock") bottom = Math.min(bottom, bounds.top);
    else top = Math.max(top, bounds.bottom);
  }
  return { bars, top, bottom };
}
