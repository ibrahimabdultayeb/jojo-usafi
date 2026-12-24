// Summarise inventory.json files: errors, and every button and price style that differs from the
// approved look (main button: Jojo blue rgb(30, 95, 208) fill, Manrope 600; price: Archivo 800 amount
// with a smaller TZS). Usage: node docs/qa/LAPTOP-STYLE/tools/summarize.mjs <inventory.json> [...]
import { readFileSync } from "node:fs";
const files = process.argv.slice(2);
const rows = files.flatMap(f => JSON.parse(readFileSync(f, "utf8")).results);
const errors = {};
for (const r of rows.filter(r => r.error)) { const k = `${r.screen}: ${r.error.slice(0, 90)}`; (errors[k] ??= []).push(`${r.browser} ${r.size ?? ""} ${r.lang}`); }
console.log("ERRORS"); for (const [k, v] of Object.entries(errors)) console.log(`  ${v.length}x ${k} | ${v.slice(0, 4).join("; ")}`);
const approvedButton = b => b.bg === "rgb(30, 95, 208)" && /^600 .*Manrope/.test(b.font) && b.color === "rgb(255, 255, 255)";
const approvedPrice = p => /^800 .*Archivo/.test(p.amount) && /Manrope/.test(p.tzs) && p.tabular;
const group = (kind, ok, sig, show) => {
  const m = new Map();
  for (const r of rows) for (const x of r[kind] ?? []) {
    if (ok(x)) continue;
    const k = sig(x);
    const e = m.get(k) ?? { n: 0, where: new Map() };
    e.n++;
    const w = `${r.screen}: ${show(x)}`;
    e.where.set(w, [...(e.where.get(w) ?? []), `${r.browser[0]}${r.size?.split("x")[0] ?? ""}${r.lang}`]);
    m.set(k, e);
  }
  console.log(`\n${kind.toUpperCase()} NOT IN THE APPROVED LOOK (${m.size} styles)`);
  for (const [k, e] of [...m].sort((a, b) => b[1].n - a[1].n)) {
    console.log(`  [${e.n}] ${k}`);
    for (const [w, tags] of [...e.where].slice(0, 6)) console.log(`        ${w}  (${[...new Set(tags)].slice(0, 6).join(" ")})`);
  }
};
group("buttons", approvedButton, b => `${b.bg} | ${b.color} | ${b.font} | r${b.radius} | shadow ${b.shadow}`, b => `"${b.label}" .${b.cls} ${b.h}px`);
group("prices", approvedPrice, p => `amount ${p.amount}${p.tabular ? " tab" : ""} | TZS ${p.tzs}`, p => `"${p.text}" .${p.where}`);
