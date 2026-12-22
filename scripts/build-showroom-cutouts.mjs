#!/usr/bin/env node
/**
 * Sized copies of the approved showroom product cut-outs (audit H15 and its follow-up):
 * the Home hero, the Home featured shelf and the error / 404 recovery tiles.
 *
 *   node scripts/build-showroom-cutouts.mjs
 *
 * The approved originals in public/showroom/ are kept as they are (the cut-out mapping
 * in docs/qa/CONTENT-02/cutout-mapping.md still points at them). This writes transparent
 * WebP copies at the widths listed in src/components/home/cutout-files.ts to
 * public/showroom/cutouts/<image>-<width>.webp, so each place can offer the browser a
 * srcset: a phone downloads a file sized for the slot at its pixel density instead of
 * the original (726 KB lossless for Multix).
 *
 * Image optimisation in next.config.ts is deliberately off (hosting cost), so these are
 * plain static files. Re-run after replacing an original; the unit tests in
 * src/components/home/cutout-files.test.ts fail if a file is missing or the wrong size.
 */
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.join(root, "public", "showroom");
const TARGET = path.join(SOURCE, "cutouts");

// Read the width ladders from the TypeScript module the storefront uses, so the two cannot drift.
const ladderSource = readFileSync(path.join(root, "src", "components", "home", "cutout-files.ts"), "utf8");
const block = /export const cutoutWidths = \{([\s\S]*?)\} as const;/.exec(ladderSource)?.[1] ?? "";
const ladders = [...block.matchAll(/"([\w-]+)":\s*\[([\d,\s]+)\]/g)]
  .map(([, image, list]) => ({ image, widths: list.split(",").map(Number) }));
if (ladders.length !== 6) throw new Error(`Expected 6 cut-outs in cutout-files.ts, found ${ladders.length}`);

mkdirSync(TARGET, { recursive: true });
for (const { image, widths } of ladders) {
  const meta = await sharp(path.join(SOURCE, `${image}.webp`)).metadata();
  if (!meta.hasAlpha) throw new Error(`${image}.webp has no transparency`);
  for (const width of widths) {
    if (width > meta.width) throw new Error(`${image}: ${width}px is wider than the ${meta.width}px original`);
    const out = path.join(TARGET, `${image}-${width}.webp`);
    // Lanczos resize on premultiplied alpha (sharp's default), lossy colour, lossless-quality alpha
    // so the pack's edge against its background stays clean.
    const info = await sharp(path.join(SOURCE, `${image}.webp`))
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82, alphaQuality: 100, effort: 6, smartSubsample: true })
      .toFile(out);
    console.log(`${path.relative(root, out)}  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(1)} KB`);
  }
}
