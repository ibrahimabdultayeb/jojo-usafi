// Measure live edges for Glide Select. When paging upwards, reserve the
// returning header too, even before its scroll animation has started.
export function shopViewport() {
  const bars = document.querySelectorAll<HTMLElement>(
    '.showroom-header, .shop-bar, .shop-bar + [role="status"], [data-qa="mobile-dock"]',
  );
  let top = 0;
  let bottom = Infinity;
  let stack = 0;
  for (const bar of bars) {
    const style = getComputedStyle(bar);
    if (style.visibility === "hidden" || (style.position !== "fixed" && style.position !== "sticky")) continue;
    const bounds = bar.getBoundingClientRect();
    if (!bounds.height) continue;
    if (bar.dataset.qa === "mobile-dock") bottom = Math.min(bottom, bounds.top);
    else {
      top = Math.max(top, bounds.bottom);
      stack += bounds.height;
    }
  }
  return { bars, top, bottom, landing: Math.max(top, stack) };
}
