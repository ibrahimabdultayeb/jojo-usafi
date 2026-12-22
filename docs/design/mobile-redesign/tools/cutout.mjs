/**
 * Turns a white-background product photo into a transparent cut-out by
 * flood-filling the white that touches the edges (white areas inside the pack,
 * such as labels and caps, are kept). Used for category tiles that sit on colour.
 *
 *   node docs/design/mobile-redesign/tools/cutout.mjs EP16-A02 cut-vehicle
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../..");
const [sku, name] = process.argv.slice(2);
const src = path.join(root, "public", "products", `${sku}.webp`);
const { data, info } = await sharp(src).flatten({ background: "#fff" }).trim({ background: "#fff", threshold: 12 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
const isBg = i => data[i] > 232 && data[i + 1] > 232 && data[i + 2] > 232;
const seen = new Uint8Array(w * h);
const stack = [];
for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
while (stack.length) {
  const p = stack.pop();
  if (seen[p]) continue;
  seen[p] = 1;
  if (!isBg(p * 4)) { seen[p] = 2; continue; }
  data[p * 4 + 3] = 0;
  const x = p % w, y = (p / w) | 0;
  if (x > 0) stack.push(p - 1);
  if (x < w - 1) stack.push(p + 1);
  if (y > 0) stack.push(p - w);
  if (y < h - 1) stack.push(p + w);
}
// Soften the one-pixel edge so no white halo shows on dark tiles.
for (let p = 0; p < w * h; p++) {
  if (seen[p] !== 2) continue;
  const i = p * 4;
  const light = (data[i] + data[i + 1] + data[i + 2]) / 3;
  if (light > 200) data[i + 3] = Math.round(255 * (1 - (light - 200) / 55) * 0.85);
}
const out = path.resolve(here, "..", "assets", "s", `${name}.webp`);
await sharp(data, { raw: { width: w, height: h, channels: 4 } }).resize({ height: 360 }).webp({ quality: 82, alphaQuality: 90 }).toFile(out);
console.log("wrote", out);
