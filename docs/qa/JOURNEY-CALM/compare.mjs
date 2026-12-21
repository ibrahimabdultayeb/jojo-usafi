// JOURNEY-CALM: compares before.json with after.json (written by shots.mjs) and writes
// compare.json, the numbers quoted in REPORT.md. Reads files only; no browser, no database.
//
//   node docs/qa/JOURNEY-CALM/compare.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const read = name => JSON.parse(readFileSync(join(here, name + ".json"), "utf8"));
const before = read("before"), after = read("after");
const words = text => text.split(/\s+/).filter(Boolean).length;
const visible = section => section.paragraphs.reduce((sum, p) => sum + words(p), 0);
const KEYS = ["filters", "coverage", "sources", "devices", "tagged", "share", "funnel", "exits", "abandoned",
  "pages", "searches", "misses", "products", "categories", "buyers", "filtersWithDevice"];

// 1. Words a reader sees without opening anything, per section, and the rules now folded away.
const wordsTable = {};
for (const page of Object.keys(after.sections)) {
  wordsTable[page] = {};
  for (const key of KEYS) {
    const b = before.sections[page]?.[key], a = after.sections[page]?.[key];
    if (!b || !a) continue;
    const row = { before: visible(b), after: visible(a), lead: a.lead,
      folded: a.disclosures.flatMap(d => d.rules), toggle: a.disclosures[0]?.label ?? null };
    if (row.before !== row.after || row.folded.length) wordsTable[page][key] = row;
  }
}

// 2. Layout, per role, language, width and section.
const id = row => `${row.who}-${row.lang}-${row.width} ${row.key}`;
const was = new Map(before.layout.map(row => [id(row), row]));
const problems = [], unchanged = [], leads = [], toggles = [], heights = {};
for (const row of after.layout) {
  const old = was.get(id(row));
  const where = id(row);
  // A finding the old build already had in the same place (e.g. a screen-reader-only label
  // measured under the number beside it) is kept apart from anything this change introduced.
  const fresh = (list, oldList = []) => list.filter(x => !oldList.includes(x));
  const found = { overlaps: fresh(row.overlaps, old?.overlaps), outside: fresh(row.outside, old?.outside) };
  if (found.overlaps.length) problems.push({ where, overlaps: found.overlaps });
  if (found.outside.length) problems.push({ where, outside: found.outside });
  if (row.overlaps.length + row.outside.length > found.overlaps.length + found.outside.length)
    unchanged.push({ where, overlaps: row.overlaps.filter(x => old.overlaps.includes(x)), outside: row.outside.filter(x => old.outside.includes(x)) });
  if (row.sideScroll) problems.push({ where, problem: "the card scrolls sideways" });
  if (row.pageSideScroll) problems.push({ where, problem: "the page scrolls sideways" });
  if (row.lead) leads.push({ where, words: row.lead.words, lines: row.lead.lines,
    left: row.key.startsWith("filters") ? null : row.lead.left });
  if (row.toggleLeft != null) toggles.push({ where, left: row.toggleLeft, height: row.toggleHeight });
  if (old && !row.key.startsWith("filters (")) {
    const page = `${row.who}-${row.lang}-${row.width}`;
    heights[page] ??= { before: 0, after: 0, sections: {} };
    heights[page].before += old.height; heights[page].after += row.height;
    if (old.height !== row.height) heights[page].sections[row.key] = [old.height, row.height];
  }
}
// The filter card has no heading; its line starts on the card's own edge like the dropdowns.
const misaligned = [...leads.filter(l => l.left !== null && Math.abs(l.left) > 0.5),
  ...toggles.filter(t => Math.abs(t.left) > 0.5)];
const small = toggles.filter(t => t.height < 44);
const longLeads = leads.filter(l => l.lines > 2);
const summary = {
  passed: before.passed && after.passed && before.cleanedUp && after.cleanedUp,
  pageErrors: { before: before.pageErrors.length, after: after.pageErrors.length },
  rows: { before: before.layout.length, after: after.layout.length },
  problems: problems.length, unchangedFromBefore: unchanged.length, misaligned: misaligned.length, smallToggles: small.length,
  leadsOverTwoLines: longLeads.length,
  leadLines: Object.fromEntries([390, 1440, 2560].map(w => [w,
    Math.max(...leads.filter(l => l.where.includes(`-${w} `)).map(l => l.lines))])),
  totalHeight: Object.fromEntries(Object.entries(heights).map(([page, h]) => [page, [h.before, h.after]])),
};
writeFileSync(join(here, "compare.json"), JSON.stringify({ summary, words: wordsTable, heights, leads, toggles,
  problems, unchanged, misaligned, small, longLeads }, null, 2) + "\n");

console.log(JSON.stringify(summary, null, 2));
for (const page of ["owner-en", "owner-sw"]) {
  console.log(`\n${page}: visible words per section (before -> after)`);
  for (const [key, row] of Object.entries(wordsTable[page])) console.log(`  ${key.padEnd(18)} ${row.before} -> ${row.after}  (${row.folded.length} rules folded)`);
}
