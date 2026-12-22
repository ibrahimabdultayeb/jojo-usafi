// Print the interesting parts of a look/sweep JSON compactly (no fixed lists repeated).
import { readFileSync } from "node:fs";

const data = JSON.parse(readFileSync(process.argv[2], "utf8"));
const only = process.argv[3]?.split(",");
for (const [key, r] of Object.entries(data)) {
  if (key === "log") { console.log("LOG", JSON.stringify(r)); continue; }
  console.log(`\n== ${key} ${r.path ?? r.url} ${r.vw}x${r.vh} overflowX=${r.overflowX} cls=${r.cls} lcp=${r.lcp}`);
  const sections = only ?? ["pastEdge", "smallTargets", "smallText", "lowContrast", "fields", "truncated", "covered", "shifts"];
  for (const s of sections) {
    const list = r[s];
    if (!list || !list.length) continue;
    const uniq = [...new Set(list.map(x => typeof x === "string" ? x : JSON.stringify(x)))];
    console.log(`  ${s} (${list.length}):`);
    for (const line of uniq.slice(0, 14)) console.log("    " + line.slice(0, 200));
  }
}
