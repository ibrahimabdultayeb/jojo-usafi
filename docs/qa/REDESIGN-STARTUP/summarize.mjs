import assert from "node:assert/strict";
import fs from "node:fs";
import { gzipSync } from "node:zlib";

const phase = process.argv[2];
assert.ok(["before","after","main","combined"].includes(phase));
const root = new URL("./",import.meta.url);
const data = fs.readFileSync(new URL(phase+".jsonl",root),"utf8").trim().split("\n").map(JSON.parse);
const saved = process.argv.includes("--saved-routes") ? JSON.parse(fs.readFileSync(new URL(phase+"-summary.json",root))).routes : null;
const manifest = saved ? {} : JSON.parse(fs.readFileSync(".next/app-build-manifest.json","utf8")).pages;
const routes = {home:"(browse)/page",shop:"(browse)/shop/page",product:"product/[slug]/page",cart:"(browse)/cart/page",checkout:"(browse)/checkout/page"};
if (phase === "main" || phase === "combined") {
  assert.equal(data.length, 24, "Expected two complete rounds");
  for (const name of ["home","shop","product"]) for (const lang of ["en","sw"]) {
    for (const lines of [0,20]) for (const round of [0,1]) {
      const matches = data.filter(r => r.name === name && r.lang === lang && r.lines === lines && r.round === round && r.engine === "chromium");
      assert.equal(matches.length, 1, [name,lang,lines,round].join(" "));
    }
  }
  routes.shop = "shop/page";
  routes.track = "(browse)/track-order/page";
}
function stats(values) {
  const ordered = values.toSorted((a,b)=>a-b);
  const mid = ordered.length >> 1;
  return { median: (ordered[mid] + ordered[(ordered.length-1)>>1])/2, min: ordered[0], max: ordered.at(-1) };
}
const output = {};
for (const [name,segment] of Object.entries(routes)) {
  for (const lang of ["en","sw"]) {
    const prefix = lang === "en" ? "/(en)" : "/(sw)/sw";
    const route = prefix+"/"+segment;
    const matching = Object.keys(manifest).filter(k => {
      if (k === route || k === "/global-error") return true;
      const parent = k.slice(0,k.lastIndexOf("/"));
      return route.startsWith(parent+"/") && /\/(layout|error|loading|not-found)$/.test(k);
    });
    if (!saved) assert.ok(matching.includes(route),route);
    const initial = new Set(matching.flatMap(k=>manifest[k]).filter(x=>x.endsWith(".js")));
    const info = saved ? saved[lang+" "+name] : {entries:matching,required:[...initial].map(file=>[file.replace("static/chunks/",""),gzipSync(fs.readFileSync(".next/"+file)).length])};
    const names = new Set(info.required.map(([file])=>file));
    const byUrl = file => names.has(decodeURIComponent(file));
    for (const row of data.filter(r=>r.name===name && r.lang===lang)) {
      // A route can reference a deduplicated EN/SW entry with an identical body.
      row.routeBytes = row.chunks.filter(([f])=>byUrl(f)).reduce((a,[,b])=>a+b,0);
      row.outsideRouteBytes = row.scriptBytes-row.routeBytes;
      row.earlyRouteBytes = row.chunks.filter(([f,,end])=>byUrl(f) && end<=row.actionMs).reduce((a,[,b])=>a+b,0);
      row.earlyOutsideBytes = row.earlyBytes-row.earlyRouteBytes;
    }
    output[lang+" "+name] = info;
  }
}
const summary = [];
for (const engine of ["chromium","webkit"]) for (const name of Object.keys(routes)) {
  const rows=data.filter(r=>r.engine===engine&&r.name===name);
  if (!rows.length) continue;
  const entry={engine,name,runs:rows.length};
  for(const key of ["actionMs","earlyBytes","scriptBytes","routeBytes","outsideRouteBytes","earlyRouteBytes","earlyOutsideBytes","rscRequests","blockingMs","longestMs","cls"]) {
    const known=rows.map(r=>r[key]).filter(x=>typeof x==="number");
    if(known.length) entry[key]=stats(known);
  }
  summary.push(entry);
  console.log(engine,name,rows.length,entry.actionMs,Math.round(entry.earlyBytes.median/1024));
}
fs.writeFileSync(new URL(phase+"-summary.json",root),JSON.stringify({summary,routes:output},null,2)+"\n");
