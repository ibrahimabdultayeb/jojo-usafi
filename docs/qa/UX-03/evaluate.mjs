// UX-03: turn raw.json (from measure.mjs) into the compact results.json and print a summary.
// Usage (repo root): node docs/qa/UX-03/evaluate.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = process.env.UX03_OUT ?? dirname(fileURLToPath(import.meta.url));
const raw = JSON.parse(readFileSync(join(HERE, "raw.json"), "utf8"));
const WIDTHS = [...new Set(Object.keys(raw.cases).map(key => Number(key.split("-")[1])))].sort((a,b) => a-b);
const tile = (loc, w, theme) => raw.cases[`${loc}-${w}`].tiles.find((t) => t.theme === theme);
const brief = (p) => p && { text: p.text, lines: p.lines, lineCount: p.lineCount, w: p.w, fontPx: p.fontPx, clipped: p.clipped, overlap: p.overlapsImageBox };

// A heading ending on one short word alone (≤ 6 letters) counts as awkward wrapping.
const orphan = (p) => p && p.lineCount > 1 && p.lines.at(-1).split(" ").length === 1 && p.lines.at(-1).length <= 6;
const verdict = (p, { maxCtaLines } = {}) => {
  const fails = [];
  if (!p) return { pass: false, fails: ["missing"] };
  if (p.clipped) fails.push("clipped");
  if (p.overlapsImageBox) fails.push(`text×cut-out ${p.overlapsImageBox}`);
  if (maxCtaLines && p.lineCount > maxCtaLines) fails.push(`${p.lineCount} lines`);
  if (!maxCtaLines && orphan(p)) fails.push(`orphan "${p.lines.at(-1)}"`);
  return { pass: fails.length === 0, fails };
};

const rows = [];
for (const w of WIDTHS) {
  const sw = raw.cases[`sw-${w}`], en = raw.cases[`en-${w}`];
  const pcS = tile("sw", w, "personal"), pcE = tile("en", w, "personal"), hkS = tile("sw", w, "housekeeping"), hkE = tile("en", w, "housekeeping");
  rows.push({ string: "Personal care heading", width: w, sw: brief(pcS.heading), en: brief(pcE.heading), ...verdict(pcS.heading), tileH: { sw: pcS.tileH, en: pcE.tileH } });
  rows.push({ string: "Housekeeping CTA", width: w, sw: brief(hkS.cta), en: brief(hkE.cta), ...verdict(hkS.cta, { maxCtaLines: 2 }), tileH: { sw: hkS.tileH, en: hkE.tileH } });
  const s = sw.sort, e = en.sort;
  const sortFails = [];
  if (!s) sortFails.push("missing");
  else {
    if (s.labelClipped || s.labelEllipsis) sortFails.push("label clipped");
    if (s.labelLines > 1) sortFails.push(`${s.labelLines} lines`);
    if (!s.fitsRow) sortFails.push("outside row");
    if (s.overflowX) sortFails.push("page overflow");
    const opts = sw.sortOptions ?? [];
    if (opts.some((o) => o.clipped || o.lines > 1)) sortFails.push("option clipped/wrapped");
  }
  rows.push({ string: "Sort label", width: w, sw: s && { label: s.label, triggerW: s.triggerW, labelW: s.labelW, sameRowAsFilters: s.sameRowAsFilters, filterStrip: `${s.filterStripVisibleW}/${s.filterStripScrollW}`, options: (sw.sortOptions ?? []).map((o) => `${o.text} ${o.w}px L${o.lines}${o.clipped ? " CLIP" : ""}`) },
    en: e && { label: e.label, triggerW: e.triggerW, labelW: e.labelW, sameRowAsFilters: e.sameRowAsFilters, filterStrip: `${e.filterStripVisibleW}/${e.filterStripScrollW}` }, pass: sortFails.length === 0, fails: sortFails });
}

