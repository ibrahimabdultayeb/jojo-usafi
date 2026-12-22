// Tally sweep findings: which problem appears on which screen, at which sizes.
//   node aggregate.mjs sweep-en.json [sweep-sw.json ...]
import { readFileSync, writeFileSync } from "node:fs";

const noise = /cart-count-feedback|© 20|Delivering across selected|Tunafikisha katika|mobile-dock|min-w-5/;
const dock = /^(a|button)(\.loading-link)? "(Home|Shop|Search|Help|Cart( \d+)?|Mwanzo|Duka|Tafuta|Msaada|Kikapu( \d+)?)"$/;
const tally = {};
const errors = [];
for (const file of process.argv.slice(2).filter(a => !a.startsWith("--"))) {
  const lang = /sweep-(\w+)/.exec(file)[1];
  const data = JSON.parse(readFileSync(file, "utf8"));
  for (const [key, r] of Object.entries(data)) {
    if (key.endsWith(" log")) continue;
    const [size, screen] = key.split(" ");
    if (r.error) { errors.push(`${lang} ${key}: ${r.error.slice(0, 120)}`); continue; }
    const add = (kind, label) => {
      const id = `${kind} | ${screen} | ${label}`;
      (tally[id] ??= new Set()).add(`${lang}-${size}`);
    };
    if (r.overflowX > 0) add("sideways-scroll", `${r.overflowX}px`);
    for (const p of r.pastEdge ?? []) add("past-edge", p.replace(/right=\d+/, ""));
    for (const t of r.smallTargets ?? []) if (!dock.test(t.el) && !noise.test(t.el)) add("small-target", `${t.el.replace(/"[^"]{20,}"/, m => m.slice(0, 22) + '…"')} ${t.h < 44 ? "h" + t.h : "w" + t.w}`);
    for (const t of r.smallText ?? []) if (!noise.test(t.el) && !dock.test(t.el.replace(/^(a|button)(\.loading-link)? /, m => m))) add("small-text", `${t.size}px ${t.el.split(" ")[0]} "${t.text.slice(0, 26)}"`);
    for (const t of r.lowContrast ?? []) if (!noise.test(t.el)) add("low-contrast", `${t.ratio}:1 ${t.size}px "${t.text.slice(0, 26)}"`);
    for (const t of r.truncated ?? []) if (!noise.test(t)) add("cut-off", t.replace(/\d+>\d+/, "").slice(0, 110));
    for (const f of r.fields ?? []) if (f.font < 16) add("field-font", `${f.el.slice(0, 50)} ${f.font}px`);
    if (r.cls > 0.02) add("layout-shift", `CLS ${r.cls} ${(r.shifts ?? []).map(s => s.sources.join("+")).join(" / ").slice(0, 120)}`);
  }
}
const rows = Object.entries(tally).map(([id, set]) => [id, [...set].sort()]).sort((a, b) => a[0].localeCompare(b[0]));
const lines = rows.map(([id, where]) => `${id}  [${where.length}] ${where.length > 10 ? "many incl. " + where.slice(0, 4).join(",") : where.join(",")}`);
writeFileSync(process.argv.find(a => a.startsWith("--out="))?.slice(6) ?? "aggregate.txt", lines.join("\n") + "\n\nERRORS\n" + errors.join("\n"));
console.log(lines.length, "distinct problems;", errors.length, "errors");
