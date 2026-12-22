#!/usr/bin/env node
/**
 * Sized copies of the three Home hero cut-outs (MOBILE-REDESIGN-PLAN item 18, audit H15).
 *
 *   node scripts/build-hero-cutouts.mjs
 *
 * The approved originals in public/showroom/ are kept as they are (FeaturedShelf, the
 * recovery page and the cut-out mapping still point at them). This writes transparent
 * WebP copies at the widths listed in src/components/home/hero-cutouts.ts to
 * public/showroom/hero/<image>-<width>.webp, so the hero can offer the browser a srcset:
 * a phone downloads a file sized for its slot at its pixel density instead of the
 * 726 KB lossless Multix original.
 *
 * Image optimisation in next.config.ts is deliberately off (hosting cost), so these are
 * plain static files. Re-run after replacing an original; the unit test
 * src/components/home/hero-cutouts.test.ts fails if a file is missing or the wrong size.
 */
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.join(root, "public", "showroom");
const TARGET = path.join(SOURCE, "hero");

// Read the width ladder from the TypeScript module the hero uses, so the two cannot drift.
const ladderSource = readFileSync(path.join(root, "src", "components", "home", "hero-cutouts.ts"), "utf8");
const ladders = [...ladderSource.matchAll(/"([\w-]+)":\s*\{\s*widths:\s*\[([\d,\s]+)\]/g)]
  .map(([, image, list]) => ({ image, widths: list.split(",").map(Number) }));
if (ladders.length !== 3) throw new Error(`Expected 3 hero cut-outs in hero-cutouts.ts, found ${ladders.length}`);

mkdirSync(TARGET, { recursive: true });
for (const { image, widths } of ladders) {
  const original = sharp(path.join(SOURCE, `${image}.webp`));
  const meta = await original.metadata();
  if (!meta.hasAlpha) throw new Error(`${image}.webp has no transparency`);
  for (const width of widths) {
    if (width > meta.width) throw new Error(`${image}: ${width}px is wider than the ${meta.width}px original`);
    const out = path.join(TARGET, `${image}-${width}.webp`);
    // Lanczos resize on premultiplied alpha (sharp's default), lossy colour, lossless-quality alpha
    // so the pack's edge against the pedestal stays clean.
    const info = await sharp(path.join(SOURCE, `${image}.webp`))
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82, alphaQuality: 100, effort: 6, smartSubsample: true })
      .toFile(out);
    console.log(`${path.relative(root, out)}  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(1)} KB`);
  }
}
