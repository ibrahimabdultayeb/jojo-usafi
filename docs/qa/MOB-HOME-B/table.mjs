// node docs/qa/MOB-HOME-B/table.mjs -> markdown table of before/after rating per section and device
import { readFileSync, writeFileSync } from "node:fs";
const lines = [];
const print = (s) => lines.push(s);
const load = (l) => ["a", "b"].flatMap((p) => JSON.parse(readFileSync(`docs/qa/MOB-HOME-B/audit-${l}-${p}.json`, "utf8"))).filter((r) => r.section);
const before = load("before"), after = load("after");
const sections = ["shelf", "surfex", "ordering", "closing", "footer"];
const devices = [...new Set(after.map((r) => r.device))];
const min = (rows) => Math.min(...rows.map((r) => r.rating));
print("| Device | " + sections.map((s) => s).join(" | ") + " |");
print("|---|" + sections.map(() => "---").join("|") + "|");
for (const d of devices) print(`| ${d} | ` + sections.map((s) => `${min(before.filter((r) => r.device === d && r.section === s))} → ${min(after.filter((r) => r.device === d && r.section === s))}`).join(" | ") + " |");
print("| **All devices (min / avg)** | " + sections.map((s) => { const b = before.filter((r) => r.section === s), a = after.filter((r) => r.section === s); const avg = (x) => (x.reduce((n, r) => n + r.rating, 0) / x.length).toFixed(2); return `${min(b)}/${avg(b)} → ${min(a)}/${avg(a)}`; }).join(" | ") + " |");

writeFileSync("docs/qa/MOB-HOME-B/ratings.md", lines.join("\n") + "\n", "utf8");
