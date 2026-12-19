// node docs/qa/MOB-HOME-B/summarise.mjs <before|after>   -> ratings per section/device + grouped issues
import { readFileSync, existsSync } from "node:fs";
const label = process.argv[2] ?? "before";
const here = "docs/qa/MOB-HOME-B";
const rows = ["a", "b"].flatMap((p) => (existsSync(`${here}/audit-${label}-${p}.json`) ? JSON.parse(readFileSync(`${here}/audit-${label}-${p}.json`, "utf8")) : [])).filter((r) => r.section);
const sections = ["shelf", "surfex", "ordering", "closing", "footer"];
console.log("runs", rows.length);
for (const s of sections) {
  const r = rows.filter((x) => x.section === s);
  const devs = [...new Set(r.map((x) => x.device))];
  const worst = devs.map((d) => [d, Math.min(...r.filter((x) => x.device === d).map((x) => x.rating))]).sort((a, b) => a[1] - b[1]);
  console.log(`\n${s}: min ${Math.min(...r.map((x) => x.rating))} avg ${(r.reduce((n, x) => n + x.rating, 0) / r.length).toFixed(2)}  lowest devices: ${worst.slice(0, 5).map((w) => w.join("=")).join(", ")}`);
  const tally = {};
  for (const x of r) for (const [cat, list] of Object.entries(x.findings)) for (const t of list) { const key = `${cat}: ${t.replace(/[0-9.]+/g, "#")}`; (tally[key] ??= new Set()).add(x.device); }
  for (const [k, v] of Object.entries(tally).sort((a, b) => b[1].size - a[1].size).slice(0, 12)) console.log("  ", v.size, "devices |", k);
}
