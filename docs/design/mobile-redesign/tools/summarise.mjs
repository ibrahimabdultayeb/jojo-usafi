/**
 * Summarises check.mjs output: groups problems by kind and hides the known
 * harmless cases (controls half-scrolled out of a swipe row or a sheet's
 * scroll area, which are clipped by design).
 *
 *   node docs/design/mobile-redesign/tools/summarise.mjs [outDir]
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = process.argv[2] || path.join(os.tmpdir(), "jojo-mock");
const { report } = JSON.parse(fs.readFileSync(path.join(dir, "report.json"), "utf8"));
const harmlessSmall = s => /\b\d{1,2}x(44|136|1\d\d)\b/.test(s) && /pill|pc-photo|chip/.test(s) || /Show All Brands|Onyesha Chapa Zote/.test(s) && /x3\d$/.test(s) || /(Decrease|Increase|Punguza|Ongeza) .*44x\d\d$/.test(s);
const groups = {};
for (const r of report) {
  const add = (kind, items) => items.forEach(i => { (groups[kind] ||= new Map()); const k = i.replace(/\d+x\d+\)?$/, "").trim(); const g = groups[kind].get(k) || []; g.push(`${r.size} ${r.lang} ${r.screen}`); groups[kind].set(k, g); });
  if (r.overflowX > 0) add("sideways scroll", [`${r.overflowX}px`]);
  add("off screen", r.offscreen);
  add("clipped text", r.clipped);
  add("overlap", r.overlaps);
  add("small target", r.small.filter(s => !harmlessSmall(s)));
  add("page error", r.errors);
}
for (const [kind, m] of Object.entries(groups)) {
  if (!m.size) continue;
  console.log(`\n== ${kind} ==`);
  for (const [k, where] of m) console.log(`${k}\n    ${where.length}× e.g. ${where.slice(0, 4).join(", ")}`);
}
const firsts = report.filter(r => r.firstBuy && ["home", "shop"].includes(r.screen)).map(r => `${r.size} ${r.lang} ${r.screen} buy-bottom ${r.firstBuy.bottom} / dock ${r.firstBuy.dockTop} ${r.firstBuy.clear ? "ok" : "UNDER BAR"}`);
console.log("\n== first buy row on arrival ==\n" + firsts.join("\n"));
