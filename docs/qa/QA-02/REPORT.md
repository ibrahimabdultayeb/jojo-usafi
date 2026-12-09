# QA-02 - storefront interaction sweep

Run: 2026-12-09T22:53:59.025Z; source b23cad673088. Chromium, production build, signed out; en/sw at 390/1440 CSS px.
Overall: **7.6/10** (mechanical first-round rating, not release approval). 254 measured actions; 98 inventories; 288 unique public link GET checks.
Safety: Fresh signed-out contexts; all non-read requests blocked except exact reviewed quoteAction (STABLE jojo_quote_order). No order submission or external navigation; exact reviewed read-only tracking action also allowed. Quote reads: 8; tracking reads: 8; blocked requests: 4 (includes intentional guard probes).
Development catalogue: dyjhacbbedytcstxxjzl; no fixtures inserted, database mutations, deployments or authenticated sessions.

| Flow | /10 | One-line reason |
|---|---:|---|
| browse | 8 | Public pages/catalogue render; load/layout warnings recorded. |
| product | 10 | Accessible product-title navigation and real details render. |
| add to cart | 10 | Card/detail additions, two rapid increments and cart persistence exercised. |
| cart edit | 8 | Empty/full cart, quantity, removal and drawer keyboard/close exercised. |
| checkout form | 8 | Fields, delivery/payment and quote tested; final submit never activated. |
| language switch | 8 | Gate and EN/SW switching preserve route, query and cart. |
| navigation and back | 4 | Back/Forward work; rapid cart activation needs review. |
| search/filter/sort | 8 | All category choices, sort options and filtered-empty search exercised. |
| 404 | 4 | Unknown route recovery checked; missing shop link -> UI-16. |
| track order | 8 | Read-only invalid-phone and unknown-order states; real-order success not tested. |

Ratings: start at 10; subtract 4 for any P1 and 2 for any P2 in the flow; tracking capped at 8 because real-order success is not tested (6 if read-action allowlist fails). Automated flags require triage, especially timing and harness selector failures.

