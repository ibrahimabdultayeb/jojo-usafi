// Before | after pictures for the report: the same crop of a screen, around its main buttons and
// prices (positions from the after inventory), side by side, before on the left.
//   node docs/qa/LAPTOP-STYLE/tools/pairs.mjs <before-dir> <after-dir> <out-dir> <tag> <screen> [<screen> ...]
//   tag example: chromium-1440x900-en
import sharp from "sharp";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
const [beforeDir, afterDir, out, tag, ...screens] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const [browser, size, lang] = tag.split("-");
const inv = JSON.parse(readFileSync(`${afterDir}/inventory.json`, "utf8")).results;
for (const screen of screens) {
  const name = `${screen}-${tag}.jpg`;
  if (!existsSync(`${beforeDir}/pictures/${name}`) || !existsSync(`${afterDir}/pictures/${name}`)) { console.log(`skip ${name}`); continue; }
  const r = inv.find(x => x.screen === screen && x.browser === browser && x.size === size && x.lang === lang);
  const ys = [...(r?.buttons ?? []).filter(b => /storefront-action|main-action|sold-out/.test(b.cls) || /Add To Cart|View Cart|Weka|Ona Kikapu/.test(b.label)).map(b => b.y), ...(r?.prices ?? []).map(p => p.y)];
  const [a, b] = await Promise.all([beforeDir, afterDir].map(d => sharp(`${d}/pictures/${name}`).metadata()));
  const height = Math.min(a.height, b.height);
  const popup = height <= 1100; // pop-ups were taken as one screen
  const top = popup || !ys.length ? 0 : Math.max(0, Math.min(...ys) - 140);
  const h = popup ? height : Math.min(height - top, Math.max(560, Math.min(860, Math.max(...ys) - top + 200)));
  const crop = d => sharp(`${d}/pictures/${name}`).extract({ left: 0, top, width: Math.min(a.width, b.width), height: h }).toBuffer();
  const [ca, cb] = await Promise.all([crop(beforeDir), crop(afterDir)]);
  const w = Math.min(a.width, b.width);
  // Join first, then shrink (sharp resizes before compositing within one pipeline).
  const joined = await sharp({ create: { width: w * 2 + 12, height: h, channels: 3, background: "#0a1b3d" } })
    .composite([{ input: ca, left: 0, top: 0 }, { input: cb, left: w + 12, top: 0 }]).png().toBuffer();
  await sharp(joined).resize({ width: Math.min(1800, w * 2 + 12) }).jpeg({ quality: 72 }).toFile(`${out}/${screen}-${tag}.jpg`);
  console.log(`${out}/${screen}-${tag}.jpg (rows ${top}–${top + h})`);
}
