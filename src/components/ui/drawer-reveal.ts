import { gsap } from "gsap";

/** Keep the header and any late cart rows on the same GSAP entrance clock. */
export function revealDrawer(panel: HTMLElement, opened: number) {
  const origin = Math.max(opened, performance.now() - 370);
  const seen = new Set<Element>();
  const context = gsap.context(() => {}, panel);
  function reveal() {
    const items = Array.from(panel.querySelectorAll("[data-drawer-item]"));
    const timeline = gsap.timeline({ paused: true });
    items.forEach((item, index) => {
      if (seen.has(item)) return;
      seen.add(item);
      timeline.from(item, {
        y: 26, opacity: 0, duration: 0.54, ease: "power4.out", clearProps: "transform,opacity",
      }, 0.37 + Math.min(index, 6) * 0.08);
    });
    timeline.play((performance.now() - origin) / 1000);
  }
  context.add(reveal);
  const observer = new MutationObserver(() => {
    if (panel.querySelector("[data-loading-cart]")) return;
    observer.disconnect();
    context.add(reveal);
  });
  if (panel.querySelector("[data-loading-cart]")) observer.observe(panel, { childList: true, subtree: true });
  return () => { observer.disconnect(); context.revert(); };
}