## Prioritised observations
- **1. P1 expected reaction failed -> UI-16** (4 observations). Reproduce: en, 390px; open `/qa02-nonexistent`; 404 recovery link. Actual: Generic 404 has no shop recovery link. locator.click: Timeout 5000ms exceeded.. Likely: `src/app/(en)/not-found.tsx; src/app/(sw)/sw/not-found.tsx; src/views/NotFoundView.tsx`. Fix: Add root-level localized not-found handling with storefront shell and a working shop recovery link (UI-16). Evidence: action en-390-60.
- **2. P1 expected reaction failed** (3 observations). Reproduce: en, 390px; open `/`; open header cart with two clicks 60ms apart. Actual: Drawer closed after rapid double activation. feedback 57ms, completion nullms, CLS 0.000. Likely: `src/components/layout/Header.tsx; src/components/ui/SlideOver.tsx`. Fix: Ignore the opening double-click on the modal backdrop (check pointerdown target or event detail); keep the drawer open after rapid activation. Evidence: action en-390-2.
- **3. P2 button loader off-centre -> UI-15** (8 observations). Reproduce: en, 390px; open `/cart`; visit checkout with item. Actual: feedback 61ms, completion 1017ms, CLS 0.119, button-centre offsets [{"x":-111,"y":0}]. Likely: `src/views/CheckoutView.tsx; src/components/ui/GlideSelect.tsx`. Fix: Tie progress to pending state, centre in its host and clear on completion/cancellation. Evidence: action en-390-40.
- **4. P2 button loader off-centre -> UI-15** (16 observations). Reproduce: en, 390px; open `/shop`; choose sort 1. Actual: feedback 59ms, completion 846ms, CLS 0.000, button-centre offsets [{"x":149,"y":0}]. Likely: `src/components/shop/ShopControls.tsx; src/components/ui/GlideSelect.tsx; src/components/layout/Header.tsx`. Fix: Tie progress to pending state, centre in its host and clear on completion/cancellation. Evidence: action en-390-17.
- **5. P2 button loader off-centre -> UI-15** (4 observations). Reproduce: en, 390px; open `/track-order`; track unknown order. Actual: feedback 62ms, completion 871ms, CLS 0.000, button-centre offsets [{"x":-94,"y":0}]. Likely: `src/views/TrackOrderView.tsx`. Fix: Tie progress to pending state, centre in its host and clear on completion/cancellation. Evidence: action en-390-57.
- **6. P2 CLS > 0.1** (2 observations). Reproduce: en, 1440px; open `/shop?category=vehicle-care`; visit /shop. Actual: feedback 62ms, completion 958ms, CLS 0.318. Likely: `src/views/HomeView.tsx; src/views/ShopView.tsx`. Fix: Reserve loaded/empty content dimensions and scrollbar space; inspect layout-shift sources. Evidence: action en-1440-13.
- **7. P2 CLS > 0.1** (5 observations). Reproduce: en, 390px; open `/cart`; visit empty checkout. Actual: feedback 66ms, completion 872ms, CLS 0.538. Likely: `src/views/CheckoutView.tsx; src/components/ui/GlideSelect.tsx`. Fix: Reserve loaded/empty content dimensions and scrollbar space; inspect layout-shift sources. Evidence: action en-390-7.
- **8. P2 feedback absent or over 300ms -> UI-16** (4 observations). Reproduce: en, 390px; open `/qa02-nonexistent`; 404 recovery link. Actual: locator.click: Timeout 5000ms exceeded.. Likely: `src/app/(en)/not-found.tsx; src/app/(sw)/sw/not-found.tsx; src/views/NotFoundView.tsx`. Fix: Add root-level localized not-found handling with storefront shell and a working shop recovery link (UI-16). Evidence: action en-390-60.
- **9. P2 feedback absent or over 300ms** (1 observations). Reproduce: en, 390px; open `/shop`; card reduce to zero. Actual: feedback 313ms, completion 1603ms, CLS 0.000. Likely: `src/views/CartView.tsx; src/components/cart/CartDrawer.tsx`. Fix: Provide immediate local pending/active feedback; verify onset under a focused trace. Evidence: action en-390-31.
- **10. P2 feedback absent or over 300ms** (2 observations). Reproduce: en, 390px; open `/`; first-visit language gate. Actual: feedback 671ms, completion 1223ms, CLS 0.000. Likely: `src/components/layout/LanguageGate.tsx; src/components/layout/LanguageSwitcher.tsx`. Fix: Provide immediate local pending/active feedback; verify onset under a focused trace. Evidence: action en-390-1.
- **11. P2 feedback absent or over 300ms** (1 observations). Reproduce: sw, 1440px; open `/sw`; Escape cart. Actual: feedback 437ms, completion 980ms, CLS 0.000. Likely: `src/components/layout/Header.tsx; src/components/ui/SlideOver.tsx`. Fix: Provide immediate local pending/active feedback; verify onset under a focused trace. Evidence: action sw-1440-3.

## Coverage and evidence limits
- Header cart rapid activation: 1/4 passed. Persistent animated loaders after settle +3.1s: 0 actions; the reported endless header-cart loader did not reproduce.
- Every discovered control is inventoried; repeated product cards/links use representative interaction coverage plus per-destination HTTP checks. This is not a literal click of every repeated instance.
- Requests, browser assertions and up to six compressed JPGs are separate evidence. No authenticated workflows or order submission ran. Tracking error lookups are read-only; real-order success is not exercised.
- Snapshot sampling observes semantic, focus and modal motion changes every ~50ms; very short loaders and exact painted feedback can be missed. Completion means assertion plus quiet period; a 3.1s follow-up checks lingering animation.
- Loader positions include viewport and host-centre offsets. Button offset >12px is flagged; page/content positioning is retained for review. CLS and raw shifts, scroll and double-click cart quantities are recorded.
- Reduced-motion Tab coverage is a smoke check, not a full motion audit. Slow/error/retry network scenarios and every keyboard path remain follow-up coverage.
- See results.json for full states, exceptions, blocked requests, controls, link statuses and flow ratings. No fatal runner errors.

