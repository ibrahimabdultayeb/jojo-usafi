/**
 * Sized files for the three Home hero cut-outs (MOBILE-REDESIGN-PLAN item 18, audit H15).
 *
 * The hero used to send every screen the full originals, including the 737 px,
 * 726 KB lossless Multix file for a slot about 67 CSS px wide on a phone, so on 4G
 * the centre bottle painted in pieces. Image optimisation is off in next.config.ts
 * (hosting cost), so `scripts/build-hero-cutouts.mjs` writes plain transparent WebP
 * copies at the widths below and the hero offers them as a srcset.
 *
 * `sizes` follows the slot width each bottle actually renders at, measured from the
 * production build at 26 screen widths (320 to 3440 px, three heights each:
 * docs/qa/MOBILE-FIX-IMAGES-OFFLINE/measurements/hero-slots.json). The slots scale
 * with the showroom canvas and do not depend on screen height:
 *   up to 899 px:  Multix 17.2% of the screen width (rounded up to 17.5vw)
 *   900-1199 px:   fixed 141 / 80 / 58 px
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
    widths: [120, 180, 240, 340, 480, 737],
    sizes: "(max-width: 899px) 17.5vw, (max-width: 1199px) 141px, (max-width: 1279px) 172px, (max-width: 1679px) 13.5vw, 226px",
  },
  "ozone-15l": {
    widths: [72, 108, 144, 200, 298],
    sizes: "(max-width: 899px) 10vw, (max-width: 1199px) 80px, (max-width: 1279px) 98px, (max-width: 1679px) 7.7vw, 128px",
  },
  "softi-500ml": {
    widths: [56, 84, 112, 160, 210, 280],
    sizes: "(max-width: 899px) 7.3vw, (max-width: 1199px) 58px, (max-width: 1279px) 71px, (max-width: 1679px) 5.6vw, 93px",
  },
} as const;

export type HeroCutoutImage = keyof typeof heroCutouts;

export function heroCutoutFile(image: HeroCutoutImage, width: number): string {
  return `/showroom/hero/${image}-${width}.webp`;
}

/** src (a mid-size fallback for browsers without srcset), srcSet and sizes for one cut-out. */
export function heroCutoutImage(image: HeroCutoutImage): { src: string; srcSet: string; sizes: string } {
  const { widths, sizes } = heroCutouts[image];
  return {
    src: heroCutoutFile(image, widths[2]),
    srcSet: widths.map((width) => `${heroCutoutFile(image, width)} ${width}w`).join(", "),
    sizes,
  };
}
