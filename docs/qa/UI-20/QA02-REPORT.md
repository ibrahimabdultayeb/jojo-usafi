# QA-02 - storefront interaction sweep

Run: 2026-12-10T00:46:46.683Z; source b386f7a53646. Chromium, production build, signed out; en/sw at 390/1440 CSS px.
Overall: **9.4/10** (mechanical rating, not release approval). 254 measured actions; 98 inventories; 288 unique public link GET checks.
Safety: Fresh signed-out contexts; all non-read requests blocked except exact reviewed quoteAction (STABLE jojo_quote_order). No order submission or external navigation; exact reviewed read-only tracking action also allowed. Quote reads: 8; tracking reads: 8; blocked requests: 4 (includes intentional guard probes).
Development catalogue: dyjhacbbedytcstxxjzl; no fixtures inserted, database mutations, deployments or authenticated sessions.

| Flow | /10 | One-line reason |
|---|---:|---|
| browse | 8 | Public pages/catalogue render; load/layout warnings recorded. |
| product | 10 | Accessible product-title navigation and real details render. |
| add to cart | 10 | Card/detail additions, two rapid increments and cart persistence exercised. |
| cart edit | 8 | Empty/full cart, quantity, removal and drawer keyboard/close exercised. |
| checkout form | 10 | Fields, delivery/payment and quote tested; final submit never activated. |
| language switch | 10 | Gate and EN/SW switching preserve route, query and cart. |
| navigation and back | 10 | 0 failed assertions. |
| search/filter/sort | 10 | All category choices, sort options and filtered-empty search exercised. |
| 404 | 10 | Unknown route recovery checked; 0 failed assertions. |
| track order | 8 | Read-only invalid-phone and unknown-order states; real-order success not tested. |

Ratings: start at 10; subtract 4 for any P1 and 2 for any P2 in the flow; tracking capped at 8 because real-order success is not tested (6 if read-action allowlist fails). Automated flags require triage, especially timing and harness selector failures.

## Prioritised observations
- **1. P2 feedback absent or over 300ms** (3 observations). Reproduce: en, 390px; open `/shop?category=vehicle-care`; visit /shop. Actual: {"expected":"Route and meaningful content render","passed":true,"exception":null,"url":"/shop","dialog":false,"firstFeedbackMs":353,"completionMs":923,"cls":0.0033110554170623615,"overflow":0,"loaders":[]}. Likely: `src/views/HomeView.tsx; src/views/ShopView.tsx`. Fix: Provide immediate local pending/active feedback; verify onset under a focused trace. Evidence: action en-390-15.
- **2. P2 feedback absent or over 300ms** (1 observations). Reproduce: sw, 390px; open `/sw/shop`; card reduce to zero. Actual: {"expected":"Card returns to add button and cart is empty","passed":true,"exception":null,"url":"/sw/shop","dialog":false,"firstFeedbackMs":302,"completionMs":1528,"cls":0,"overflow":0,"loaders":[]}. Likely: `src/views/CartView.tsx; src/components/cart/CartDrawer.tsx`. Fix: Provide immediate local pending/active feedback; verify onset under a focused trace. Evidence: action sw-390-31.
- **3. P2 feedback absent or over 300ms** (1 observations). Reproduce: sw, 390px; open `/sw/cart`; visit /track-order. Actual: {"expected":"Route and meaningful content render","passed":true,"exception":null,"url":"/sw/track-order","dialog":false,"firstFeedbackMs":843,"completionMs":1411,"cls":0.000022166528173472617,"overflow":0,"loaders":[]}. Likely: `src/views/TrackOrderView.tsx`. Fix: Provide immediate local pending/active feedback; verify onset under a focused trace. Evidence: action sw-390-53.

## Coverage and evidence limits
- Header cart rapid activation: 4/4 passed. Persistent animated loaders after settle +3.1s: 0 actions; the reported endless header-cart loader did not reproduce.
- Every discovered control is inventoried; repeated product cards/links use representative interaction coverage plus per-destination HTTP checks. This is not a literal click of every repeated instance.
- Requests, browser assertions and up to six compressed JPGs are separate evidence. No authenticated workflows or order submission ran. Tracking error lookups are read-only; real-order success is not exercised.
- Snapshot sampling observes semantic, focus and modal motion changes every ~50ms; very short loaders and exact painted feedback can be missed. Completion means assertion plus quiet period; a 3.1s follow-up checks lingering animation.
- Loader positions include viewport and host-centre offsets. Button offset >12px is flagged; page/content positioning is retained for review. CLS and raw shifts, scroll and double-click cart quantities are recorded.
- Reduced-motion Tab coverage is a smoke check, not a full motion audit. Slow/error/retry network scenarios and every keyboard path remain follow-up coverage.
- Full result dump (raw file kept locally in tmp/evidence-archive, not committed). Final-run action outcomes and timing flags: results-summary.json (earlier reports retain their own observations above). No fatal runner errors.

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
