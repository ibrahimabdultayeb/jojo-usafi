// Before/after for the hero: positions (CSS px), pixels (inside each bottle's area incl. its
// pedestal shadow, and the whole frame), plus the 4G numbers recomputed for the three cut-outs only.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const OUT = new URL("../", import.meta.url);
const read = p => JSON.parse(readFileSync(new URL(p, OUT), "utf8"));
const before = read("measurements/hero-boxes-before.json");
const after = read("measurements/hero-boxes-after.json");
const runsBefore = read("measurements/hero-before.json");
const runsAfter = read("measurements/hero-after.json");
const cutout = /\/showroom\/(hero\/)?(multix-5l|ozone-15l|softi-500ml)[-.]/;

async function raw(file, region) {
  const img = sharp(fileURLToPath(new URL(file, OUT)));
  const { data, info } = await (region ? img.extract(region) : img).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, info };
}
function diff(a, b) {
  let sum = 0, changed = 0;
  for (let i = 0; i < a.length; i += 4) {
    const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
    sum += d; if (d > 24) changed++;
  }
  const px = a.length / 4;
  return { meanDiff: +(sum / px).toFixed(2), changedPct: +((changed / px) * 100).toFixed(2) };
}

const rows = [];
for (const key of Object.keys(before)) {
  const dpr = Number(/@(\d)x/.exec(key)[1]);
  const frame = `compare/hero-${key}.png`;
  const whole = diff((await raw(`before/${frame}`)).data, (await raw(`after/${frame}`)).data);
  const meta = await sharp(fileURLToPath(new URL(`before/${frame}`, OUT))).metadata();
  const stands = [];
  for (const b of before[key]) {
    const a = after[key].find(s => s.name === b.name);
    const moved = Math.max(...b.link.map((v, i) => Math.abs(v - a.link[i])), ...b.img.map((v, i) => Math.abs(v - a.img[i])));
    // Bottle area plus its pedestal shadow (the ::before ellipse reaches 28% past the right edge).
    const [x, y, w, h] = b.link;
    const left = Math.max(0, Math.floor((x - w * 0.1) * dpr)), top = Math.max(0, Math.floor((y - h * 0.05) * dpr));
    const width = Math.min(meta.width - left, Math.ceil(w * 1.45 * dpr)), height = Math.min(meta.height - top, Math.ceil(h * 1.12 * dpr));
    const visible = width > 4 && height > 4 && y + h > 0 && y < meta.height / dpr;
    const px = visible ? diff((await raw(`before/${frame}`, { left, top, width, height })).data, (await raw(`after/${frame}`, { left, top, width, height })).data) : null;
    stands.push({ name: b.name, movedPx: +moved.toFixed(2), slotCss: [Math.round(b.img[2]), Math.round(b.img[3])], fileBefore: b.src.split("/").pop(), fileAfter: a.src.split("/").pop(), naturalAfter: a.natural, pixels: px });
  }
  const only = run => run.files.filter(f => cutout.test(f.url));
  const sumKb = run => +only(run).reduce((s, f) => s + f.kb, 0).toFixed(1);
  const finish = run => Math.max(...only(run).map(f => f.finishMs));
  const med = a => [...a].sort((p, q) => p - q)[1];
  rows.push({
    key,
    bytesKB: { before: sumKb(runsBefore[key].runs[0]), after: sumKb(runsAfter[key].runs[0]) },
    downloadsFinishMs: { before: med(runsBefore[key].runs.map(finish)), after: med(runsAfter[key].runs.map(finish)) },
    allThreeCompleteMs: { before: runsBefore[key].medianBottlesCompleteMs, after: runsAfter[key].medianBottlesCompleteMs },
    pageKB: { before: runsBefore[key].pageKB, after: runsAfter[key].pageKB },
    wholeFrame: whole, stands,
  });
}
writeFileSync(new URL("measurements/hero-compare.json", OUT), JSON.stringify(rows, null, 1));
for (const r of rows) {
  console.log(`${r.key.padEnd(13)} bottles ${r.bytesKB.before}KB -> ${r.bytesKB.after}KB | downloads done ${r.downloadsFinishMs.before} -> ${r.downloadsFinishMs.after} ms | all three complete ${r.allThreeCompleteMs.before} -> ${r.allThreeCompleteMs.after} ms | page ${r.pageKB.before} -> ${r.pageKB.after} KB | frame diff ${r.wholeFrame.meanDiff}/${r.wholeFrame.changedPct}%`);
  for (const s of r.stands) console.log(`    ${s.name.padEnd(7)} moved ${s.movedPx}px  slot ${s.slotCss.join("x")}  ${s.fileBefore} -> ${s.fileAfter} (${s.naturalAfter.join("x")})  pixels ${s.pixels ? s.pixels.meanDiff + " mean, " + s.pixels.changedPct + "% changed" : "off-screen"}`);
}
