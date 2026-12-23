/**
 * A size switch navigates to another product page, which remounts the page tree.
 * To still cross-fade the photo and glide the scroll, the old page leaves a short-lived
 * note here (client memory only; never persisted, never read during server rendering).
 */
/** `fit` places a measured pack so it fills the phone/tablet photo area (see family-card.ts packFrame). */
export interface HeroPic { src: string; width: number; height: number; alt: string; fit?: { width: string; translate: string } }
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
