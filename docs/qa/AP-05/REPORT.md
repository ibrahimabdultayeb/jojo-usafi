# AP-05 — both QA CLS issues already resolved
Setup merged at aa9c146; application unchanged by AP-05. Retained AP-04 fix 431eb2d: shared main minimum height of 100svh minus navigation height.
Production Chromium, signed out, empty cart; QA-style full navigations, height 900, EN/SW at 390/1440. Three repetitions per journey; 3.6s settle per stop. GET/HEAD only; no database writes, order actions or deployments.
Before = historical QA-02 destination totals; after = worst CLS across both stops and all three current runs. Both session-window CLS and QA's cumulative sum pass <0.05.

| Journey | Width | Locale | QA before | Current after (max) |
|---|---:|---|---:|---:|
| vehicle-care -> shop | 390 | en | 0.0039 | 0.0039 |
| empty cart -> checkout | 390 | en | 0.5377 | 0.0220 |
| vehicle-care -> shop | 390 | sw | 0.0397 | 0.0000 |
| empty cart -> checkout | 390 | sw | 0.0483 | 0.0231 |
| vehicle-care -> shop | 1440 | en | 0.3180 | 0.0005 |
| empty cart -> checkout | 1440 | en | 0.4256 | 0.0321 |
| vehicle-care -> shop | 1440 | sw | 0.0003 | 0.0003 |
| empty cart -> checkout | 1440 | sw | 0.0000 | 0.0309 |

Actual sources: [AP-04's original shop observer](../AP-04/before-desktop.json) records the footer moving from y=611 out of view as content expands. The shared main reservation keeps that footer below the viewport; no ShopView/HomeView override needed.
Checkout sources: the form heading and explanatory paragraph move into the centred empty state during hydration; the footer also moves when page height is unreserved. Current residual text shifts remain below 0.05; no new pending logic or GlideSelect edit warranted.
Diagnostic: [without-reservation.json](without-reservation.json) disables only main min-height in the browser before paint (one run per matrix cell), not application source; it is a counterfactual, not a recreation of old QA code. Mobile checkout rises to 0.424 EN/0.430 SW, with the footer entering at y=638; desktop shop no longer reproduces under the merged UI-15 loader. Every shift includes source nodes and previous/current rectangles.
Scrollbar-gutter is already stable; current observations do not support a scrollbar-width fix. All application and protected files remain unchanged relative to the merge.
Evidence: [focused script](check.mjs), [current measurements and sources](before.json), [diagnostic sources](without-reservation.json). No additional application fix or unmeasured cosmetic adjustment.
Gates: production build, npm run lint, npx tsc --noEmit -p ., npx vitest run and git diff --check PASS ([results](gates.json)). Server stopped; port 3016 verified free ([check](cleanup.txt)).