## Re-run (PowerShell, from this worktree)
```powershell
npm run build
$qa02 = Start-Process node -ArgumentList "node_modules/next/dist/bin/next","start","-p","3018" -WindowStyle Hidden -PassThru
try { Start-Sleep 3; node docs/qa/QA-02/sweep.mjs } finally { Stop-Process -Id $qa02.Id -ErrorAction SilentlyContinue }
Get-NetTCPConnection -LocalPort 3018 -State Listen -ErrorAction SilentlyContinue
```
Optional env: QA02_BASE (http://localhost:3018), QA02_OUT (docs/qa/QA-02), QA02_WIDTHS (390,1440), QA02_LOCALES (en,sw). Use a fresh output directory to retain prior rounds.
The read-only quote allowlist is pinned to reviewed source hashes and the local build action ID; source changes fail closed. Never broaden it to permit order actions.

Exit codes: 0 = no P1 flags, 2 = P1 observations, 1 = runner failure. Rebuild after app changes before re-running.
Handoff: app source unchanged. Fix owners should use named actions/URL/locale/width, then compare a fresh run. Harness gates: node --check, npx eslint and git diff --check.

Verification: production build, node --check, ESLint and git diff --check passed. Six JPGs, largest 80,921 bytes. Owned server stopped; port 3018 bind check passed.

## Round 2
Production build, 10 December 2026; source 7bf224d. EN/SW at 390/1440px; 254/254 assertions passed; no fatal runner errors.
Overall **9.6/10**, versus **7.6** round 1 and **8.8** UI-17. Same scoring: 10 minus 4 per P1 flow, minus 2 per P2 flow; existing tracking cap 8 retained.

| Flow | Round 1 | UI-17 | Round 2 |
|---|---:|---:|---:|
| browse | 8 | 8 | 8 |
| product | 10 | 10 | 10 |
| add to cart | 10 | 10 | 10 |
| cart edit | 8 | 8 | 10 |
| checkout form | 8 | 8 | 10 |
| language switch | 8 | 10 | 10 |
| navigation and back | 4 | 10 | 10 |
| search/filter/sort | 8 | 10 | 10 |
| 404 | 4 | 6 | 10 |
| track order | 8 | 8 | 8 |

Remaining issues and triage:
- P1: none observed. All four visible 404 recovery actions and rapid header-cart activations passed.
- P2 observation: full-page shop navigation feedback exceeded 300ms in four samples: en-390-29 352ms; en-1440-26 395ms; en-1440-6 349ms **borderline**; sw-1440-13 329ms **borderline**. Pointer: `src/views/ShopView.tsx`. Timing includes navigation/automation overhead; no median resampling was requested, so these are not confirmed input-latency defects. Raw flags remain in the score.
- P3: none established by this sweep. Real-order success remains untested (coverage limit, not a defect).
- Previous eight CLS and reduce-to-zero timing observations did not recur; no persistent or off-centre loader flags. No stale 404/drawer defect is carried forward.
Harness fixes: recovery targets visible main-content shop link (8267488); finding descriptions derive from observed assertion/state/exception (7bf224d). Borderline means flagged timing within 50ms of 300ms; scoring unchanged.
Evidence: [raw results](round2/results.json), [generated report](round2/REPORT.md), [run log](round2/sweep.log). Browser assertions ran against a local production build, signed out; no authenticated E2E, order submissions, database writes or deployments.
Verification: npm run build; node --check on both scripts; npx eslint on both scripts; git diff --check. Owned server stopped; port 3018 free (bind checked).
