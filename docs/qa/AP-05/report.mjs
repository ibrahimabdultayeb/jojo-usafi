import fs from "node:fs";
import assert from "node:assert/strict";
const dir="docs/qa/AP-05/",read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
const current=read(dir+"before.json"),diagnostic=read(dir+"without-reservation.json"),qa=read("docs/qa/QA-02/results.json");
assert.ok(current.complete&&diagnostic.complete);assert.equal(current.cases.length,48);
assert.ok(current.cases.every(c=>c.cls<.05&&c.qaSum<.05));
const lines=["# AP-05 — both QA CLS issues already resolved",
"Setup merged at aa9c146; application unchanged by AP-05. Retained AP-04 fix 431eb2d: shared main minimum height of 100svh minus navigation height.",
"Production Chromium, signed out, empty cart; QA-style full navigations, height 900, EN/SW at 390/1440. Three repetitions per journey; 3.6s settle per stop. GET/HEAD only; no database writes, order actions or deployments.",
"Before = historical QA-02 destination totals; after = worst CLS across both stops and all three current runs. Both session-window CLS and QA's cumulative sum pass <0.05.",
"",
"| Journey | Width | Locale | QA before | Current after (max) |",
"|---|---:|---|---:|---:|"];
for(const width of [390,1440])for(const locale of ["en","sw"])for(const journey of ["shop","checkout"]){
 const old=qa.actions.find(a=>a.width===width&&a.locale===locale&&(journey==="shop"?a.action==="visit /shop"&&a.before?.url.includes("vehicle-care"):a.action==="visit empty checkout"));
 assert.ok(old);
 const samples=current.cases.filter(c=>c.width===width&&c.locale===locale&&c.journey===journey);
 lines.push("| "+(journey==="shop"?"vehicle-care -> shop":"empty cart -> checkout")+" | "+width+" | "+locale+" | "+old.cls.toFixed(4)+" | "+Math.max(...samples.map(c=>c.cls)).toFixed(4)+" |");
}
lines.push("",
"Actual sources: [AP-04's original shop observer](../AP-04/before-desktop.json) records the footer moving from y=611 out of view as content expands. The shared main reservation keeps that footer below the viewport; no ShopView/HomeView override needed.",
"Checkout sources: the form heading and explanatory paragraph move into the centred empty state during hydration; the footer also moves when page height is unreserved. Current residual text shifts remain below 0.05; no new pending logic or GlideSelect edit warranted.",
"Diagnostic: [without-reservation.json](without-reservation.json) disables only main min-height in the browser before paint (one run per matrix cell), not application source; it is a counterfactual, not a recreation of old QA code. Mobile checkout rises to 0.424 EN/0.430 SW, with the footer entering at y=638; desktop shop no longer reproduces under the merged UI-15 loader. Every shift includes source nodes and previous/current rectangles.",
"Scrollbar-gutter is already stable; current observations do not support a scrollbar-width fix. All application and protected files remain unchanged relative to the merge.",
"Evidence: [focused script](check.mjs), [current measurements and sources](before.json), [diagnostic sources](without-reservation.json). No additional application fix or unmeasured cosmetic adjustment.",
"Gates and cleanup: pending."
);
assert.ok(lines.length<25);fs.writeFileSync(dir+"REPORT.md",lines.join("\n")+"\n");
console.log(lines.join("\n"));
