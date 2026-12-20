// node docs/qa/ADM-MOTION-G3/compare.mjs <dirA> <dirB> <out.json> — zero tolerance, every RGB pixel, no masking.
import sharp from "sharp";
import { readdirSync, writeFileSync } from "node:fs";
const [a, b, outFile] = process.argv.slice(2);
const load = (d, f) => sharp(`${d}/${f}`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const rows = [];
let total = 0;
for (const file of readdirSync(a).filter((f) => f.endsWith(".png")).sort()) {
  const x = await load(a, file), y = await load(b, file);
  const screen = file.replace(/\.png$/, "");
  if (x.info.width !== y.info.width || x.info.height !== y.info.height) {
    rows.push({ screen, result: `size ${x.info.width}x${x.info.height} vs ${y.info.width}x${y.info.height}` }); total++; continue;
  }
  let diff = 0, box = [1e9, 1e9, -1, -1];
  for (let i = 0; i < x.data.length; i += 3) {
    if (x.data[i] === y.data[i] && x.data[i + 1] === y.data[i + 1] && x.data[i + 2] === y.data[i + 2]) continue;
    diff++;
    const p = i / 3, px = p % x.info.width, py = Math.floor(p / x.info.width);
    box = [Math.min(box[0], px), Math.min(box[1], py), Math.max(box[2], px), Math.max(box[3], py)];
  }
  total += diff;
  rows.push({ screen, size: `${x.info.width}x${x.info.height}`, result: diff, box: diff ? `x ${box[0]}-${box[2]}, y ${box[1]}-${box[3]}` : "" });
}
for (const r of rows) console.log(r.screen.padEnd(32), String(r.result).padStart(6), r.size ?? "", r.box ?? "");
console.log("TOTAL differing pixels", total);
if (outFile) writeFileSync(outFile, JSON.stringify({ a, b, total, rows }, null, 1));
