import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { heroCutoutFile, heroCutoutImage, heroCutouts, type HeroCutoutImage } from "./hero-cutouts";

/**
 * The Home hero's sized cut-outs (audit H15, plan item 18).
 *
 * Pins three things: the files the srcset names exist at the stated widths with the
 * originals' shape and transparency; `sizes` never asks for less than the slot the
 * bottle really renders in (measured from the production build at 26 screen widths);
 * and the widest file is sharp at 3x for the widest slot, or as sharp as the original allows.
 */

const root = new URL("../../../", import.meta.url);
const file = (path: string) => fileURLToPath(new URL(path, root));
const images = Object.keys(heroCutouts) as HeroCutoutImage[];
const measured = JSON.parse(readFileSync(new URL("docs/qa/MOBILE-FIX-IMAGES-OFFLINE/measurements/hero-slots.json", root), "utf8")) as
  { w: number; h: number; stands: [string, number, number][] }[];
const slotName: Record<HeroCutoutImage, string> = { "multix-5l": "multix", "ozone-15l": "ozone", "softi-500ml": "softi" };

// The previous phone/tablet measurements describe the retired composition.
function slotAt(row: typeof measured[number], image: HeroCutoutImage) {
  if (row.w >= 1024) return row.stands.find(([name]) => name === slotName[image])![1];
  const ratio = { "multix-5l": .0783, "ozone-15l": .0445, "softi-500ml": .0324 };
  return row.w * (row.w < 600 ? 2.5 : 1.5) * ratio[image];
}

/** The CSS px value `sizes` gives at a viewport width (only `(max-width: Npx)` conditions are used). */
function sizesAt(sizes: string, viewport: number): number {
  for (const entry of sizes.split(",").map((part) => part.trim())) {
    const match = /^(?:\(max-width: (\d+)px\)\s+)?([\d.]+)(vw|px)$/.exec(entry);
    if (!match) throw new Error(`Unexpected sizes entry: ${entry}`);
    const [, max, value, unit] = match;
    if (max && viewport > Number(max)) continue;
    return unit === "vw" ? (Number(value) * viewport) / 100 : Number(value);
  }
  throw new Error("sizes has no default");
}

/** The candidate a browser picks: the narrowest file at least `need` px wide, else the widest. */
const pick = (widths: readonly number[], need: number) => widths.find((width) => width >= need) ?? widths[widths.length - 1];

describe("hero cut-out files", () => {
  it.each(images)("%s: every srcset file exists, at its width, with the original's shape and transparency", async (image) => {
    const original = await sharp(file(`public/showroom/${image}.webp`)).metadata();
    for (const width of heroCutouts[image].widths) {
      const path = file(`public${heroCutoutFile(image, width)}`);
      expect(existsSync(path), heroCutoutFile(image, width)).toBe(true);
      const meta = await sharp(path).metadata();
      expect(meta.format).toBe("webp");
      expect(meta.hasAlpha, `${image}-${width} keeps transparency`).toBe(true);
      expect(meta.width).toBe(width);
      expect(Math.abs(meta.height! - (original.height! * width) / original.width!)).toBeLessThanOrEqual(1);
      expect(width).toBeLessThanOrEqual(original.width!);
    }
  });

  it.each(images)("%s: the widest file is sharp at 3x for the widest slot, or is the full original width", async (image) => {
    const original = await sharp(file(`public/showroom/${image}.webp`)).metadata();
    const widestSlot = Math.max(...measured.flatMap((row) => row.stands.filter(([name]) => name === slotName[image]).map(([, w]) => w)));
    const widths = heroCutouts[image].widths;
    expect(widths[widths.length - 1]).toBeGreaterThanOrEqual(Math.min(original.width!, widestSlot * 3));
  });
});

describe("hero cut-out sizes", () => {
  it("covers the measurements (26 widths x 3 heights, all three bottles)", () => {
    expect(measured.length).toBe(78);
    expect(new Set(measured.map((row) => row.w)).size).toBe(26);
  });

  it.each(images)("%s: sizes never asks for less than the measured slot, and never far more", (image) => {
    for (const row of measured) {
      const slot = slotAt(row, image);
      const asked = sizesAt(heroCutouts[image].sizes, row.w);
      expect(asked, `${image} at ${row.w}x${row.h}: slot ${slot}px`).toBeGreaterThanOrEqual(slot - 0.5);
      expect(asked, `${image} at ${row.w}x${row.h}: slot ${slot}px`).toBeLessThanOrEqual(slot * 1.2 + 2);
    }
  });

  it.each(images)("%s: at 1x, 2x and 3x the browser's pick covers the slot (or is the widest file)", (image) => {
    const { widths, sizes } = heroCutouts[image];
    for (const row of measured) {
      const slot = slotAt(row, image);
      for (const density of [1, 2, 3]) {
        const chosen = pick(widths, sizesAt(sizes, row.w) * density);
        expect(chosen >= slot * density || chosen === widths[widths.length - 1], `${image} ${row.w}px @${density}x`).toBe(true);
      }
    }
  });

  it("a 390 px phone at 3x downloads the small files, not the originals", () => {
    const chosen = images.map((image) => pick(heroCutouts[image].widths, sizesAt(heroCutouts[image].sizes, 390) * 3));
    expect(chosen).toEqual([240, 144, 112]);
  });
});

describe("hero markup", () => {
  it("builds a srcset of every width, with a mid-size fallback src", () => {
    const multix = heroCutoutImage("multix-5l");
    expect(multix.src).toBe("/showroom/cutouts/multix-5l-240.webp");
    expect(multix.srcSet.split(", ")).toHaveLength(heroCutouts["multix-5l"].widths.length);
    expect(multix.srcSet).toContain("/showroom/cutouts/multix-5l-737.webp 737w");
    expect(multix.sizes).toBe(heroCutouts["multix-5l"].sizes);
  });

  it("the hero stands use the sized files, not next/image on the full originals", () => {
    const source = readFileSync(new URL("src/components/home/Showroom.tsx", root), "utf8");
    expect(source).toContain("heroCutoutImage(image)");
    expect(source).toMatch(/srcSet=\{cutout\.srcSet\} sizes=\{cutout\.sizes\}/);
    expect(source).toMatch(/preload\(cutout\.src, \{ as: "image", imageSrcSet: cutout\.srcSet, imageSizes: cutout\.sizes/);
    expect(source).not.toContain("<Image src={showroomAsset(image)}");
  });
});
