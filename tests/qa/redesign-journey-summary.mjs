#!/usr/bin/env node
// Groups the findings of one or more redesign-journey runs: the same problem on the same
// screen becomes one row with its sizes, languages, browsers and an example screenshot.
// Usage: node tests/qa/redesign-journey-summary.mjs <results.json> [<results.json> ...]
//   A later file replaces the earlier ones for the scenario+size pairs it covers (a re-run).
import { readFileSync } from "node:fs";
import path from "node:path";

const files = process.argv.slice(2);
const runs = files.map(f => ({ file: f, data: JSON.parse(readFileSync(f, "utf8")) }));
const covered = runs.map(r => new Set(r.data.findings.map(f => `${f.browser}|${f.size}|${f.scenario}`)));
// Every pair a later run actually ran (even when it found nothing) replaces the earlier result.
const reran = runs.map(r => new Set((r.data.summary?.ranPairs ?? [...new Set(r.data.findings.map(f => `${f.browser}|${f.size}|${f.scenario}`))])));
const findings = [];
runs.forEach((r, i) => {
  for (const f of r.data.findings) {
    const key = `${f.browser}|${f.size}|${f.scenario}`;
    if (runs.slice(i + 1).some((_, j) => reran[i + 1 + j].has(key))) continue;
    findings.push({ ...f, from: path.dirname(r.file) });
  }
});
const norm = d => d.replace(/\d+(\.\d+)?/g, "#").replace(/"[^"]*"/g, '"…"').slice(0, 90);
const groups = new Map();
for (const f of findings) {
  const key = `${f.severity}|${f.check}|${f.screen}|${norm(f.detail)}`;
  const g = groups.get(key) ?? { ...f, sizes: new Set(), langs: new Set(), browsers: new Set(), count: 0 };
  g.sizes.add(f.size); g.langs.add(f.lang); g.browsers.add(f.browser); g.count++;
  if (!g.shot && f.shot) { g.shot = f.shot; g.from = f.from; }
  groups.set(key, g);
}
const order = { fail: 0, warn: 1, pending: 2 };
const rows = [...groups.values()].sort((a, b) => order[a.severity] - order[b.severity] || b.count - a.count);
for (const g of rows) {
  console.log([g.severity, g.check, g.screen, `x${g.count}`, [...g.sizes].join(" "), [...g.langs].join("/"), [...g.browsers].join("/"), g.detail.slice(0, 160), g.shot ? path.join(g.from, "shots", g.shot) : ""].join(" | "));
}
console.log(`\n${findings.length} findings in ${rows.length} groups`);
