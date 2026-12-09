# Task queue

Created 9 December 2026. These tasks are assigned to roles but **not yet claimed by
native Granular sessions**. Source reviews have finished; implementation and
runtime acceptance remain pending. Lead updates status/ownership as work starts.

Evidence: [specialist source audit](../docs/TEAM_AUDIT_2026-12-09.md).
P1 = integrity/workflow or release gate; P2 = quality/improvement. Priority does
not claim a live incident. Independent P2 work may proceed while P1 work is active.

## Queue and dependencies

| ID | Priority | Owner | Deliverable | Status / dependency |
| --- | --- | --- | --- | --- |
| QA-01 | P1 | QA | Safe target-bound fixtures, cleanup and strict coverage reporting | Ready for isolated implementation; prerequisite to old shared-data mutation gates |
| BE-01 | P1 | Backend | Close direct order/payment/inventory lifecycle bypasses | Ready for source/isolated work; live checks after QA-01 |
| UI-01 | P1 | Frontend | Correct catalogue identity errors and denied admin states | Ready for isolated implementation |
| UX-01 | P2 | Design | Current orders/products/inventory state and visual acceptance baseline | Ready; runtime evidence depends on Preview |
| SEO-01 | P2 | SEO | EN/SW production/staging route-indexing contract | Ready; reserve metadata/robots/sitemap paths |
| AP-01 | P1 | Accessibility & Performance | Keyboard-safe language chooser | Ready for isolated implementation |
| CONTENT-01 | P2 | Content | Honest homepage section/selection controls | Ready for contract and fixtures; coordinate subsequent UI ownership |
| BE-02 | P1 | Backend | Checkout attempt idempotency and ambiguous-response recovery | After BE-01 ownership; coordinate Frontend checkout contract |
| BE-03 | P1 | Backend | Atomic expiry eligibility/confirmation handling | Before enabling expiry; coordinate migration sequence |
| BE-04 | P1 | Backend | Accurate sync agreement and partial-failure recovery | After current Backend task; no live Sheet operation by default |
| BE-05 | P1 | Backend | Verified abuse controls across public entry points | Deployment inspection pending; before public launch |
| BE-06 | P1 | Backend | Direct `inventory_movements` inserts and the broad self-attributed `order_events` insert policy constrained to transactional paths | Found during BE-01 (9 Dec); after BE-02; role regressions required |
| CAT-01 | P1 | Backend | Displayed/payable sale-price parity | Coordinate catalogue/checkout paths; before SEO-02 schema |
| UI-02 | P2 | Frontend | Continuous logo loop with correct motion preferences | After UI-03; include temporal assertions |
| UI-05 | P2 | Frontend | Tailored forbidden presentation for every other `getAdminCatalogue` consumer (they now fail closed for non-staff via the generic error boundary) | Found in UI-01 (9 Dec); after UI-02; reuse `CatalogueStates` |
| SEO-02 | P2 | SEO + Content | Approved product descriptions and Product/Offer pilot | After CAT-01; one catalogue-query owner |
| CONTENT-02 | P2 | Content | EN/SW active labels, kitchen availability and media mapping | Coordinate queries with SEO-02; no overlapping edits |
| AP-02 | P2 | Accessibility & Performance | Upload-to-display image budget measurement/fix | After AP-01; local fixtures first |
| AP-03 | P2 | Accessibility & Performance | Order-history scaling measurement and bounded rendering | Coordinate OrdersBrowser ownership; measure before changing |
| AP-04 | P2 | Accessibility & Performance | Cart quantity announcements and removal focus | Coordinate cart paths with Frontend |
| QA-02 | P1 | QA | Authenticated orders/inventory and UI-state acceptance pack | After QA-01 plus relevant fixes; designated accounts required |
| RELEASE-01 | P1 | Lead | Integrated release evidence and unresolved business inputs | After required fixes/gates; no automatic production promotion |

## Observable acceptance

**QA-01 (Q1–Q3):** Wrong API/app/CLI target or wrong fixture account fails before
any write. A second shared-data runner cannot start. Run-owned fixtures/cleanup
leave unrelated updates intact. Required missing credentials/dialogs fail or
block release mode. Report actual scenario/capture counts. Prove safeguards with
isolated tests before any authorised development mutation run.

**BE-01 (B1):** Direct REST changes to lifecycle/payment/inventory are refused for
the relevant staff callers; legitimate RPCs still work with matching ledger/events.
Preserve intentionally supported note/timestamp edits. Include role regressions.

**UI-01 (U2–U3):** Identity-query failure cannot appear as successful zero/partial
stock. Inventory/media forbidden, empty, filtered-empty and unavailable states are
distinct, useful and recoverable. Existing loading/slow/retry layout stays centred.

**UX-01 (U4):** Provide a current reference for each relevant dashboard state and
sidebar width, with readable complete information and usable action targets. Mark
source-only proposals separately from actual preview captures. Review UI-01's diff.

**SEO-01 (S3–S5):** Route matrix covers both languages, canonical production origin,
self/reciprocal alternates, utility noindex, invalid products and sitemap failures.
Staging stays closed. Do not publish a healthy partial sitemap on upstream failure.
Document any category-indexing recommendation with evidence, not invented demand.

**AP-01 (A1):** Tab/Shift+Tab stay inside the modal, background is inert, Escape and
choice preserve locale behaviour, and focus lands logically after dismissal.
Verify EN/SW at 390 and 1440 actual CSS pixels with keyboard assertions.

