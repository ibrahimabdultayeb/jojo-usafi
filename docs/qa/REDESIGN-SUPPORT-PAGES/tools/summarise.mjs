// Summarise capture.mjs results: node summarise.mjs <dir with results-*.json> [more dirs]
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const rows = process.argv.slice(2).flatMap(dir => readdirSync(dir).filter(f => /^results-.*\.json$/.test(f)).flatMap(f => JSON.parse(readFileSync(join(dir, f), "utf8"))));
const phones = rows.filter(r => !r.failed && Number(r.size.split("x")[0]) < 1024);
const laptops = rows.filter(r => !r.failed && Number(r.size.split("x")[0]) >= 1024);
const union = (list, key) => [...new Set(list.flatMap(r => r[key] ?? []))].sort((a, b) => (typeof a === "number" ? a - b : String(a).localeCompare(String(b))));
const summary = {
  screens: rows.length, failed: rows.filter(r => r.failed).map(r => `${r.lang} ${r.size} ${r.state}: ${r.failed.slice(0, 120)}`),
  sidewaysScroll: rows.filter(r => r.overflowX > 0).map(r => `${r.lang} ${r.size} ${r.state} +${r.overflowX}`),
  pastEdge: rows.filter(r => r.pastEdge?.length).map(r => `${r.lang} ${r.size} ${r.state} ${r.pastEdge.join(",")}`),
  smallTargets: rows.filter(r => r.smallTargets?.length).map(r => `${r.lang} ${r.size} ${r.state}: ${r.smallTargets.join("; ")}`),
  tsh: rows.filter(r => r.tsh).map(r => `${r.lang} ${r.size} ${r.state}`),
  pageErrors: rows.filter(r => r.errors?.length).map(r => `${r.lang} ${r.size} ${r.state}: ${r.errors.join(" | ")}`),
  blockedRequests: rows.reduce((n, r) => n + (r.blocked ?? 0), 0),
  phonesAndTablets: {
    screens: phones.length, textSizes: union(phones, "sizes"), weights: union(phones, "weights"), fonts: union(phones, "families"),
    breadcrumbShown: phones.filter(r => r.breadcrumb).map(r => `${r.lang} ${r.size} ${r.state}`),
    titleNotLeft: phones.filter(r => r.titleAlign !== "left" && r.titleAlign !== "start").map(r => `${r.lang} ${r.size} ${r.state} ${r.titleAlign}`),
    titleSizes: [...new Set(phones.map(r => r.titleSize))],
  },
  laptops: { screens: laptops.length, textSizes: union(laptops, "sizes"), breadcrumbShown: laptops.filter(r => r.breadcrumb).length },
};
console.log(JSON.stringify(summary, null, 1));
