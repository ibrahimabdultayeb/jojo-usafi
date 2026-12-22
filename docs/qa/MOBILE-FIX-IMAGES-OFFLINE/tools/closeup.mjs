// Side-by-side close-up of the three bottles, before | after, from the comparison screenshots.
//   node closeup.mjs 390x844@3x 1920x1080@1x ...
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const OUT = new URL("../", import.meta.url);
const path = p => fileURLToPath(new URL(p, OUT));
const boxes = JSON.parse(readFileSync(new URL("measurements/hero-boxes-before.json", OUT), "utf8"));
for (const key of process.argv.slice(2)) {
  const dpr = Number(/@(\d)x/.exec(key)[1]);
  const stands = boxes[key];
  // One region covering all three bottles and their pedestals.
  const x0 = Math.min(...stands.map(s => s.link[0])) - 12, y0 = Math.min(...stands.map(s => s.link[1])) - 8;
  const x1 = Math.max(...stands.map(s => s.link[0] + s.link[2] * 1.4)) + 12, y1 = Math.max(...stands.map(s => s.link[1] + s.link[3] * 1.12)) + 8;
  const meta = await sharp(path(`before/compare/hero-${key}.png`)).metadata();
  const left = Math.max(0, Math.floor(x0 * dpr)), top = Math.max(0, Math.floor(y0 * dpr));
  const region = { left, top, width: Math.min(meta.width - left, Math.ceil((x1 - x0) * dpr)), height: Math.min(meta.height - top, Math.ceil((y1 - y0) * dpr)) };
  const scale = Math.max(1, Math.round(600 / region.height));
  const crop = async phase => sharp(path(`${phase}/compare/hero-${key}.png`)).extract(region)
    .resize({ width: region.width * scale, kernel: "nearest" }).png().toBuffer();
  const [b, a] = [await crop("before"), await crop("after")];
  const w = region.width * scale, h = region.height * scale;
  await sharp({ create: { width: w * 2 + 16, height: h, channels: 4, background: "#ffffff" } })
    .composite([{ input: b, left: 0, top: 0 }, { input: a, left: w + 16, top: 0 }])
    .png().toFile(path(`after/closeup-before-vs-after-${key}.png`));
  console.log(key, "region", JSON.stringify(region), "x" + scale);
}
