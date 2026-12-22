// Before/after for the featured shelf and the recovery tiles: bytes, positions (CSS px),
// pixel difference of the shots, and side-by-side close-ups (before left, after right).
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const OUT = new URL("../", import.meta.url);
const file = p => fileURLToPath(new URL(p, OUT));
const before = JSON.parse(readFileSync(file("measurements/cutouts-before.json"), "utf8"));
const after = JSON.parse(readFileSync(file("measurements/cutouts-after.json"), "utf8"));

async function pixels(name) {
  const [a, b] = await Promise.all(["before", "after"].map(p => sharp(file(`${p}/cutouts/${name}`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })));
  if (a.info.width !== b.info.width || a.info.height !== b.info.height) return { sizeChanged: [a.info.width, a.info.height, b.info.width, b.info.height] };
  let sum = 0, changed = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    const d = Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2]));
    sum += d; if (d > 24) changed++;
  }
  const px = a.data.length / 4;
  return { meanDiff: +(sum / px).toFixed(2), changedPct: +((changed / px) * 100).toFixed(2) };
}
async function sideBySide(name, out) {
  const [a, b] = await Promise.all(["before", "after"].map(p => sharp(file(`${p}/cutouts/${name}`)).png().toBuffer({ resolveWithObject: true })));
  const w = a.info.width, h = a.info.height;
  await sharp({ create: { width: w * 2 + 16, height: h, channels: 4, background: "#ffffff" } })
    .composite([{ input: a.data, left: 0, top: 0 }, { input: b.data, left: w + 16, top: 0 }])
    .webp({ quality: 88 }).toFile(file(`after/${out}`));
}
const moved = (x, y) => Math.max(...x.images.flatMap((img, i) => img.box.map((v, j) => Math.abs(v - y.images[i].box[j]))));

const rows = [];
for (const key of Object.keys(before)) {
  const b = before[key], a = after[key];
  const shots = { shelfStart: `shelf-start-${key}.png`, shelfEnd: `shelf-end-${key}.png`, tiles: `tiles-${key}.png` };
  const diff = {};
  for (const [label, name] of Object.entries(shots)) {
    diff[label] = await pixels(name);
    await sideBySide(name, `closeup-${name.replace(".png", "")}.webp`);
  }
  rows.push({
    key,
    shelf: { kbBefore: b.home.placeKB, kbAfter: a.home.placeKB, filesAfter: a.home.images.map(i => i.src.split("/").pop()), movedPx: +moved(b.home, a.home).toFixed(2), lazy: a.home.images.every(i => i.loading === "lazy") },
    homeCutoutsKB: { before: b.home.allCutoutKB, after: a.home.allCutoutKB },
    tiles: { kbBefore: b["404"].placeKB, kbAfter: a["404"].placeKB, filesAfter: a["404"].images.map(i => i.src.split("/").pop()), movedPx: +moved(b["404"], a["404"]).toFixed(2), lazy: a["404"].images.every(i => i.loading === "lazy") },
    drawnAfter: { shelf: a.home.images.map(i => `${i.name} ${i.drawn[0]}`), tiles: a["404"].images.map(i => `${i.name} ${i.drawn[0]}`) },
    surfexPosterSlot: a.home.surfexPosterSlot ?? null,
    pixels: diff,
    errors: [...a.home.errors, ...a["404"].errors],
  });
}
writeFileSync(file("measurements/cutouts-compare.json"), JSON.stringify(rows, null, 1));
for (const r of rows) {
  console.log(`${r.key}: shelf ${r.shelf.kbBefore} -> ${r.shelf.kbAfter} KB, moved ${r.shelf.movedPx}px, lazy ${r.shelf.lazy} | Home cut-outs ${r.homeCutoutsKB.before} -> ${r.homeCutoutsKB.after} KB | tiles ${r.tiles.kbBefore} -> ${r.tiles.kbAfter} KB, moved ${r.tiles.movedPx}px, lazy ${r.tiles.lazy}`);
  console.log(`   pixels ${JSON.stringify(r.pixels)} | surfex poster slot ${JSON.stringify(r.surfexPosterSlot)} | errors ${r.errors.length}`);
}
