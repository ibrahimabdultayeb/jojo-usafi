/**
 * A size switch navigates to another product page, which remounts the page tree.
 * To still cross-fade the photo and glide the scroll, the old page leaves a short-lived
 * note here (client memory only; never persisted, never read during server rendering).
 */
export interface HeroPic { src: string; width: number; height: number; alt: string }
export interface VariantSwitch { from: HeroPic | null; at: number }

let current: HeroPic | null = null;
let pending: VariantSwitch | null = null;

/** The photo currently showing on the product page (set by the hero photo). */
export const setCurrentHero = (pic: HeroPic | null) => { current = pic; };
/** Called by the clicked size link, just before navigating. */
export const markVariantSwitch = () => { pending = { from: current, at: Date.now() }; };
/** Called once by the NEW page. Returns the note only if it is fresh. */
export function takeVariantSwitch(): VariantSwitch | null {
  const note = pending;
  pending = null;
  return note && Date.now() - note.at < 20000 ? note : null;
}
export const peekVariantSwitch = () => (pending && Date.now() - pending.at < 20000 ? pending : null);
