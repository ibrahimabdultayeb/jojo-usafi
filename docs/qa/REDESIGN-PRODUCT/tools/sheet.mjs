// Review sheets: every size of one product and language side by side, scaled to one height.
// Usage: node sheet.mjs <shots-subfolder> <out-folder> [height]
import sharp from "sharp";
import { mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const [sub = "final", outDir = "sheets", H = "560"] = process.argv.slice(2);
const src = path.resolve(here, "../shots", sub);
const out = path.resolve(here, "..", outDir);
mkdirSync(out, { recursive: true });
const order = ["320x568", "360x800", "390x844", "430x932", "844x390", "768x1024", "820x1180", "1023x768"];
const files = readdirSync(src).filter(f => /-(en|sw)-\d+x\d+\.png$/.test(f));
const groups = new Map();
for (const f of files) {
  const [, key, size] = /^(.*-(?:en|sw))-(\d+x\d+)\.png$/.exec(f);
  groups.set(key, [...(groups.get(key) ?? []), { f, size }]);
}
const height = Number(H), gap = 12, head = 24;
for (const [key, list] of groups) {
  list.sort((a, b) => order.indexOf(a.size) - order.indexOf(b.size));
  const tiles = await Promise.all(list.map(async ({ f }) => sharp(path.join(src, f)).resize({ height }).png().toBuffer({ resolveWithObject: true })));
  const width = tiles.reduce((s, t) => s + t.info.width + gap, 0);
  let x = 0;
  const parts = [];
  tiles.forEach((t, i) => {
    parts.push({ input: Buffer.from(`<svg width="${t.info.width}" height="${head}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#0a1b3d"/><text x="6" y="17" font-family="Arial" font-size="13" font-weight="700" fill="#fff">${list[i].size}</text></svg>`), left: x, top: 0 });
    parts.push({ input: t.data, left: x, top: head });
    x += t.info.width + gap;
  });
  await sharp({ create: { width, height: height + head, channels: 3, background: "#ffffff" } }).composite(parts).png().toFile(path.join(out, `sheet-${key}.png`));
}
console.log(`${groups.size} sheets -> ${out}`);
