/**
 * Measure the approved, white-padded originals once, without making any new photos.
 * Run node scripts/build-card-frames.mjs after replacing the source catalogue.
 * New admin uploads have their own paths and always use the entire frame.
 */
import { readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const folder = new URL("../public/products/", import.meta.url);
const output = new URL("../src/components/product/card-frames.json", import.meta.url);
const lines = [];
for (const file of (await readdir(folder)).sort()) {
  if (!file.endsWith(".webp")) continue;
  const source = sharp(fileURLToPath(new URL(file, folder)));
  const { width, height } = await source.metadata();
  const { info } = await source.flatten({ background: "white" })
    .trim({ background: "white", threshold: 8 }).raw().toBuffer({ resolveWithObject: true });
  // Source size, followed by the bounding box in source pixels.
  const frame = [width, height, -info.trimOffsetLeft, -info.trimOffsetTop, info.width, info.height];
  lines.push(`  ${JSON.stringify(file.slice(0, -5))}: ${JSON.stringify(frame)}`);
}
await writeFile(output, "{\n" + lines.join(",\n") + "\n}\n");
console.log(`Measured ${lines.length} approved photos.`);