// Every tile part at every width (any intersection anywhere, both locales) and UI-12's 1024 findings.
const allOverlaps = [];
for (const [key, c] of Object.entries(raw.cases)) for (const t of c.tiles) for (const part of ["eyebrow", "heading", "brands", "cta"]) {
  if (t[part]?.overlapsImageBox) allOverlaps.push({ key, tile: t.theme, part, box: t[part].overlapsImageBox, text: t[part].text });
}
const ui12 = [
  { finding: "EN Housekeeping CTA 16x16", now: tile("en", 1024, "housekeeping").cta.overlapsImageBox },
  { finding: "EN Personal care CTA 16x16", now: tile("en", 1024, "personal").cta.overlapsImageBox },
  { finding: "SW Housekeeping heading 13x22", now: tile("sw", 1024, "housekeeping").heading.overlapsImageBox },
  { finding: "SW Housekeeping CTA 7x16", now: tile("sw", 1024, "housekeeping").cta.overlapsImageBox },
  { finding: "SW Personal care CTA 13x16", now: tile("sw", 1024, "personal").cta.overlapsImageBox },
];
const ctaLines = Object.fromEntries(Object.entries(raw.cases).map(([k, c]) => [k, c.tiles.map((t) => `${t.theme}:${t.cta?.lineCount}`).join(" ")]));
const errors = Object.fromEntries(Object.entries(raw.cases).map(([k, c]) => [k, c.errors]).filter(([, e]) => e.length));
const overflow = Object.fromEntries(Object.entries(raw.cases).map(([k, c]) => [k, { home: c.homeOverflowX, shop: c.sort?.overflowX }]));

const acceptanceFailures = [];
for (const loc of ["en", "sw"]) for (const width of [390,430,768,900,1024,1100,1199,1280,1440,1920,3440]) {
  const key = loc + "-" + width, c = raw.cases[key];
  if (!c || c.tiles.length !== 5) { acceptanceFailures.push(key + ": incomplete tile coverage"); continue; }
  if (c.errors.length || c.homeOverflowX) acceptanceFailures.push(key + ": page errors/overflow");
  for (const t of c.tiles) {
    for (const part of ["eyebrow","heading","brands","cta"]) {
      if (!t[part] || t[part].clipped || t[part].overlapsImageBox) acceptanceFailures.push(key + " " + t.theme + "." + part + ": clipped/overlapping/missing");
    }
    if (t.cta?.lineCount > 2) acceptanceFailures.push(key + " " + t.theme + ": CTA exceeds two lines");
    if (t.theme === "personal" && t.heading?.lineCount > 3) acceptanceFailures.push(key + ": Personal care exceeds three lines");
    if ((width === 390 || width === 430) && !t.arrowOnLastLine) acceptanceFailures.push(key + " " + t.theme + ": detached arrow");
  }
}
const results = { acceptanceFailures, task: "UX-03", server: raw.base + " next start (production), CSP enforced", capturedAt: raw.capturedAt, rows, allTileOverlaps: allOverlaps, ui12At1024: ui12, ctaLines, overflow, errors, images: raw.images };
writeFileSync(join(HERE, "results.json"), JSON.stringify(results, null, 1));
for (const r of rows) console.log(`${r.string.padEnd(22)} ${String(r.width).padEnd(5)} ${r.pass ? "PASS" : "FAIL " + r.fails.join("; ")}`);
console.log("overlaps:", allOverlaps.map((o) => `${o.key} ${o.tile}.${o.part} ${o.box}`).join(" | ") || "none");
console.log("UI-12 @1024:", ui12.map((u) => `${u.finding} -> ${u.now ?? "none"}`).join(" | "));
console.log("errors:", Object.keys(errors).length ? JSON.stringify(errors) : "none", "| overflow:", JSON.stringify(overflow));

console.log("UI-13 acceptance:", acceptanceFailures.length ? acceptanceFailures : "PASS — 22 cases / 440 tile parts");
if (acceptanceFailures.length) process.exitCode = 1;
