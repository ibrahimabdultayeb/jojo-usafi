/**
 * Sized transparent copies of the approved showroom product cut-outs, for every
 * storefront place that shows them: the Home hero (hero-cutouts.ts), the Home
 * featured shelf and the error / 404 recovery tiles (audit H15 and its follow-up).
 *
 * The originals in public/showroom/ are kept as they are (cut-out mapping:
 * docs/qa/CONTENT-02/cutout-mapping.md). Image optimisation is off in next.config.ts
 * (hosting cost), so `scripts/build-showroom-cutouts.mjs` writes plain WebP copies at
 * the widths below to public/showroom/cutouts/<image>-<width>.webp, and each place
 * offers them as a srcset with a `sizes` rule that follows the size it really draws
 * the pack at. One ladder per image, shared by every place, so the hero and the shelf
 * on the same page reuse each other's downloads.
 *
 * Each ladder runs from the smallest drawn size (a 404 tile on a short phone) to 3x the
 * largest one, capped at the original's real width, so every place stays sharp at 3x.
 */
export const cutoutWidths = {
  "multix-5l": [120, 180, 240, 340, 480, 737],
  "ozone-15l": [72, 108, 144, 200, 298],
  "softi-500ml": [56, 84, 112, 160, 210, 293],
  "chap-chap-750ml": [48, 72, 112, 160, 237],
  "quack-750ml": [56, 84, 132, 180, 272],
  "tashu-15l": [72, 108, 144, 200, 298],
} as const;

export type CutoutImage = keyof typeof cutoutWidths;

/** Real pixel shape (width / height) of each original; the packs are drawn with object-fit: contain. */
export const cutoutAspect: Record<CutoutImage, number> = {
  "multix-5l": 737 / 1179,
  "ozone-15l": 298 / 690,
  "softi-500ml": 293 / 690,
  "chap-chap-750ml": 237 / 690,
  "quack-750ml": 272 / 690,
  "tashu-15l": 298 / 690,
};

export function cutoutFile(image: CutoutImage, width: number): string {
  return `/showroom/cutouts/${image}-${width}.webp`;
}

/** src (a mid-size fallback for browsers without srcset), srcSet and sizes for one cut-out in one place. */
export function cutoutImage(image: CutoutImage, sizes: string): { src: string; srcSet: string; sizes: string } {
  const widths = cutoutWidths[image];
  return {
    src: cutoutFile(image, widths[2]),
    srcSet: widths.map((width) => `${cutoutFile(image, width)} ${width}w`).join(", "),
    sizes,
  };
}

/**
 * Featured shelf: CSS px Multix is drawn at, per screen-width range (largest value in the range),
 * measured from the production build at 27 widths x 2-3 heights
 * (docs/qa/MOBILE-FIX-IMAGES-OFFLINE/measurements/cutout-slots.json). Every shelf pack fills the
 * height of the same box, so the others are drawn at Multix's width scaled by their shape.
 *   up to 639 px:   cards are (100vw - 41px) / 2.3 wide, box 1:1.05, 12% padding -> 0.22 x width - 21
 *   640-1023 px:    fixed card -> 95.2
 *   1024 px and up: box height clamp(168px, 17vw, 244px) minus 24 px padding -> 93.8 rising to 137.5
 */
const shelfMultix: readonly (readonly [maxWidth: number | null, px: number])[] = [
  [359, 58], [399, 67], [449, 78], [539, 98], [639, 120], [1023, 96], [1199, 113], [1365, 131], [null, 138],
];

export function shelfSizes(image: CutoutImage): string {
  const scale = cutoutAspect[image] / cutoutAspect["multix-5l"];
  return shelfMultix
    .map(([max, px]) => `${max === null ? "" : `(max-width: ${max}px) `}${Math.ceil(px * scale)}px`)
    .join(", ");
}

/**
 * Recovery tiles (recovery.css): the pack is drawn contain inside a 66 x 110 px box; the last tile
 * is 66 x 90 up to 600 px wide; on the 404 page only, phones up to 600 px wide and under 780 px
 * tall use a compact 32 x 48 box. The error page keeps the full-size tiles at every height.
 */
export function tileSizes(image: CutoutImage, { notFound, last }: { notFound: boolean; last: boolean }): string {
  const drawn = (width: number, height: number) => Math.ceil(Math.min(width, height * cutoutAspect[image]));
  return [
    notFound ? `(max-width: 600px) and (max-height: 779.98px) ${drawn(32, 48)}px` : null,
    last ? `(max-width: 600px) ${drawn(66, 90)}px` : null,
    `${drawn(66, 110)}px`,
  ].filter(Boolean).join(", ");
}
