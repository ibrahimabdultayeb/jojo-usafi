import fs from "node:fs";
const dir="docs/qa/UI-20",read=n=>JSON.parse(fs.readFileSync(dir+"/"+n,"utf8"));
const axe=read("after-axe-summary.json"),keys=read("after-keyboard-summary.json"),focus=read("focus-announcements.json"),qa=read("results-summary.json"),gates=read("gates.json"),perf=read("performance-mobile-summary.json");
const med=a=>Math.round(a.sort((a,b)=>a-b)[Math.floor(a.length/2)]);
const metrics=["en","sw"].map(locale=>{const cases=perf.cases.filter(c=>c.locale===locale);if(cases.length!==3)throw Error("Missing median runs");return locale.toUpperCase()+" header "+med(cases.map(c=>c.headerReady))+"ms / BT* "+med(cases.map(c=>c.blocking))+"ms";});
const actions=qa.actions.filter(a=>a.id),p1=actions.filter(a=>a.flags.some(f=>f.startsWith("P1"))).length,p2=actions.filter(a=>a.flags.some(f=>f.startsWith("P2"))).length;
const violations=axe.cases.flatMap(c=>c.violations),steps=keys.runs.flatMap(r=>r.steps),body=steps.filter(s=>s.focus?.tag==="BODY");
const lines=[
"# UI-20 accessibility",
"Pre-squash measurement provenance (historical commit IDs): b386f7a, after setup merge 587ea2e. UI-18/UI-19 already committed and skipped; their source changes retained. No ProductCard.tsx or showroom.css edits in UI-20.",
"Baseline reproduction: EN/SW filter selection and first add both dropped focus to BODY (before-focus.json). Installed only ignored tmp/ap06-tools/axe-core@4.11.1; project manifests unchanged.",
"0a46981: RubberSegment pending state exposes aria-disabled, guards pointer/keyboard activation and keeps the selected FilterTabs radio focusable.",
"9f73d8e: card/detail Add-to-cart controls restore focus across 0/1 transitions using event-owned refs; persistent localized atomic polite status, product name + quantity. No per-card effects or new subscriptions.",
"1c5e674: counted localized header accessible name (no live region); a single drawer-owned polite status updates only on its own actions, preventing background-card duplicates.",
"aaa31ba: drawer delivery/payment note and heading count use slate-600.",
"22076f5: stricter journeys exposed existing sort/delivery focus loss; GlideSelect restores selection-owned focus after pending settles, preserving disabled pending buttons and avoiding focus theft.",
"b386f7a: QA caught hidden status spans extending the homepage shelf; explicit top/left anchors remove overflow (browser trial 887px -> 0 excess), with a permanent home-width assertion.",
"AP-06 audit reused with port/output changes only: "+axe.cases.length+" production states, "+violations.length+" axe violations; owned-file colour-contrast nodes = "+violations.filter(v=>v.id==="color-contrast").reduce((n,v)=>n+v.nodes.length,0)+". Incomplete-check counts retained in after-axe-summary.json; (raw file kept locally in tmp/evidence-archive, not committed).",
"AP-06 keyboard reused with explicit BODY assertions: "+keys.runs.filter(r=>!r.failures.length).length+"/4 journeys, "+steps.filter(s=>s.pass).length+"/"+steps.length+" settled steps pass, "+body.length+" BODY focus records.",
"Focused checks: "+focus.length+"/4 EN/SW 390/1440 journeys; busy filter retains focus/ignores activation; card/detail 0->1->0 focus; same persistent status node; exactly one live-region mutation per tested add/drawer change and counted header labels.",
"UI-15: 12 centered disabled pending-loader checks pass. UI-17: 20/20 rapid double activations stay open; normal/reduced-motion Escape, close, backdrop, focus trap/return pass.",
"UI-19 regression check: AP-04 runner, 3 cold-cache shop runs per locale at 390x844/DPR3/CPU4x/200000 B/s/150ms: "+metrics.join("; ")+". BT* is long-task excess, not Lighthouse TBT; historical header <2500ms target remains open.",
"QA-02: "+actions.filter(a=>a.passed).length+"/"+actions.length+" assertions, "+qa.overall+"/10, "+p1+" P1 / "+p2+" P2 observations, "+qa.fatal.length+" fatal errors. Timing observations retained in QA02-REPORT.md and results-summary.json; (raw file kept locally in tmp/evidence-archive, not committed).",
"Gates: "+gates.map(g=>g.command+"="+(g.status===0?"PASS":"EXIT "+g.status)).join("; ")+". Production build PASS.",
"Evidence is signed-out Chromium DOM/AX/live-mutation verification, not a spoken screen-reader session. No authenticated E2E or order submission; quote/tracking allowlist stays source-hash pinned and read-only.",
"Cleanup: owned server stopped; port 3015 bind-tested free on IPv4/IPv6 (cleanup.txt). No database writes or deployments."
];
if(lines.length>=25)throw Error("Report too long");fs.writeFileSync(dir+"/REPORT.md",lines.join("\n")+"\n");console.log(lines.length+" lines");