**CONTENT-01 (C1):** Each visible staff switch controls an identifiable section;
disabling it works with default settings. Product selection agrees with its label.
Exercise flags, empty selections and non-curated products in fixtures. If a genuine
merchandising decision is missing, ask once while fixing unambiguous dead controls.

**BE-02 (B2):** Same-key concurrent/retried submissions and lost responses yield one
order/reservation/event. Different payload under the same key is rejected. A fresh
attempt can place another order. UI retries preserve the key until outcome is known.

**BE-03 (B3):** Concurrent confirmation and expiry cannot cancel a confirmed order
as unconfirmed; two expiry workers release each reservation only once. Preserve
approved durations, test boundary conditions and verify actual scheduling separately.

**BE-04 (B4):** Failed product/description writes never enter the agreed baseline;
partial success is reported truthfully, and retry does not reverse the intended
edit. Use controlled failure injection with no real Sheet write for reproduction.

**BE-05 (B5):** Record deployed protection and test bounded attempts at every actual
public entry point, including direct RPC access. Legitimate retries still work;
no reliance on disabled buttons as the security boundary.

**BE-06 (found in BE-01):** Authenticated staff cannot insert `inventory_movements`
or self-attributed `order_events` rows outside the transactional RPCs; legitimate
RPC-created ledger/history rows are unchanged; per-role regressions prove denial
and parity. No data rewrite; forward migration only.

**CAT-01 (S6):** Base/offer/out-of-stock fixtures have consistent displayed,
cart/quote/payable and structured-data prices. No live price is guessed or altered.

**UI-02 (U1):** Normal motion continuously loops with hover/focus pause and correct
resume; no visible scrollbar/seam. Reduced motion disables autoplay while all
brands remain reachable. No unnecessary control UI or forced motion override.

**SEO-02 (S1–S2):** Approved descriptions reach visible content and metadata with
explicit EN/SW fallback. Product/Offer markup matches SKU/image/availability/payable
price, validates without critical errors and handles missing content/sale prices.
Validate code while staging stays noindex; rich-result display is not guaranteed.

**CONTENT-02 (C2–C4):** Approved presentation labels follow locale; intentional
catalogue-name fallback remains. Checks include active showroom copy. An absent
Kitchen collection is not advertised. Each homepage cutout has a verified
SKU/pack/source mapping and an explicit replacement process.

**AP-02 (A3):** Record bytes/dimensions and image selection for thumbnail/card/detail
using representative local fixtures. Correct the smallest proven delivery mismatch
without distorting products or making labels illegible; report measured impact.

**AP-03 (A4):** Profile realistic local order histories with repeatable conditions.
If needed, bound fetch/render size while preserving correct search/filter/sort/count
semantics. Demonstrate before/after measurements, not a speculative speed claim.

**AP-04 (A2):** Quantity/removal/empty transitions provide appropriate accessible
feedback and logical focus for first/middle/final item removal. Record actual
browser/assistive technology tested; retain drawer Escape and scroll restoration.

**QA-02 (Q4):** Designated Manager/Order staff, run-owned SKU and deterministic
order states cover lifecycle, payment, amendment, stock receipt/count and denials.
Inject slow/rejected/ambiguous responses and assert retained input, retry, no
duplicates and persisted ledger/actor values. Cover affected views at
390/430/768/1024/1440/1920/3440 with normal/reduced motion and keyboard operation.

**RELEASE-01 (Q5/C5):** Required offline CI/checks and serialized authenticated gates
are recorded for one integrated candidate, with traceable PASS/FAIL/BLOCKED/SKIPPED.
Business contacts, delivery fees/areas, opening stock and return/refund wording use
approved current input. No unresolved integrity gate is hidden behind a design score.

## Active claims — Lead maintains this

Dispatched 9 December 2026 by Lead (the Granular boss session, Claude Max). Every
first-wave worker branches from setup commit `dd96ea9` in its own Granular copy
(separate branch and folder). Lead integrates one branch at a time.

