// Groups raw.json findings by page and kind, collapsing repeats across widths/locales.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const raw = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "raw.json"), "utf8"));
const kinds = ["docOverflowX", "pokesOut", "clipped", "smallTargets", "distorted", "textOverImage"];
const agg = new Map();
const add = (page, kind, item, key) => { const k = `${page}|${kind}|${item}`; const a = agg.get(k) ?? { page, kind, item, at: [] }; a.at.push(key); agg.set(k, a); };
for (const c of raw.cases) {
  const key = `${c.loc}-${c.w}`;
  if (c.fatal) add(c.page, "FATAL", c.fatal, key);
  if (c.errors?.length) add(c.page, "errors", c.errors[0], key);
  if (c.docOverflowX) add(c.page, "docOverflowX", "page scrolls sideways", key);
  for (const k of kinds.slice(1)) for (const it of c[k] ?? []) add(c.page, k, it.replace(/\d+x\d+$/, (m) => m), key);
  if (c.fixedHeightPct > 22) add(c.page, "stickyCover", `${c.fixedHeightPct}% of viewport`, key);
  if (c.focus?.some((f) => !f.ring && f.onscreen)) add(c.page, "noFocusRing", c.focus.filter((f) => !f.ring && f.onscreen).map((f) => f.el).join(" ; "), key);
  if (c.h1Count !== 1 && c.page !== "language-gate") add(c.page, "h1Count", String(c.h1Count), key);
}
const rows = [...agg.values()].sort((a, b) => a.page.localeCompare(b.page) || a.kind.localeCompare(b.kind));
for (const r of rows) { const ws = [...new Set(r.at)]; console.log(`${r.page} | ${r.kind} | ${r.item.slice(0, 110)} | ${ws.length > 8 ? ws.length + " cases: " + ws.slice(0, 5).join(",") + "…" : ws.join(",")}`); }
console.log("\nTYPE/BUTTON (home, 390 vs 1440, en):");
for (const c of raw.cases.filter((x) => x.page === "home" && x.loc === "en" && [390, 1440].includes(x.w))) console.log(c.w, JSON.stringify(c.type), c.buttons.join(" "));
