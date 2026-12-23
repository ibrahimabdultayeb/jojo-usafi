import { gsap } from "gsap";

/** The approved GSAP stagger, including rows that arrive after the shell opens. */
export function revealDrawer(panel: HTMLElement, opened: number) {
  const origin = Math.max(opened, performance.now() - 370);
  const seen = new Set<HTMLElement>();
  const timelines: gsap.core.Timeline[] = [];
  const restores: (() => void)[] = [];
  function reveal() {
    const timeline = gsap.timeline({ paused: true });
    timelines.push(timeline);
    const groups = new Map<number, HTMLElement[]>();
    panel.querySelectorAll<HTMLElement>("[data-drawer-item]").forEach((item, index) => {
      if (seen.has(item)) return;
      seen.add(item);
      const order = Math.min(index, 6);
      const group = groups.get(order) ?? [];
      group.push(item);
      groups.set(order, group);
    });

    // The entrance is additive to each item's normal transform. Write the known
    // offset and opacity together, without measuring 20 live row matrices.
    for (const [order, items] of groups) {
      const state = { progress: 0 };
      const originals = items.map(item => [item.style.opacity, item.style.translate] as const);
      const restore = () => items.forEach((item, i) => {
        [item.style.opacity, item.style.translate] = originals[i];
      });
      const draw = () => {
        const alpha = String(state.progress);
        const position = "0 " + (26 * (1 - state.progress)) + "px";
        for (const item of items) {
          item.style.opacity = alpha;
          item.style.translate = position;
        }
      };
      restores.push(restore);
      draw();
      timeline.to(state, {
        progress: 1, duration: 0.54, ease: "power4.out", onUpdate: draw, onComplete: restore,
      }, 0.37 + order * 0.08);
    }
    timeline.totalTime((performance.now() - origin) / 1000, false).play();
  }
  reveal();
  const observer = new MutationObserver(() => {
    if (panel.querySelector("[data-loading-cart]")) return;
    observer.disconnect();
    reveal();
  });
  if (panel.querySelector("[data-loading-cart]")) observer.observe(panel, { childList: true, subtree: true });
  return () => {
    observer.disconnect();
    timelines.forEach(timeline => timeline.kill());
    restores.forEach(restore => restore());
  };
}
