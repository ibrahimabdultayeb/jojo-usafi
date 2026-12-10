import fs from "node:fs";
const dir="docs/qa/UI-19",read=n=>JSON.parse(fs.readFileSync(dir+"/"+n,"utf8"));
const before=read("before-summary.json"),after=read("scoped-summary.json"),qa=read("results-summary.json"),gates=read("gates.json");
const actions=qa.actions.filter(a=>a.id),flags=actions.flatMap(a=>a.flags||[]);
const lines=[
"# UI-19 mobile shop CPU",
"Pre-squash measurement provenance (historical commit IDs): 1ea9549; UI-18: 4f3eef3. Signed-out production Chromium on port 3015; public development catalogue, browser-local carts, no database writes/deployments.",
"AP-04 runner reused unchanged except port/output; web-vitals 5.1.0 installed only in ignored tmp/ap04-tools. 3 cold-cache runs per EN/SW route; 390x844, DPR3, CPU4x, 200000 B/s, 150ms.",
"CPU: separate CDP Profiler + DevTools timeline runs, (raw file kept locally in tmp/evidence-archive, not committed); see costs.json and evidence-summary.json. Top five attributed sampled JS costs EN/SW (ms): React DOM hydration/reconciliation 195/237; Webpack module loading 114/130; Next/RSC runtime 102/107; shared storefront chrome/helpers 78/75 (focusContent 42/31, Intl initialization 31/33); RubberSegment/filter layout 31/37.",
"Browser work dominates: before style recalculation 1398/1258ms; layout 368/414ms. These timeline totals are separate from sampled JS; idle/program samples are not attributed to components (costs.json).",
"Fix: globals.css skips rendering inside offscreen fixed-size cart controls with content-visibility:auto, scoped to main containing shop-filters. Existing cells, pending lifecycles, focus behavior and visible visuals remain; no added subscriptions, dependencies or client JS.",
"Historical commits: 8943bfb verified initial rendering gain; 1ea9549 confines it to shop/category. ProductCard/showroom.css untouched. Static-loader, hidden-layer and header-boundary experiments were reverted because they did not establish the requested gain.",
"Bundle check: initial shop JS stays about 263.5 KiB (encoded); motion's existing 167474-byte raw chunk remains for the filter interaction. No bundle reduction claimed; context was already memoized and static card markup already server-rendered.",
"",
"| Locale / route | Header ms before -> after | BT* ms before -> after | LCP ms before -> after |",
"|---|---:|---:|---:|",
...after.map(a=>{const b=before.find(b=>b.locale===a.locale&&b.name===a.name);return "| "+a.locale+" "+a.name+" | "+b.header+" -> "+a.header+" | "+b.blocking+" -> "+a.blocking+" | "+b.lcp+" -> "+a.lcp+" |";}),
"",
"Targets: shop blocking <400ms achieved in both locales; header <2500ms NOT achieved. BT* is AP-04 long-task excess after FCP through settled hydration, not Lighthouse TBT. Samples (raw file kept locally in tmp/evidence-archive, not committed); see before-mobile-summary.json/scoped-mobile-summary.json. after-mobile-summary.json is the earlier broad-selector trial.",
"Other routes: no material regression observed; blocking medians do not rise, and LCP variation is retained above. Final CSS does not match home/product/cart. CLS unchanged; all 60 before/final samples have no hydration errors.",
"Gates: "+gates.map(g=>g.command+"="+(g.status===0?"PASS":"EXIT "+g.status)).join("; ")+". Production build PASS.",
"UI-15: 12/12 centered, disabled pending-loader checks; UI-17: 20/20 rapid double activations stay open, normal/reduced-motion close/trap/focus-return checks pass.",
"Geometry: 14/14 EN/SW offscreen keyboard-add checks at 390/430/768/1024/1440/1920/3440px, reduced motion, no horizontal overflow. UI-18 rerun: 0px right gap and 0px heading x/width change, four cases.",
"QA-02: "+actions.filter(a=>a.passed).length+"/"+actions.length+" assertions; "+qa.overall+"/10; "+flags.filter(f=>f.startsWith("P1")).length+" P1 and "+flags.filter(f=>f.startsWith("P2")).length+" P2 observations; "+qa.fatal.length+" fatal errors. See QA02-REPORT.md and results-summary.json; (raw file kept locally in tmp/evidence-archive, not committed) for retained timing flags. No authenticated E2E or order submissions.",
"Cleanup: task server stopped and port 3015 bind-tested free (cleanup.txt).",
"Next: header attachment target remains open; investigate initial document/RSC and chunk arrival before adding more component lifecycles."
];
if(lines.length>=40)throw Error("Report line budget exceeded");
fs.writeFileSync(dir+"/REPORT.md",lines.join("\n")+"\n");console.log(lines.length+" lines");
