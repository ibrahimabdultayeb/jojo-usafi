# UI-17 — interaction fixes
Production source: fb3cdb3; setup merged in a72fd15. Signed-out Chromium, EN/SW, 390/1440 px.
Fix commits: 51124b0 (drawer/focus), fb3cdb3 (immediate feedback).
- Drawer cause: the second opener press hits the newly mounted backdrop during panel entry. Backdrop dismissal now requires a gesture begun there after the actual opening transition; no arbitrary debounce.
- Reused modal focus containment; Escape, close button, deliberate backdrop and focus return pass in normal/reduced motion. Mobile backdrop probe exposes its otherwise covered hit area only in the test.
- Language gate: replaced moving 500 ms entrance with opacity-only entrance so choices are immediately stationary. Language/cart controls acknowledge press without shrinking.
- Drawer close motion now starts in the close render, without waiting for the passive effect. Cart quantities already update synchronously; pressed feedback is immediate.
- This drawer dismissal is separate from the historical cart-loader hypothesis: no loader starts on opening; no persistent animated loaders appeared in the sweep.

| Measurement | Before | After |
|---|---:|---:|
| Rapid double activation, 60 ms spacing | 4/5 unexpectedly closed | 20/20 stayed open; QA 4/4 also passed |
| First language choice, QA automation-to-feedback | 671 ms flagged | 121–199 ms |
| Escape cart SW 1440, QA automation-to-feedback | 437 ms | 4 ms |
| Card reduce-to-zero, QA automation-to-feedback | 313 ms flagged | 73–312 ms; one flag retained |
| Gate input-to-feedback, focused EN/SW | 10–33 ms | 15–30 ms |
| Escape input-to-feedback, focused normal/reduced | 23–62 ms | 9–25 ms |
| Reduce-to-zero input-to-feedback, focused | 11–14 ms | 12–13 ms; separate settled probe 13–15 ms |
| Gate automation wait, focused | 611–1097 ms | 45–85 ms |

UI-15 loader verification: checkout continue (quote pending), sort and track submit all centred within 0.008 px in 12 EN/SW/width samples; pending buttons disabled. Delayed requests make indicators observable; tracking requests aborted, checkout never submitted.
QA-02 unchanged harness: 254 actions, 98 inventories, 288 GET checks; **8.8/10 vs 7.6**, raw **2 P1 / 15 P2**, no fatal runner errors (P1 exit 2).
Ratings use QA's 10 minus 4 for any P1 / minus 2 for any P2 rule: navigation/back **4→10**, cart edit **8→8**, language switch **8→10**.
Triage: both P1s select the hidden desktop header shop link on mobile 404s; visible main recovery links pass EN/SW in triage.mjs. QA02-REPORT.md contains unchanged canned descriptions; these are not proof of a missing recovery link.
Remaining P2s: 8 layout-shift observations (Accessibility & Performance ownership); 6 full-page visit timing flags; 1 reduce-to-zero timing flag. Raw ratings/flags are retained, not suppressed.
Quantity trace distinguishes automation/scroll/actionability wait from actual input: settled mobile probes waited 931–946 ms before recorded feedback but changed 13–15 ms after pointer input. No artificial delay or redundant optimistic state added.
Evidence: results.json + QA02-REPORT.md (unchanged harness output), focused-before/after.json, loaders.json, triage.json; two harness JPGs. Baseline focusTrap=null means not asserted; after assertions passed.
Re-run: set QA02_BASE=http://localhost:3015 and QA02_OUT=docs/qa/UI-17; run node docs/qa/QA-02/sweep.mjs. It overwrites REPORT.md; preserve its output as QA02-REPORT.md. Focused scripts: focused.mjs, loaders.mjs, triage.mjs.
Files changed: SlideOver.tsx; LanguageGate.tsx; LanguageSwitcher.tsx; AddToCartControl.tsx; CartDrawer.tsx; CartView.tsx; showroom.css; docs/qa/UI-17/*.
Gates: npm run build; npm run lint; npx tsc --noEmit -p .; npx vitest run (646 passed); npm run i18n:check; git diff --check; SEO03_BASE=http://localhost:3015 node docs/qa/SEO-03/check.mjs — PASS.
Safety: no database mutations, orders, deployments or signed-in sessions. Harness allowed only hash-reviewed read-only quote/tracking actions.
Cleanup: owned production server stopped; port 3015 free (TCP bind passed).
