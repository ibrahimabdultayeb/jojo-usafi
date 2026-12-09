import fs from "node:fs";
import {spawnSync} from "node:child_process";
import assert from "node:assert/strict";
const dir="docs/qa/AP-04/";
const desktop=JSON.parse(fs.readFileSync(dir+"after-desktop.json","utf8"));assert.ok(desktop.complete);
for(const args of [["docs/qa/AP-04/summarize.mjs","after"],["docs/qa/AP-04/report.mjs"]]){
 const result=spawnSync(process.execPath,args,{encoding:"utf8"});assert.equal(result.status,0,result.stderr);console.log(result.stdout);
}
const before=JSON.parse(fs.readFileSync(dir+"before-summary.json","utf8")),after=JSON.parse(fs.readFileSync(dir+"after-summary.json","utf8"));
let report=fs.readFileSync(dir+"REPORT.md","utf8");
const rows=["en","sw"].map(locale=>{
 const a=before.find(r=>r.profile==="mobile"&&r.locale===locale&&r.page==="shop"),b=after.find(r=>r.profile==="mobile"&&r.locale===locale&&r.page==="shop");
 return locale.toUpperCase()+": header attachment "+Math.round(a.headerReady)+"→"+Math.round(b.headerReady)+"ms; scroll p95 "+Math.round(a.frameP95)+"→"+Math.round(b.frameP95)+"ms; scroll long tasks "+a.scrollLongTasks+"→"+b.scrollLongTasks;
});
const mobile=after.filter(r=>r.profile==="mobile");
report=report.replace("Target status: final median LCP/CLS/INP and BT* above are authoritative;","Mobile shop detail: "+rows.join("; ")+".\nTarget status: "+mobile.filter(r=>r.lcp<2500).length+"/10 LCP <2.5s; "+mobile.filter(r=>r.cls<.05).length+"/10 CLS <0.05; "+mobile.filter(r=>r.inp<200).length+"/10 lab INP <200ms;");
fs.writeFileSync(dir+"REPORT.md",report);assert.ok(report.trim().split("\n").length<50);
console.log(report.trim().split("\n").length+" report lines");
