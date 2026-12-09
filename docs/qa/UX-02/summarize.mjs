// Prints the UX-02 measurements that review.md cites. Usage: node docs/qa/UX-02/summarize.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const m = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "measurements.json"), "utf8"));
const cut = (s, n = 26) => (s ?? "").length > n ? s.slice(0, n) + "…" : s ?? "";
for (const k of ["sw-390", "en-390", "sw-768", "en-768", "sw-1440", "en-1440"]) {
  const p = m.pages[k]; if (!p) continue;
  console.log(`== ${k}${p.measurementOnly ? " (measurement only)" : ""} errors=${(p.errors ?? []).length}+${(p.extraErrors ?? []).length}`);
  const a = p.announcement;
  if (a) console.log(`  BAR h=${a.barH} content=${a.contentH} clippedV=${a.clippedVertically} | ` + a.items.map((i) => `${cut(i.text, 24)} L${i.lines} w${i.w} past${i.bottomPastBar}`).join(" ; "));
  // Tile order on both locales: 01 laundry, 02 kitchen, 03 washroom, 04 housekeeping, 05 personal care.
  for (const [i, t] of (p.needsTileText ?? []).entries()) console.log(`  TILE 0${i + 1} | h L${t.heading?.lines} ovl=${t.heading?.overlapsImageBox} | brands ovl=${t.brands?.overlapsImageBox} | cta ovl=${t.cta?.overlapsImageBox} | eyebrow L${t.eyebrow?.lines}`);
  const d = p.cartDrawer;
  if (d) console.log(`  DRAWER panel=${d.panel.join(",")} vw=${d.vw} | ` + d.items.map((i) => `${cut(i.text, 22)} ${i.w}x${i.h} L${i.lines}${i.clipped ? " CLIP" : ""}`).join(" ; "));
}
