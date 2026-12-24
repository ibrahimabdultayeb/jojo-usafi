import type { packFrame } from "./family-card";

/**
 * A size switch navigates to another product page, which remounts the page tree.
 * To still cross-fade the photo and glide the scroll, the old page leaves a short-lived
 * note here (client memory only; never persisted, never read during server rendering).
 */
/** `fit` places a measured pack so it fills the phone/tablet photo area (see family-card.ts packFrame). */
export interface HeroPic { src: string; width: number; height: number; alt: string; fit?: ReturnType<typeof packFrame> }
export interface VariantSwitch { from: HeroPic | null; at: number; swiped: boolean }

let current: HeroPic | null = null;
let pending: VariantSwitch | null = null;

/** The photo currently showing on the product page (set by the hero photo). */
export const setCurrentHero = (pic: HeroPic | null) => { current = pic; };
/**
 * Called by the clicked size link (or a finished swipe), just before navigating.
 * A swipe has already brought the new size's photo on screen, so it passes that photo
 * as `from`: the new page then starts on it and nothing cross-fades or jumps.
 */
export const markVariantSwitch = (from?: HeroPic | null) => {
  pending = { from: from === undefined ? current : from, at: Date.now(), swiped: from !== undefined };
};
/** Called once by the NEW page. Returns the note only if it is fresh. */
export function takeVariantSwitch(): VariantSwitch | null {
  const note = pending;
  pending = null;
  return note && Date.now() - note.at < 20000 ? note : null;
}
export const peekVariantSwitch = () => (pending && Date.now() - pending.at < 20000 ? pending : null);

const isReduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-showroom-reduced");

let glide: { frame: number; stop: () => void } | null = null;
/** True while the gentle scroll to the photo is still moving. */
export const isGliding = () => glide !== null;

/**
 * The approved gentle scroll: if the top of the product area is out of view, glide back
 * up to it (never to the page top). Started from the size tap itself, so it runs while
 * the next size loads and the photo arrives in time to be seen cross-fading. It lives
 * here, not in a component, so the page change does not interrupt it. Our own eased
 * glide (same curve in every browser, 380-700ms); any wheel, touch or key press stops it.
 * Reduced motion: an instant jump.
 */
export function glideToProductArea() {
  if (glide) return;
  const area = document.querySelector<HTMLElement>("[data-pdp=area]");
  if (!area) return;
  const header = document.querySelector<HTMLElement>("header");
  const offset = (header ? header.getBoundingClientRect().height : 80) + 12;
  const top = area.getBoundingClientRect().top + window.scrollY - offset;
  if (window.scrollY <= top + 4) return;
  const target = Math.max(0, top);
  if (isReduced()) { window.scrollTo({ top: target, behavior: "auto" }); return; }
  const from = window.scrollY, distance = target - from;
  const duration = Math.min(700, Math.max(380, Math.abs(distance) * 0.45));
  const start = performance.now();
  const events = ["wheel", "touchstart", "keydown", "mousedown"] as const;
  const stop = () => {
    if (!glide) return;
    cancelAnimationFrame(glide.frame);
    events.forEach(type => window.removeEventListener(type, stop));
    glide = null;
  };
  events.forEach(type => window.addEventListener(type, stop, { passive: true }));
  const step = (now: number) => {
    if (!glide) return;
    const p = Math.min(1, (now - start) / duration);
    const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    // Each step lands at once: the page's `scroll-behavior: smooth` would otherwise restart
    // the browser's own smooth scroll every frame and hold the page still.
    window.scrollTo({ top: from + distance * eased, behavior: "instant" });
    if (p < 1) glide.frame = requestAnimationFrame(step); else stop();
  };
  glide = { frame: requestAnimationFrame(step), stop };
}
