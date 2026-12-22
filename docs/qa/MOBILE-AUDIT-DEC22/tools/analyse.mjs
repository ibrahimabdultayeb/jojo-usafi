/**
 * Turns gallery/manifest.json into plain tables for the design critique:
 * how much of each first screen is fixed bars, where the first product photo
 * starts, page length in screens, and the type/colour census at 390 EN.
 *
 *   node docs/qa/MOBILE-AUDIT-DEC22/tools/analyse.mjs   (writes ../evidence/measurements.md)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const m = JSON.parse(fs.readFileSync(path.resolve(here, "../gallery/manifest.json"), "utf8"));
const out = [];
const p = s => out.push(s);

p("# Measurements from the gallery captures");
p("");
p("Generated from `gallery/manifest.json` by `tools/analyse.mjs`. All numbers are CSS pixels measured in the browser at the moment of capture (first screen = on arrival, no scrolling).");
p("");
p("## 1. How much of the first screen is fixed bars");
p("");
p("Bars on arrival = the announcement bar (everything above the sticky header) + the sticky header + full-width bars fixed to the bottom (bottom dock, add-to-cart bar, checkout bar). In-page sticky elements that are not bars on arrival (the Shop filter row, the pinned Shop-by-Need stage) are excluded here and listed below.");
p("");
const pages = ["home", "shop", "category", "product", "cart", "checkout"];
const isHeader = b => b.name.includes("showroom-header");
const isBottom = (b, d) => !b.name.includes("need") && b.width >= d.width * 0.9 && b.top + b.height >= d.height - 2 && b.top > d.height / 2;
p("| Device | " + pages.join(" | ") + " |");
p("|---|" + pages.map(() => "---").join("|") + "|");
for (const d of m.devices) {
  const cells = pages.map(s => {
    const v = m.shots[`${d.id}_en_${s}`];
    if (!v?.metrics) return "–";
    const header = v.metrics.bars.find(isHeader);
    const top = header ? header.top + header.height : 0;
    const bottom = v.metrics.bars.filter(b => isBottom(b, d)).reduce((a, b) => a + b.height, 0);
    const h = top + bottom;
    return `${Math.round((h / d.height) * 100)}% (${top}+${bottom}px)`;
  });
  p(`| ${d.label} ${d.id} | ${cells.join(" | ")} |`);
}
p("");
p("Read as: share of the screen height (top bars + bottom bars in px).");
p("");
p("Bars found per page at 390×844 (name, top, height):");
p("");
for (const s of pages) {
  const v = m.shots[`390x844_en_${s}`];
  p(`- **${s}**: ` + v.metrics.bars.map(b => `${b.name} @${b.top} h${b.height} w${b.width}`).join("; "));
}
p("");
p("## 2. Where the first product photo starts, and how many are fully visible");
p("");
p("| Device | Home: first product photo top | Home: photos fully visible | Shop: first photo top | Shop: fully visible | Category: fully visible |");
p("|---|---|---|---|---|---|");
for (const d of m.devices) {
  const h = m.shots[`${d.id}_en_home`]?.metrics, s = m.shots[`${d.id}_en_shop`]?.metrics, c = m.shots[`${d.id}_en_category`]?.metrics;
  p(`| ${d.label} ${d.id} | ${h?.firstProductPhotoTop ?? "–"}px | ${h?.productPhotosFullyVisible ?? "–"} | ${s?.firstProductPhotoTop ?? "–"}px | ${s?.productPhotosFullyVisible ?? "–"} | ${c?.productPhotosFullyVisible ?? "–"} |`);
}
p("");
p("Note: on Home the first \"product photos\" are the hero pedestal cut-outs and the On-the-stand list has no photos, so the first product *card* comes much later (see section 3).");
p("");
p("## 3. Page length in screens (full page height ÷ screen height)");
p("");
const full = m.screens.filter(s => s.full).map(s => s.id);
p("| Device | " + full.join(" | ") + " |");
p("|---|" + full.map(() => "---").join("|") + "|");
for (const d of m.devices) {
  p(`| ${d.label} ${d.id} | ` + full.map(s => m.shots[`${d.id}_en_${s}`]?.screens ?? "–").join(" | ") + " |");
}
p("");
p("## 4. Type and colour census, whole page, 390×844 English");
p("");
p("Counted over every visible element that holds its own text. Format: `font size/weight` × number of elements.");
p("");
for (const s of full) {
  const c = m.shots[`390x844_en_${s}`]?.census;
  if (!c) continue;
  const sizes = new Set(c.type.map(([k]) => k.split(" ").slice(-1)[0].split("/")[0]));
  const weights = new Set(c.type.map(([k]) => k.split("/").slice(-1)[0]));
  p(`### ${s}`);
  p("");
  p(`- Font families: ${c.fonts.map(([f, n]) => `${f} ×${n}`).join(", ")}`);
  p(`- ${c.type.length} distinct family+size+weight combinations, ${sizes.size} sizes (${[...sizes].sort((a, b) => parseFloat(a) - parseFloat(b)).join(", ")}), ${weights.size} weights (${[...weights].sort().join(", ")})`);
  p(`- ${c.textColours.length} distinct text colours; top 8: ${c.textColours.slice(0, 8).map(([col, n]) => `${col} ×${n}`).join(", ")}`);
  p("");
}
const target = path.resolve(here, "../evidence/measurements.md");
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, out.join("\n") + "\n");
console.log("wrote", target);
