import { gsap } from "gsap";

/** Original GSAP item entrance, synchronized with the eager CSS layers. */
export function revealDrawer(panel: HTMLElement, opened: number) {
  const reveal = (items: Element[], offset: number) => gsap.from(items, {
    y: 26, opacity: 0, duration: 0.54, stagger: index => Math.min(offset + index, 6) * 0.08,
    delay: Math.max(0, 0.37 - leadIn), ease: "power4.out", clearProps: "transform,opacity",
  });
  const leadIn = (performance.now() - opened) / 1000;
  const started = performance.now();
  const first = Array.from(panel.querySelectorAll("[data-drawer-item]"));
  const context = gsap.context(() => { reveal(first, 0); }, panel);
  // When a cold cart chunk arrives during entry, join the existing stagger
  // at its current time. The native dialog, focus target and layers persist.
  const observer = new MutationObserver(() => {
    if (panel.querySelector("[data-loading-cart]")) return;
    observer.disconnect();
    const added = Array.from(panel.querySelectorAll("[data-drawer-item]")).filter(el => !first.includes(el));
    if (added.length) context.add(() => {
      reveal(added, first.length).totalTime((performance.now() - started) / 1000);
    });
  });
  if (panel.querySelector("[data-loading-cart]")) observer.observe(panel, { childList: true, subtree: true });
  return () => { observer.disconnect(); context.revert(); };
}
