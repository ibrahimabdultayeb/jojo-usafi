import fs from "node:fs";
import {gunzipSync} from "node:zlib";
const result={};
for(const locale of ["en","sw"]){
const rows=JSON.parse(fs.readFileSync("docs/qa/UI-19/before-"+locale+"-cpu.json","utf8")), totals={};
for(const row of rows){
let name;
if(row.url.includes("4bd1b696"))name="React DOM hydration/reconciliation";
else if(row.url.includes("1255-"))name="Next router / React Server Components runtime";
else if(row.url.includes("webpack-"))name="Webpack module loading";
else if(row.url.includes("2972-"))name="RubberSegment / filter animation and layout";
else if(row.url.includes("8111-")&&row.functionName==="s"&&row.columnNumber===16284)name="focusContent (LanguageGate)";
else if(row.url.includes("8111-")&&row.functionName==="20467")name="Intl.NumberFormat initialization";
else continue;
totals[name]=(totals[name]||0)+row.ms;
}
const trace=JSON.parse(gunzipSync(fs.readFileSync("docs/qa/UI-19/before-"+locale+"-trace.json.gz")).toString("utf8")).traceEvents;
const rendering={};for(const e of trace)if(e.ph==="X"&&["Layout","UpdateLayoutTree","Paint","ParseHTML"].includes(e.name))rendering[e.name]=(rendering[e.name]||0)+e.dur/1000;
const modules={};for(const row of rows)if(row.url)modules[row.url]=(modules[row.url]||0)+row.ms;
result[locale]={modules:Object.entries(modules).sort((a,b)=>b[1]-a[1]),sampledJS:Object.entries(totals).sort((a,b)=>b[1]-a[1]),rendering,limits:"Profiler sampled self time; timeline rendering totals are separate, not additive to JS. Program/idle samples unassigned. Minified functions attributed from captured chunk source."};
}
fs.writeFileSync("docs/qa/UI-19/costs.json",JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
