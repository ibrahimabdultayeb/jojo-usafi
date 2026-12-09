import fs from "node:fs";
import assert from "node:assert/strict";
const dir="docs/qa/AP-04/",read=n=>JSON.parse(fs.readFileSync(dir+n+".json","utf8"));
const before=read("before-summary"),after=read("after-summary");
for(const phase of ["before","after"])for(const profile of ["mobile","desktop"]){const r=read(phase+"-"+profile);assert.ok(r.complete);assert.equal(r.cases.length,30);}
const pair=(a,b,format=Math.round)=>format(a)+"→"+format(b);
const lines=[
"# AP-04 — storefront speed and smoothness",
"Production application baseline: 92b4f6d; final application: 47b0011. Three cold-cache runs per page/language/profile; signed-out real development catalogue, browser-local cart with EP01-A02 + EP05-A03. No database writes or deployments.",
"Mobile 390×844/DPR3/CPU4×/1.6Mbps/150ms; desktop 1440×900/DPR1/CPU1×/10Mbps/40ms. Results are local lab medians, not field guarantees. Exact Chromium/settings and all 120 samples: [before mobile](before-mobile.json), [before desktop](before-desktop.json), [after mobile](after-mobile.json), [after desktop](after-desktop.json).",
"[web-vitals](https://github.com/GoogleChrome/web-vitals) LCP/CLS and INP from header-cart open/close; scroll sampled over 1.6s. BT* sums task time above 50ms from FCP to load + settled hydration; **not Lighthouse TBT** ([definition](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time)).",
"All table values before→after. JS/image KiB are total encoded network Script/Image transfer over load, cart interaction and scrolling (inline RSC stays in HTML); raw files also record initial bytes. Speed/smoothness /10 use the explicit [heuristic rubric](summarize.mjs), not Lighthouse scores.",
"",
"| Profile / locale / page | LCP ms | CLS | INP / BT* ms | JS / image KiB | Speed / smoothness |",
"|---|---:|---:|---|---|---|"
];
for(const a of before){
 const b=after.find(r=>r.profile===a.profile&&r.locale===a.locale&&r.page===a.page);assert.ok(b);assert.equal(b.n,3);
 lines.push("| "+[a.profile+" "+a.locale+" "+a.page,pair(a.lcp,b.lcp),pair(a.cls,b.cls,n=>n.toFixed(4)),pair(a.inp,b.inp)+" / "+pair(a.blocking,b.blocking),pair(a.jsBytes,b.jsBytes,n=>Math.round(n/1024))+" / "+pair(a.imageBytes,b.imageBytes,n=>Math.round(n/1024)),pair(a.speed,b.speed)+" / "+pair(a.smoothness,b.smoothness)].join(" | ")+" |");
}
lines.push("",
"Fix 1 (431eb2d): shared main minimum height; [isolated trial](viewport-summary.json) cart mobile CLS 0.1277/0.1224→0.000025, desktop home/shop ~0.318→<0.0004. AP-03 keyed Fragment and all loading boundaries preserved.",
"Fix 2 (ace6c44): LogoLoop uses the existing motion preference. Reduced-mode travel ~83px/second→0; normal autoplay still moves. [Before](before-visual.json) / [after](after-visual.json). No performance gain claimed for this accessibility fix.",
"Fix 3 (47b0011): same 2172×724 hero artwork in AVIF with WebP fallback; 104,110→42,297 bytes. [Isolated trial](hero-summary.json): mobile home LCP EN 3000→2052ms, SW 3012→2016ms; image transfer −61,815 bytes. Eight-width checks confirm no double download or overflow.",
"Visual geometry checks (home and EN/SW cart): 320,390,430,768,1024,1440,1920,3440px; [390](hero-390.jpg), [1440](hero-1440.jpg), [3440](hero-3440.jpg). Canvas crop/product alignment retained. [Geometry evidence](hero-check.json). No physical-device/browser-family claim.",
"Audit: observed continuous CSS animation properties are transform/translate/opacity; fonts use swap with small measured shifts; product images have dimensions and hero fill has a reserved canvas. Unchanged-page timing variation is not attributed to these fixes. No new client component or dependency; server rendering and existing memoized logo items retained.",
"Frontend handoff: mobile shop remains the CPU/hydration hotspot; protected Header/LoadingLink/AddToCartControl/FilterTabs and their shared animation/context costs need a dedicated profile with UI-15. Header attachment proxy and scroll results are in raw JSON; successful cart clicks also checked. This is a diagnosis for follow-up, not attribution from a CPU trace.",
"Image follow-up: public catalogue 800px sources serve 173px cards and 62–80px thumbnails. AP-02 optimizer cost gate/config stays unchanged; no new storage variants or paid service enabled.",
"Target status: final median LCP/CLS/INP and BT* above are authoritative; TBT <200ms is **not certified** by this web-vitals harness. Home/shop CPU work still needs attention even where LCP meets 2.5s.",
"Gates: production builds PASS; lint, tsc --noEmit -p ., vitest (49 files / 646 tests), i18n:check, diff --check, protected-file hashes and SEO-03 PASS ([results](gates.json)). SEO-03 verifies real 200/product JSON-LD and missing 404/no Product JSON-LD in both languages/browser+Googlebot.",
"Changed app files: StorefrontLayout.tsx, home/LogoLoop.tsx, home/Showroom.tsx, showroom.css, showroom-panorama.avif; remaining additions are AP-04 evidence. Protected UI-15 files/config/package manifests unchanged.",
"Cleanup: pending final port check."
);
assert.ok(lines.length<50);fs.writeFileSync(dir+"REPORT.md",lines.join("\n")+"\n");console.log(lines.length+" report lines");
