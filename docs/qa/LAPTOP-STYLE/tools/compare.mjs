// Compare two folders of pictures taken by inventory.mjs (before and after), pixel by pixel.
// A pixel differs when any channel moves by more than 24 of 255 (JPEG noise stays below that).
// Writes compare.json and, for any picture with differences, a copy with the changed pixels in red.
//   node docs/qa/LAPTOP-STYLE/tools/compare.mjs <before>/pictures <after>/pictures <out-dir>
import sharp from "sharp";
import { mkdirSync, readdirSync, writeFileSync, existsSync } from "node:fs";
const [before, after, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const rows = [];
for (const name of readdirSync(before).filter(f => f.endsWith(".jpg")).sort()) {
  if (!existsSync(`${after}/${name}`)) { rows.push({ name, result: "missing after" }); continue; }
  const [a, b] = await Promise.all([before, after].map(d => sharp(`${d}/${name}`).removeAlpha().raw().toBuffer({ resolveWithObject: true })));
  if (a.info.width !== b.info.width || a.info.height !== b.info.height) {
    rows.push({ name, result: `size changed ${a.info.width}x${a.info.height} -> ${b.info.width}x${b.info.height}` });
    continue;
  }
  let diff = 0;
  const mark = Buffer.from(b.data);
  for (let i = 0; i < a.data.length; i += 3) {
    if (Math.abs(a.data[i] - b.data[i]) > 24 || Math.abs(a.data[i + 1] - b.data[i + 1]) > 24 || Math.abs(a.data[i + 2] - b.data[i + 2]) > 24) {
      diff++; mark[i] = 255; mark[i + 1] = 0; mark[i + 2] = 0;
    }
  }
  rows.push({ name, size: `${a.info.width}x${a.info.height}`, differentPixels: diff, share: +(diff / (a.data.length / 3) * 100).toFixed(4) });
  if (diff) await sharp(mark, { raw: { width: b.info.width, height: b.info.height, channels: 3 } }).jpeg({ quality: 70 }).toFile(`${out}/diff-${name}`);
}
writeFileSync(`${out}/compare.json`, JSON.stringify(rows, null, 1));
const same = rows.filter(r => r.differentPixels === 0).length;
console.log(`${rows.length} pictures: ${same} identical, ${rows.length - same} with differences`);
for (const r of rows.filter(r => r.differentPixels !== 0)) console.log(`  ${r.name}: ${r.result ?? `${r.differentPixels} pixels (${r.share}%)`}`);
