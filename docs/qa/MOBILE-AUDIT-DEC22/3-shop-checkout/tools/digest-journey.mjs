// Print a journey's notes and the interesting parts of each measured screen.
import { readFileSync } from "node:fs";

const J = JSON.parse(readFileSync(process.argv[2], "utf8"));
const only = process.argv[3]?.split(",");
console.log("taps", J.taps, "tapsToOrder", J.tapsToOrder, "screensToOrder", J.screensToOrder, "order", J.order, "error", J.error ?? "-");
for (const n of J.notes) console.log("NOTE", n);
console.log("screens:", J.screens.map(s => `${s.name}@${s.atTap}`).join(" > "));
for (const [key, r] of Object.entries(J.measures ?? {})) {
  if (only && !only.includes(key)) continue;
  console.log(`\n== ${key} ${r.url} ${r.vw}x${r.vh} overflowX=${r.overflowX} cls=${r.cls} lcp=${r.lcp} docH=${r.docHeight}`);
  for (const s of ["pastEdge", "smallTargets", "smallText", "lowContrast", "fields", "truncated", "covered", "shifts", "fixed"]) {
    const list = r[s];
    if (!list || !list.length) continue;
    const uniq = [...new Set(list.map(x => typeof x === "string" ? x : JSON.stringify(x)))]
      .filter(l => !/cart-count-feedback|© 20|Delivering across selected|mobile-dock|"Home"|"Shop"|"Search"|"Help"|"Cart \d|min-w-5/.test(l));
    if (!uniq.length) continue;
    console.log(`  ${s} (${list.length}):`);
    for (const line of uniq.slice(0, 12)) console.log("    " + line.slice(0, 190));
  }
}
console.log("\nLOG", JSON.stringify(J.log).slice(0, 1500));