| Task | Worker / account | Base | Branch | Owned paths | Runtime / lease | Status |
| --- | --- | --- | --- | --- | --- | --- |
| UI-01 | Jojo — Frontend / Codex | dd96ea9 | granular/jojo-frontend-c4b3e9 | `src/lib/catalogue/admin.ts`, admin inventory + media routes (+ error/loading), `CatalogueStates.tsx`, `AdminState.tsx`, `CatalogueWorkspace.tsx`, 17 `adminCatalogue.*` keys EN+SW, `docs/qa/UI-01/**` | isolated harness: 7 widths × EN/SW × all states; build passes; no authenticated runtime | merged to main 9 Dec (Lead reviewed diff). Design review UX-01b and copy review CONTENT-03 queued |
| UI-03 | Jojo — Frontend / Codex | UI-01 head | granular/jojo-frontend-c4b3e9 | `src/views/HomeView.tsx`, `WebsiteSettings.tsx`, `ProductEditor.tsx`, `en.ts` (`shop.sortFeatured`), new home-sections test, `docs/qa/UI-03/**` | port 3001; fixture tests; default rendering byte-identical | merged to main 9 Dec (`c7bedb1`, Lead reviewed diff): 6 real section switches, shelf gated on Featured alone; 76/76 tests + tsc clean on main |
| UI-04 | Jojo — Frontend / Opus | main `c7bedb1` | granular/jojo-frontend-c4b3e9 | `src/views/HomeView.tsx` (pass `kitchenAvailable`), `src/components/shop/ShopControls.tsx` + `ShopView.tsx` prop, tests, `docs/qa/UI-04/**` | source + tests only; no screenshots | merged to main 9 Dec (`7c6c0f7`, Lead reviewed diff): homepage tile + shop filter hide Kitchen when no Kitchen-brand product is public; 403/403 tests, tsc + lint clean. Known cosmetic edge: old `?need=kitchen` link with empty Kitchen shows the empty state but the filter box may read "All products" |
| UX-01b | Jojo — Design Critic / Opus | UX-01 head | granular/jojo-design-critic-a108f3 | `docs/qa/UX-01/review-ui-01.md` | reads main's `docs/qa/UI-01/**` read-only | done: UI-01 ACCEPTED with follow-ups R-1 (P2: focus to search after Clear), R-3 (P3: 48 px secondary actions in `admin.css`), R-2 (P3: `shield` icon for forbidden) → Frontend UI-06 after UX-01c merges. UX-01c re-encoded evidence (62.9 MB PNG → 6.5 MB JPEG, 0 PNG objects in history, largest 488 KB); merged to main 9 Dec (Lead verified). `node docs/qa/UX-01/review-ui-01.mjs` re-checks UI-06 |
| UX-02b | Jojo — Design Critic / Opus | main `0103c70` | granular/jojo-design-critic-a108f3 | `docs/qa/UX-02/recheck-ui-09*` | own prod server, read-only | merged to main 9 Dec (docs only, 0.36 MB): K-2, K-3, K-4 PASS on geometry and visual review; no #418 seen. Minor notes: tile headings can sit ~10 px apart when wrapping differs; two pills on a sold-out card cover the top ~50 px of the photo |
| UX-02 | Jojo — Design Critic / Opus | main (after UX-01 merge) | granular/jojo-design-critic-a108f3 | `docs/qa/UX-02/**` (JPEG ≤4 MB) | own dev server port 3005, signed out, read-only | merged to main 9 Dec (docs only, 2.4 MB JPEG, Lead verified scope/size): K-1 (P2) category names English on /sw; K-2 (P2) best-seller + sold-out pills clip on SW phone cards; K-3 (P2) SW laundry tile heading under cut-out at 390; K-4 (P3) active Kitchen tab off-screen on phones; K-5 (P3) English aria-labels on /sw. K-2/3/4 → UI-09; K-1/K-5 wording → CONTENT-07, then Frontend wiring |
| CONTENT-07 | Jojo — Content & Localisation / Opus | main (after UX-02) | granular/jojo-content-localisation-3dce0b | new `src/lib/catalogue/category-labels.ts` + test + i18n-check entry; `docs/qa/CONTENT-07/answers.md`; showroom copy only for SurfexStory caption (Q5) | unit tests only | merged to main 9 Dec (Lead reviewed): `category-labels.ts` (slug → EN/SW, fallback to data name; EN becomes sentence case "Laundry care", "Washroom"; NEW SW "Usafi wa magari" for vehicle-care), i18n-check covers it; answers Q2–Q5 incl. Surfex caption misnames EP18-A07 and its link points to the wrong category. Wiring → UI-10, UI-11 |
| UI-09 | Jojo — Frontend / Opus | after UI-08 | granular/jojo-frontend-c4b3e9 | `ProductCard.tsx`, `showroom.css` (+ tile markup if needed), `FilterTabs.tsx`/`RubberSegment.tsx`, `docs/qa/UI-09/**` | own server, GET only | merged to main 9 Dec (`0103c70`, Lead reviewed: nowrap pills + flex-wrap, FilterTabs strip-only scroll via useLayoutEffect/ResizeObserver, mobile tile grid); all geometry checks pass; 569/569 tests. Open: intermittent React #418 hydration error on EN filtered shop pages (cause unknown, not hidden) → AP-03 |
| AP-03 | Jojo — Accessibility & Performance / Opus | main `0103c70` | granular/jojo-accessibility-performance-8d8c55 | diagnosis: baseline vs pre-UI-09 `2a30ea5`, root cause, `docs/qa/AP-03/fix.patch` (applies only outside UI-10/UI-11 files) | local builds, GET only | merged to main 9 Dec (`908d9f0`, Lead reviewed): #418 PREDATES UI-09 (21/280 EN visits on `2a30ea5`, 33/280 current); cause = streamed route children suspending while `<main>` hydrates, React retry reclaiming the hydrated parent; fix = keyed `<Fragment key="route-content">` around children in `StorefrontLayout.tsx` (one line, no protected files); 0 errors in 336 fixed-build visits; product 404 + loading semantics unchanged; Lead: 576/576 tests, lint, tsc, build pass |
| UI-10 | Jojo — Frontend / Opus | after UI-09 | granular/jojo-frontend-c4b3e9 | `categoryLabel` in ShopControls/ShopView/ProductView/MobileMenu/Footer/tile eyebrows; one shared category order helper (follows `content.categoryOrder`, Kitchen key "kitchen"); delete unused `CategoryStrip.tsx`; `docs/qa/UI-10/**` | own server, GET only | merged to main 9 Dec (`7914531`, Lead reviewed): `categoryLabel` everywhere; `category-order.ts` (Owner order → default with Kitchen 2nd → unknowns last) shared by tiles, footer, filter strip; footer now built from real categories (vehicle-care only when stocked); CategoryStrip deleted; 576/576 tests, i18n 363 keys |
| UI-11 | Jojo — Frontend / Opus | after UI-10 | granular/jojo-frontend-c4b3e9 | `a11y.mainNav`, `a11y.breadcrumb`, `common.loading` EN+SW replacing literals; Surfex caption from EP18-A07 data; Surfex link → housekeeping; `docs/qa/UI-11/**` | unit tests only | merged to main 9 Dec (`068e940`, Lead reviewed): `a11y.mainNav`, `a11y.breadcrumb`, `common.loading` EN+SW replace literals (grep guard test); Surfex caption = brand + productName + packSize from EP18-A07 (hidden if missing); Surfex link → housekeeping; checkout glyphs intact; 593/593 tests, i18n 366 keys, build OK. UX-02 K-1..K-5 all addressed |
| UI-12 | Jojo — Frontend / Opus | main `068e940` | granular/jojo-frontend-c4b3e9 | delete stale `docs/qa/UI-01/render/`; "Reload page" 48 px; optional safe polish of UX-02b notes (tile heading alignment, pill overlap); `docs/qa/UI-12/**` | own prod server | merged to main 9 Dec (`19c39d8`, Lead reviewed): stale `docs/qa/UI-01/render/` removed (scripts rebuild fresh); slow "Reload page" 48 px via shared rule (168 cases); phone tile headings aligned (min-height lh); pill stack 50 → 40 px. Found pre-existing 1024 px tile text/cut-out overlaps (desktop rules untouched) → UI-13 |
| UI-13 | Jojo — Frontend / Opus | main `19c39d8` | granular/jojo-frontend-c4b3e9 | `src/views/showroom.css` tablet/desktop tile rules; measurement extended to 768/834/1024/1180/1280/1440; `docs/qa/UI-13/**` | own prod server | CANCELLED before starting (9 Dec). REVIVED + extended after UX-03 (Lead decision): CONTENT-08's longer SW Housekeeping CTA now also overlaps at 1024, so it is part of finishing the Owner-requested Kiswahili work. Fix 1 = one shared 640–1279 px tile rule (acceptance at 768/900/1024/1100/1199/1280/1440 EN+SW); fix 2 = SW CTA arrow on last line at 390/430. Running |
| UI-14 | Jojo — Frontend / Opus | main | granular/jojo-frontend-c4b3e9 | false-empty guard in admin catalogue (0 admin rows while shelf has products → error state), empty-state button → `/admin/products` "View catalogue", new key `adminCatalogue.viewCatalogue` | isolated harness | merged to main 9 Dec (`4226a06`, Lead reviewed): empty admin read → verify anonymous `product_shelf` count AND staff head count both 0, else throw into recovery (normal reads unchanged); Inventory/Media/Products/overview guarded; empty-state button → catalogue ("View catalogue"/"Tazama katalogi"); 610/610 tests, 126 browser cases, i18n 367. Known gap: if a whole catalogue is publicly hidden AND staff RLS is broken, both counts read 0 — needs a reviewed backend existence check. Pending: read-only authenticated check on real admin |
| CONTENT-08 | Jojo — Content & Localisation / Opus (xhigh) | main | granular/jojo-content-localisation-3dce0b | Kiswahili review of all new SW strings; SW values only in sw.ts / labels.ts / category-labels.ts / showroom copy; `docs/qa/CONTENT-08/**` | offline | merged to main 9 Dec (`5d3d93a`, Lead reviewed): 126 SW strings reviewed, 16 corrected (values only; no keys/EN), glossary; team review, not native sign-off. Found: P1 checkout heading "We could not complete that order" shown for UNCERTAIN/KEY_INVALID/CONFLICT; P2 EN recoveryBody asserts an order exists; P3 basket vs cart → UI-15. Three longer SW strings → UX-03 fit check |
| UI-15 | Jojo — Frontend / Opus | main `5d3d93a` | granular/jojo-frontend-c4b3e9 | neutral `checkout.attempt.needsCheckingTitle` for uncertain/key-invalid/conflict; recoveryBody EN+SW; EN basket → cart; tests per code | mocked harness | merged to main 9 Dec (`1c019ad`, Lead reviewed): `checkoutAttemptFeedback` — only VALIDATION_ERROR/CHECKOUT_REJECTED show "We could not complete that order" (red, alert); UNCERTAIN/KEY_INVALID/CONFLICT show "Your order needs checking" (neutral, status); recoveryBody says "may still be waiting"; EN basket → cart (4 strings); 646/646 tests, 30 mocked browser scenarios, i18n 368 |
| UX-03 | Jojo — Design Critic / Opus | main `5d3d93a` | granular/jojo-design-critic-a108f3 | `docs/qa/UX-03/**` | own prod server, read-only | merged to main 9 Dec (docs only): sort label + Personal care heading fit; SW Housekeeping CTA fails at 1024 alongside the open UI-12 overlaps → UI-13; K-1 confirmed fixed on /sw |
| CONTENT-09 | Jojo — Content & Localisation / Opus | after CONTENT-08 | granular/jojo-content-localisation-3dce0b | pilot Chap Chap EN+SW drafts + EP10-A02 rewrite for Owner approval; `docs/qa/CONTENT-09/**`, `docs/content/description-log.md` | docs only | merged to main 9 Dec (docs only): EP02-A02/A06 one shared EN+SW text; EP10-A02 rewrite (651 → 97 chars, 12 claims removed incl. germs/skin/sleep); log rows "checked by: Owner (pending)". Opened + starred for Owner approval. After approval: paste into Sheet, then allowlist + `queries.ts` wiring |
| BE-12 | Jojo — Backend / Opus | main | granular/jojo-backend-a8abb4 | optional `DESCRIPTION SW` Sheet column, locale-aware description writes, sync report line; no storefront wiring | offline | merged to main 9 Dec (`42ac050`, Lead reviewed): optional `DESCRIPTION SW` column (sheet → DB only, never required or appended), locale-isolated writes, blank SW never erases, staleness report line; 24 new tests; 634/634, schema check clean. Owner adds the column to the Sheet when ready (right after DESCRIPTION) |
| BE-11 (re-sent) | Jojo — Backend / Opus | main `3ab213b` | granular/jojo-backend-a8abb4 | as BE-11 above (first hand-off never ran) | authored only | merged to main 9 Dec (`7bccb8e`, Lead reviewed): BE-09 scenarios keyed; guard test now covers docs SQL + dev-only; 593/593 tests. No legacy placement calls remain outside migrations/deferred. BE-12 now running |
| CONTENT-03 | Jojo — Content & Localisation / Opus | main `c7bedb1` | granular/jojo-content-localisation-3dce0b | `docs/qa/CONTENT-03/**` | review of the 17 UI-01 keys; no dictionary edits | merged to main 9 Dec (docs only): 9 OK · 7 CHANGE · 1 OWNER-REVIEW (`products` button: back to overview vs Catalogue sync). Fixes → UI-05. All proposed SW needs native sign-off |
| UI-05 | Jojo — Frontend / Opus | main (after CONTENT-03) | granular/jojo-frontend-c4b3e9 | `adminCatalogue.*` in `en.ts`/`sw.ts`, `CatalogueStates.tsx`, UI-01 tests, `docs/qa/UI-05/**` (≤10 JPG at 390 px) | isolated UI-01 harness only | merged to main 9 Dec (`41f547c`, Lead reviewed diff): signed-out copy, 7 reviewed strings, empty-state button → `/admin` (interim, Owner decision pending); 415/415 tests, i18n 343 keys; 10 JPG ≤29 KB |
| UI-06 | Jojo — Frontend / Opus | main `41f547c` | granular/jojo-frontend-c4b3e9 | `CatalogueStates.tsx`, `CatalogueWorkspace.tsx`, admin CSS (`.admin-state-actions` only), tests, `docs/qa/UI-06/**` (≤4 JPG) | isolated harness only | merged to main 9 Dec (`868560a`, Lead reviewed diff): focus → search after either Clear (112 cases), `.admin-state-actions` buttons 48 px (140 cases), shield icon for forbidden/signed-out (56 cases); 415/415 tests. **Independently re-verified by Design (UX-01d, merged): R-1, R-2, R-3 PASS, no regressions.** Housekeeping for a later Frontend task: remove or rebuild stale `docs/qa/UI-01/render/` (3 files, 1.2 MB, built from pre-UI-05 code); optional: "Reload page" button to 48 px |
| BE-01 | Jojo — Backend / Codex | dd96ea9 | granular/jojo-backend-a8abb4 | `supabase/migrations/20261209120000_lifecycle_write_boundary.sql`, `tests/db/03-rls.test.ts`, `tests/db/17-lifecycle-bypass.test.ts`, `docs/qa/BE-01/**` | migration unapplied; live run PENDING QA-01 + lease | merged to main 9 Dec (source + offline evidence; Lead reviewed diff) |
| BE-02 | Jojo — Backend / Codex | BE-01 head | granular/jojo-backend-a8abb4 | new `supabase/migrations` (reserved 20261209121000, 20261209122000), `src/lib/commerce/**`, `tests/db/18-*.test.ts`, `docs/qa/BE-02/**` (client contract for Frontend) | port 3002; authenticated tests PENDING QA-01 | running |
| QA-01 | Jojo — QA / Codex | dd96ea9 | granular/jojo-qa-902893 | all mutation/verification scripts under `scripts/` (`verify-*`, `seed-dev-*`, `qa-*`, `import-catalogue`, `claim-first-owner`, `lib/**`), non-test helpers under `tests/db/`, `tests/qa/**`, `package.json` gate entries, `docs/qa/QA-01/**` | port 3003; isolated only; no mutation run | two checkpoints merged 9 Dec: 10 gates + direct script entry points quarantined (BLOCKED, exit 2); shared `gate-session`; insert-only Storage `project-lease`; run-owned fixtures/receipts; conservative owned-cleanup SQL; 24 isolated tests. NOT complete — no shared-data gate may run. Lead shipped `GET /api/qa/target` (`7d7cf43`). Remaining: QA-01c adapters/handshake/runbook; BE-07 scenario isolation; credentials + private bucket `qa-mutation-leases` |
| QA-01c | Jojo — QA / Codex | main sync (permitted once) | granular/jojo-qa-902893 | as QA-01 + `scripts/lib/provision-lease-bucket.mjs`, `docs/qa/QA-01/attestation-proof.md` | live GET to own server only; fakes otherwise | merged to main 9 Dec (`f888807`, Lead reviewed): attestation-bound HTTP preflight, insert-only fixture adapters, Auth adapter (deletes only own IDs), leased Vitest broker; global setup + cleanup still BLOCKED; 34/34 QA tests, 498/498 unit. Backend contracts → BE-09; keyed placement → QA-01d |
| BE-09 | Jojo — Backend / Opus (xhigh) | main `f888807`+ | granular/jojo-backend-a8abb4 | authored-only: `qa_owned_cleanup` + storage policy inspector (dev-only placement, never production), atomic run-owned customer binding (+ DB scenarios), `docs/qa/BE-09/**` | no SQL execution | merged to main 9 Dec (`ef1b89f`, Lead reviewed): all three in `supabase/dev-only/` (never auto-applied); double guard (DB GUC `app.settings.jojo_qa_environment='development'` + installation row for project `dyjhacbbedytcstxxjzl`); customer guard is a BEFORE INSERT trigger acting only on `QA-RUN:` orders (real orders untouched, no checkout rewrite); cleanup refuses all child/order deletions. QA integration → QA-01e; legacy test callers → BE-10 |
| QA-01e | Jojo — QA / Opus (xhigh) | main `ef1b89f` | granular/jojo-qa-902893 | scripts/, tests/qa/, non-scenario tests/db helpers, `docs/qa/QA-01/**` incl. new `first-run-checklist.md` | offline fakes only | merged to main 9 Dec (`f2f2226`, Lead reviewed): pre-minted run metadata on insert-only lease, bind/end lifecycle, cleanup only via `qa_owned_cleanup` RPC with receipt validation, redacted journals; `qa:leaf-smoke` entry point refuses (exit 2, verified by Lead); 58/58 QA, 569/569 unit. `docs/qa/QA-01/first-run-checklist.md` (12 steps). Leaf scenario authoring → QA-01f |
| QA-01f | Jojo — QA / Opus | main `f2f2226` | granular/jojo-qa-902893 | leaf-only scenario (1 zone, 1 customer, product only if dependency-free; no orders/media/profiles), gate stays BLOCKED; tests/qa; checklist step 12 detail | offline fakes only | merged to main 9 Dec (`1000f6f`, Lead reviewed): leaf lifecycle wired + 86/86 QA tests; gate still BLOCKED (exit 2 verified). Blocker found: DB accepts only `^\+255[67][0-9]{8}$`, no reserved test range → any test phone could be a real person's. Lead decision: first run ZONE-ONLY → QA-01g; test customers deferred until the Owner supplies a business-controlled number via Vault `QA_TEST_CUSTOMER_PHONE` |
| QA-01g | Jojo — QA / Opus | main `1000f6f` | granular/jojo-qa-902893 | zone-only default leaf plan; customer plan gated on Vault var + separate Lead change; phone never journaled; checklist step 12 | offline fakes only | merged to main 9 Dec (`2aabc8c`, Lead reviewed): default plan = one inactive run-marked delivery zone (checkout/RLS/quote/order exclusions cited); customer plan BLOCKED without Vault `QA_TEST_CUSTOMER_PHONE` + separate Lead change; phone journaled only as present/absent; `qa:leaf-smoke` still in BLOCKED_GATES (`assertGateReady` checks list first; exit 2 verified); 94/94 QA, 576/576 unit. QA code-complete for the first run — waits on Owner inputs (Supabase access, Vault keys, go-ahead) |
| BE-10 | Jojo — Backend / Opus | main `ef1b89f` | granular/jojo-backend-a8abb4 | `tests/db/07,08,09,10,13,17` → keyed RPC; repo-wide legacy-call guard test; `supabase/deferred/README.md` status | authored only | merged to main 9 Dec (`9f6e767`, Lead reviewed): all tests/db placements keyed via shared `tests/db/order-placement.ts`; repo guard test forbids legacy calls in src/tests/scripts; 569/569 unit, 41/41 QA. Missed: `docs/qa/BE-09/customer-binding.scenarios.sql` still calls legacy → BE-11. Cutover still needs deploy/drain + Lead runtime verification |
| BE-11 | Jojo — Backend / Opus | main `9f6e767` | granular/jojo-backend-a8abb4 | `docs/qa/BE-09/customer-binding.scenarios.sql` → keyed; guard test extended to docs SQL + dev-only | authored only | running |
| QA-01d | Jojo — QA / Opus | main `f888807`+ | granular/jojo-qa-902893 | `scripts/lib/concrete-fixtures.mjs`, `scripts/seed-dev-orders.mjs`, `scripts/verify-deployed-commerce.mjs` → `jojo_place_order_attempt` with journaled keys + creation receipts; `tests/qa/**`; QA README | offline fakes only | merged to main 9 Dec (`bccde1f`, Lead reviewed): fixtures/seed/verify scripts keyed-only with journaled keys + creation receipts; grep test forbids legacy `jojo_place_order` in scripts/; 41/41 QA tests, 541/541 unit. Remaining legacy callers before cutover: Backend's `tests/db/07,08,09,10,13,17`. QA idle until BE-09 contracts |
| BE-07 | Jojo — Backend / Codex | main sync (permitted once) | granular/jojo-backend-a8abb4 | `tests/db/02-auth`, `13-operations`, `14-website-and-safety` isolation; run markers/receipts in 01/07/08/09/10/13 scenario files; `docs/qa/BE-07/**` | authored only; gate stays quarantined | queued after CAT-01 |
| AP-01 | Jojo — Accessibility & Performance / Codex | dd96ea9 | granular/jojo-accessibility-performance-8d8c55 | `src/components/layout/LanguageGate.tsx`, `src/lib/a11y/modal-focus.ts`, `docs/qa/AP-01/**` | isolated Playwright matrix 8/8 (EN/SW × 390/1440 × motion); no AT/device testing | merged to main 9 Dec (Lead reviewed diff) |
| AP-02 | Jojo — Accessibility & Performance / Codex | AP-01 head | granular/jojo-accessibility-performance-8d8c55 | `next.config.ts` images block, `src/lib/admin/media.ts`, `src/lib/admin/media-actions.ts`, `src/lib/images/**` (new), `docs/qa/AP-02/**` | port 3004; local fixtures only; no Storage uploads | Lead REVIEWED 9 Dec: VP8 little-endian dimension fix correct; 162-case measurements (thumbnail 277 KB → 1.9 KB). Merge HELD: `unoptimized:false` enables Vercel image optimisation for all next/image (hosting quota/cost = Owner decision) → AP-02b makes it opt-in via `NEXT_IMAGE_OPTIMIZATION=on`, default off; then merge |
| AP-02b | Jojo — Accessibility & Performance / Opus | main `bccde1f`+ | granular/jojo-accessibility-performance-8d8c55 | `next.config.ts` (default off, env opt-in), `src/lib/images/config.test.ts`, `docs/qa/AP-02/report.md` | no spend, no external calls | merged to main 9 Dec with AP-02 (`02a2319`, Lead reviewed): optimiser OFF by default, opt-in only with `NEXT_IMAGE_OPTIMIZATION=on` (remotePatterns limited to project public storage); VP8 fix live; 563/563 tests, lint, tsc, full `npm run build` (Lead) pass. Owner decision pending: enable optimisation (estimate ~200 sources / ~1,000–1,200 variants; see `docs/qa/AP-02/report.md` "Turning it on") |
| UX-01 | Jojo — Design Critic / Claude Max | dd96ea9 | granular/jojo-design-critic-a108f3 | `docs/qa/UX-01/**` only | port 3005; signed-out captures; admin BLOCKED (no staff account) | running |
| SEO-01 | Jojo — SEO Researcher / Claude Max | dd96ea9 | granular/jojo-seo-researcher-8d507a | `src/app/robots.ts`, `src/app/sitemap.ts`, 6 utility `page.tsx` metadata, `src/lib/seo/{origin,robots-policy,route-metadata,sitemap}.ts` + tests, `hreflangAlternates` in `src/lib/i18n/config.ts`, `docs/qa/SEO-01/**` | rendered heads on staging; production rows source-only (no production origin yet) | merged to main 9 Dec (Lead reviewed diff). `sw-TZ` kept as the single locale-code policy |
| SEO-02a | Jojo — SEO Researcher / Claude Max | SEO-01 head | granular/jojo-seo-researcher-8d507a | `src/lib/seo/product-schema.ts` + test, `docs/qa/SEO-02/**` | fixtures only; no page wiring until CAT-01 | merged to main 9 Dec (`d53f5db`, Lead reviewed builder): pure Product/Offer JSON-LD builder, 43/43 SEO tests; `docs/qa/SEO-02/description-fallback.md` → Content (CONTENT-04, queued); SEO-02b page wiring waits for CAT-01 merge + CONTENT-04 |
| CONTENT-04 | Jojo — Content & Localisation / Opus | main `d53f5db` | granular/jojo-content-localisation-3dce0b | `docs/qa/CONTENT-04/**` | review of SEO-02 description contract; recommendations only | merged to main 9 Dec (docs only). Fallback confirmed; no approval migration for pilot; `DESCRIPTION SW` Sheet column; names stay English; `usage_notes` hidden. **BLOCKER:** EP10-A02 description claims "bacteria, viruses and germs" — do not wire `queries.ts` descriptions until rewritten/cleared. Owner Q1–Q4 in `docs/qa/CONTENT-04/response.md` |
| CONTENT-05 | Jojo — Content & Localisation / Opus | main (after CONTENT-04) | granular/jojo-content-localisation-3dce0b | new `src/lib/i18n/content.ts` + test, import swap in `src/lib/seo/product-schema.ts` (behaviour-identical), `src/lib/domain/content.ts` per-row helper, `docs/I18N.md` | unit tests only | merged to main 9 Dec (`4e7dc35`, Lead reviewed diff): `resolveLocalised` now in `src/lib/i18n/content.ts` (re-exported from product-schema, behaviour-identical); unused per-row `resolveContent` retired; rule in `docs/I18N.md`; 423/423 tests. SEO to note the import move in SEO-02b |
| CONTENT-06 | Jojo — Content & Localisation / Opus | after CONTENT-05 | granular/jojo-content-localisation-3dce0b | `docs/content/description-guide.md`, `docs/content/description-log.md`, 2 link lines in `docs/I18N.md` | docs only | merged to main 9 Dec (docs only): one-page managers' guide (`docs/content/description-guide.md`, starred for Owner) + review-log template; linked from `docs/I18N.md`. Content now idle pending Owner Q1–Q4 and UX-02 English-leakage findings |
| CAT-01 | Jojo — Backend / Codex | BE-02 head | granular/jojo-backend-a8abb4 | payable-price resolver in `src/lib/commerce/**`, minimal price-field edit in `src/lib/catalogue/queries.ts` (coordinate with CONTENT-02), `tests/db/19-*.test.ts` (authored), `docs/qa/CAT-01/**` | port 3002; no live price queries | Lead REVIEWED + ACCEPTED 9 Dec with BE-02 and BE-07 (price = coalesce(offer, price) on cards/cart, DB CHECK guarantees no throw; admin editor uses `getAdminCatalogue`, unaffected; keyed RPC service_role-only, private store, `search_path=''`; last-Owner CLI test replaced by explicit BLOCKED failure). Merge conflicted in `queries.ts` (import line vs CONTENT-02) → BE-08 reconcile + move cutover to `supabase/deferred/` running. **GATE: main must not be pushed/deployed until Frontend keyed client (BE-02 contract) ships and `20261209121000` is applied** |
| BE-08 | Jojo — Backend / Opus | main `868560a`+ | granular/jojo-backend-a8abb4 | `src/lib/catalogue/queries.ts` (keep both), `supabase/deferred/**` (cutover moved, README), BE-02 docs, `tests/db/18` scenario 10, `docs/qa/BE-07/unit-tests.txt` UTF-8 | no SQL, no deploy | merged to main 9 Dec (`f1ee53d`, Lead verified): queries.ts keeps BADGE_LABELS + cataloguePriceFields; cutover moved to `supabase/deferred/checkout_attempt_cutover.sql` (re-timestamp on promotion); only `20261209121000` in migrations; 488/488 tests, lint, tsc, schema:check clean |
| UI-07 | Jojo — Frontend / Opus (xhigh) | main `f1ee53d` | granular/jojo-frontend-c4b3e9 | `src/views/CheckoutView.tsx`, new `src/lib/commerce/attempt-client.ts` + tests, `checkout.attempt.*` keys EN+SW, `docs/qa/UI-07/**` | mocked server action harness; no real orders | Lead REVIEWED + ACCEPTED 9 Dec (4 commits up to UI-07 report; 520 unit tests, 20 mocked browser scenarios EN/SW): key minted only on submit and persisted before dispatch; unresolved attempt resends saved intent; correctable keeps key; conflict needs explicit choice; timeout/odd response = uncertain; corrupt/unavailable storage disables submit with message; confirmation rendered before cart cleared. MERGED to main 9 Dec together with UI-08; Lead restored the flattened glyphs (`b8b2c8d`). SW strings need native review |
| SEO-02b | Jojo — SEO Researcher / Opus | main `f1ee53d` | granular/jojo-seo-researcher-8d507a | both product routes (unknown slug → 404; JSON-LD via `productOfferFields`, no description, EN name), `src/lib/seo/**`, `docs/qa/SEO-02/**` | local prod build on own port, GET only | merged to main 9 Dec (`6c90943`, Lead reviewed): server-rendered Product/Offer JSON-LD on EN/SW product pages (payable price = page price, no description, EN name); 498/498 tests. Unknown slug still 200+noindex (loading.tsx Suspense) → option C = UI-08; option B (`dynamicParams=false`) REJECTED (runtime publishing). Pending: a person runs Rich Results Test (code mode) on `docs/qa/SEO-02/rendered/` captures |
| UI-08 | Jojo — Frontend / Opus | after UI-07 | granular/jojo-frontend-c4b3e9 | storefront route-group restructure so no loading.tsx wraps `product/[slug]` (git mv; URLs unchanged), `docs/qa/UI-08/**` | local prod build, GET only | merged to main 9 Dec (Lead reviewed: 14 pure renames into `(browse)` route groups; URLs unchanged; Lead `npm run build` passes; 541/541 tests, tsc/lint clean). Unknown product slugs now 404 in EN/SW without `dynamicParams`; SEO-02 precondition 3 met |
| CONTENT-01 | Jojo — Content & Localisation / Claude Max | dd96ea9 | granular/jojo-content-localisation-3dce0b | `docs/qa/CONTENT-01/**` (contract, fixtures, questions, implementation brief, read-only flag reader) | runtime evidence from port 3007 (GET only) | merged to main 9 Dec. Part 1 (9 dead/misleading controls) → Frontend task after UI-01 per `docs/qa/CONTENT-01/implementation-brief.md`; Part 2 Q1–Q4 await the Owner |
| CONTENT-02 | Jojo — Content & Localisation / Claude Max | CONTENT-01 head | granular/jojo-content-localisation-3dce0b | `src/lib/catalogue/queries.ts` (labels only), `src/lib/catalogue/labels.ts` + `collections.ts` (new), showroom copy module, `scripts/i18n-check.mjs`, Kitchen availability in `Showroom.tsx` / `Footer.tsx` / `ShopView.tsx`, badge render point, `docs/qa/CONTENT-02/**` | port 3007; unit tests + rendered checks | merged to main 9 Dec (`77b6023`, Lead reviewed diff). i18n check 342 keys in sync; 22/22 tests. Kiswahili badge labels ("Inayouzwa zaidi", "Imechaguliwa") await Owner/native review; HomeView + ShopControls wiring → UI-04 |

Record format for later claims:

```text
Task ID | worker/account | base commit | branch/worktree | owned paths
Runtime dependencies / test lease | status | result commit / evidence
```

Workers return reports; Lead alone edits this queue. Move completed work into a
short dated checkpoint with its evidence link. Do not leave a task marked running
when it is blocked, or label a source finding fixed before its acceptance passes.
