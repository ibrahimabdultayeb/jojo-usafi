# AP-04 — storefront speed and smoothness
Production application baseline: 92b4f6d; final application: 47b0011. Three cold-cache runs per page/language/profile; signed-out real development catalogue, browser-local cart with EP01-A02 + EP05-A03. No database writes or deployments.
Mobile 390×844/DPR3/CPU4×/1.6Mbps/150ms; desktop 1440×900/DPR1/CPU1×/10Mbps/40ms. Results are local lab medians, not field guarantees. Exact Chromium/settings and all 120 samples: [before mobile](before-mobile.json), [before desktop](before-desktop.json), [after mobile](after-mobile.json), [after desktop](after-desktop.json).
[web-vitals](https://github.com/GoogleChrome/web-vitals) LCP/CLS and INP from header-cart open/close; scroll sampled over 1.6s. BT* sums task time above 50ms from FCP to load + settled hydration; **not Lighthouse TBT** ([definition](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time)).
All table values before→after. JS/image KiB are total encoded network Script/Image transfer over load, cart interaction and scrolling (inline RSC stays in HTML); raw files also record initial bytes. Speed/smoothness /10 use the explicit [heuristic rubric](summarize.mjs), not Lighthouse scores.

| Profile / locale / page | LCP ms | CLS | INP / BT* ms | JS / image KiB | Speed / smoothness |
|---|---:|---:|---|---|---|
| mobile en home | 3000→1748 | 0.0011→0.0011 | 112→96 / 623→449 | 228→228 / 450→390 | 5→9 / 9→10 |
| mobile en shop | 2332→1928 | 0.0001→0.0001 | 128→112 / 1372→847 | 262→262 / 338→310 | 7→7 / 7→8 |
| mobile en category | 1720→1692 | 0.0001→0.0001 | 80→56 / 351→170 | 262→262 / 435→435 | 9→10 / 10→10 |
| mobile en product | 1544→1524 | 0.0001→0.0001 | 64→64 / 130→87 | 202→202 / 210→210 | 10→10 / 10→10 |
| mobile en cart | 1232→1180 | 0.1277→0.0000 | 64→64 / 132→103 | 245→245 / 69→69 | 10→10 / 6→10 |
| mobile sw home | 3012→2020 | 0.0011→0.0011 | 112→112 / 533→452 | 228→228 / 450→390 | 7→9 / 10→10 |
| mobile sw shop | 2128→1932 | 0.0000→0.0000 | 104→136 / 1093→1078 | 262→262 / 338→310 | 7→7 / 8→8 |
| mobile sw category | 1756→1704 | 0.0000→0.0000 | 56→64 / 282→216 | 262→262 / 435→435 | 9→9 / 10→10 |
| mobile sw product | 1484→1500 | 0.0001→0.0001 | 64→64 / 79→78 | 202→202 / 210→210 | 10→10 / 10→10 |
| mobile sw cart | 1208→1208 | 0.1224→0.0000 | 72→80 / 98→58 | 245→245 / 69→69 | 10→10 / 6→10 |
| desktop en home | 652→608 | 0.3180→0.0002 | 96→96 / 0→0 | 239→239 / 552→491 | 10→10 / 6→10 |
| desktop en shop | 568→580 | 0.3180→0.0002 | 56→80 / 0→0 | 273→273 / 1974→1974 | 10→10 / 6→10 |
| desktop en category | 528→536 | 0.3180→0.0002 | 48→72 / 0→0 | 273→273 / 433→434 | 10→10 / 6→10 |
| desktop en product | 316→316 | 0.0008→0.0008 | 72→40 / 0→0 | 202→202 / 250→250 | 10→10 / 10→10 |
| desktop en cart | 232→496 | 0.0321→0.0002 | 56→56 / 0→0 | 245→245 / 69→69 | 10→10 / 10→10 |
| desktop sw home | 632→576 | 0.3179→0.0002 | 88→104 / 0→0 | 239→239 / 552→491 | 10→10 / 6→10 |
| desktop sw shop | 600→604 | 0.3179→0.0002 | 56→56 / 6→1 | 273→273 / 1974→1974 | 10→10 / 6→10 |
| desktop sw category | 520→540 | 0.3179→0.0002 | 48→40 / 0→0 | 273→273 / 434→433 | 10→10 / 6→10 |
| desktop sw product | 320→320 | 0.0008→0.0008 | 64→48 / 0→0 | 202→202 / 250→250 | 10→10 / 10→10 |
| desktop sw cart | 244→504 | 0.0277→0.0002 | 64→56 / 0→0 | 245→245 / 69→69 | 10→10 / 10→10 |

Fix 1 (431eb2d): shared main minimum height; [isolated trial](viewport-summary.json) cart mobile CLS 0.1277/0.1224→0.000025, desktop home/shop ~0.318→<0.0004. AP-03 keyed Fragment and all loading boundaries preserved.
Tradeoff: desktop cart LCP rose ~0.24 to ~0.50s while CLS improved below 0.001; retained for the substantial layout-stability gain, with timing shown above.
Fix 2 (ace6c44): LogoLoop uses the existing motion preference. Reduced-mode travel ~83px/second→0; normal autoplay still moves. [Before](before-visual.json) / [after](after-visual.json). No performance gain claimed for this accessibility fix.
Fix 3 (47b0011): same 2172×724 hero artwork in AVIF with WebP fallback; 104,110→42,297 bytes. [Isolated trial](hero-summary.json): mobile home LCP EN 3000→2052ms, SW 3012→2016ms; image transfer −61,815 bytes. Eight-width checks confirm no double download or overflow.
Visual geometry checks (home and EN/SW cart): 320,390,430,768,1024,1440,1920,3440px; [390](hero-390.jpg), [1440](hero-1440.jpg), [3440](hero-3440.jpg). Canvas crop/product alignment retained. [Geometry evidence](hero-check.json). No physical-device/browser-family claim.
Audit: observed continuous CSS animation properties are transform/translate/opacity; fonts use swap with small measured shifts; product images have dimensions and hero fill has a reserved canvas. Unchanged-page timing variation is not attributed to these fixes. No new client component or dependency; server rendering and existing memoized logo items retained.
Frontend handoff: mobile shop remains the CPU/hydration hotspot; protected Header/LoadingLink/AddToCartControl/FilterTabs and their shared animation/context costs need a dedicated profile with UI-15. Header attachment proxy and scroll results are in raw JSON; successful cart clicks also checked. This is a diagnosis for follow-up, not attribution from a CPU trace.
Image follow-up: public catalogue 800px sources serve 173px cards and 62–80px thumbnails. AP-02 optimizer cost gate/config stays unchanged; no new storage variants or paid service enabled.
Mobile shop detail: EN: header attachment 5084→4932ms; scroll p95 50→50ms; scroll long tasks 2→1; SW: header attachment 4889→5159ms; scroll p95 33→50ms; scroll long tasks 1→1.
Target status: 10/10 LCP <2.5s; 10/10 CLS <0.05; 10/10 lab INP <200ms; TBT <200ms is **not certified** by this web-vitals harness. Home/shop CPU work still needs attention even where LCP meets 2.5s.
Gates: production builds PASS; lint, tsc --noEmit -p ., vitest (49 files / 646 tests), i18n:check, diff --check, protected-file hashes and SEO-03 PASS ([results](gates.json)). SEO-03 verifies real 200/product JSON-LD and missing 404/no Product JSON-LD in both languages/browser+Googlebot.
Changed app files: StorefrontLayout.tsx, home/LogoLoop.tsx, home/Showroom.tsx, showroom.css, showroom-panorama.avif; remaining additions are AP-04 evidence. Protected UI-15 files/config/package manifests unchanged.
Cleanup: task server stopped; port 3016 verified free ([check](cleanup.txt)). No database writes or deployments.
