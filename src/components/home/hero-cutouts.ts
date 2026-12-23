import { cutoutFile, cutoutImage, cutoutWidths } from "./cutout-files";

/**
 * The three Home hero cut-outs (MOBILE-REDESIGN-PLAN item 18, audit H15).
 *
 * The hero used to send every screen the full originals, including the 737 px,
 * 726 KB lossless Multix file for a slot about 67 CSS px wide on a phone, so on 4G
 * the centre bottle painted in pieces. The sized files and their widths are shared
 * with the other cut-out places (cutout-files.ts); this module keeps the hero's
 * `sizes` rules.
 *
 * Version A uses a 250vw canvas on phones and 150vw from 600 to 1023.
 * The slots are 7.83%, 4.45% and 3.24% of the canvas. Desktop retains
 * the original measured slots (hero-slots.json):
 *   1024-1199 px:  fixed 141 / 80 / 58 px
 *   1200-1279 px:  fixed 172 / 98 / 71 px
 *   1280-1679 px:  13.45% of the screen width
 *   1680 px and up: fixed 226 / 128 / 93 px
 * Every value rounds up, so the browser never picks a file narrower than the slot.
 *
 * The widest file in each ladder covers the widest slot at 3x density (226 / 128 / 93
 * CSS px -> 678 / 384 / 279 px), capped at the original's real width (Multix 737 px,
 * Ozone 298 px, Softi 293 px), so the bottles stay sharp on 3x phones and on 2x/3x
 * laptops. Ozone's original is the limit only on 3x screens at 1680 px and wider, as before.
 * Positions, sizes and pedestal alignment come from showroom.css and are unchanged.
 */
export const heroCutouts = {
  "multix-5l": {
    widths: cutoutWidths["multix-5l"],
    sizes: "(max-width: 599px) 19.6vw, (max-width: 1023px) 11.75vw, (max-width: 1199px) 141px, (max-width: 1279px) 172px, (max-width: 1679px) 13.5vw, 226px",
  },
  "ozone-15l": {
    widths: cutoutWidths["ozone-15l"],
    sizes: "(max-width: 599px) 11.2vw, (max-width: 1023px) 6.7vw, (max-width: 1199px) 80px, (max-width: 1279px) 98px, (max-width: 1679px) 7.7vw, 128px",
  },
  "softi-500ml": {
    widths: cutoutWidths["softi-500ml"],
    sizes: "(max-width: 599px) 8.1vw, (max-width: 1023px) 4.9vw, (max-width: 1199px) 58px, (max-width: 1279px) 71px, (max-width: 1679px) 5.6vw, 93px",
  },
} as const;

export type HeroCutoutImage = keyof typeof heroCutouts;

export const heroCutoutFile = cutoutFile;

/** src (a mid-size fallback for browsers without srcset), srcSet and sizes for one hero cut-out. */
export function heroCutoutImage(image: HeroCutoutImage): { src: string; srcSet: string; sizes: string } {
  return cutoutImage(image, heroCutouts[image].sizes);
}
