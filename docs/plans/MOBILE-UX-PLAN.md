# Mobile UX — make the shop easy and appealing on phones (review → improve → rate → repeat)

*Lead, 19 December 2026. Owner: "you need to make it a lot more user friendly and appealing on mobile, please go through the website, look at how it can be improved, test it, rate it, fix it and repeat."*

Builds on the responsiveness work (docs/plans/MOBILE-RESPONSIVE-PLAN.md), which made everything fit. This round is about how it **feels**: clarity, ease, thumb comfort and visual appeal.

## Rules
- **Laptop stays exactly as approved** (≥ 1024 px pixel-identical before/after).
- Customer website only (no admin).
- Same products, prices, copy and brand; improvements are layout, hierarchy, interaction and polish on phones.
- Every round: review → improve → test → independent rating. Repeat until every page scores **≥ 9/10**.

## Mobile UX rubric (each 0–10; page score = average)
1. First impression and visual appeal above the fold
2. Clear hierarchy: obvious what to do next
3. Navigation and findability (menu, search, categories)
4. Thumb-friendliness (reach, tap sizes, key actions near the bottom)
5. Readability (type sizes, contrast, line length)
6. Product presentation (photos, prices, badges)
7. Path to purchase (add to cart → checkout friction)
8. Feedback and delight (tap feedback, loading, smooth motion)
9. Consistency and polish (spacing, alignment, radii)
10. Performance feel (no jank, no layout shift, fast images)

## Round 1

| Step | What | Worker | Status |
|---|---|---|---|
| R1-REVIEW | Full mobile UX review of every page, scores, prioritised improvements, mobile design rules | Design Critic | sent |
| R1-BUILD | Improvements split by area | area workers | after review |
| R1-RATE | Independent re-rating | Backend | after build |

## Scores

| Page | Round 1 before | Round 1 after | Round 2 after |
|---|---|---|---|
| Home | 7.8 | | |
| Shop (all products) | 6.8 | | |
| Category / brand filtered | 6.9 | | |
| Search | 6.8 | | |
| Product page | 7.2 | | |
| Cart drawer | 8.1 | | |
| Cart page | 7.8 | | |
| Checkout | 6.4 | | |
| Track order | 7.3 | | |
| Contact | 6.2 | | |
| Menu + language | 7.4 | | |
| 404 | 7.8 | | |
| **Whole site** | **7.2** | | |

Review: docs/qa/MOB-UX-R1-REVIEW/REPORT.md (74 screenshots, P1/P2/P3 list, mobile design rules).

## Round 1 build (all below 1024 px; laptop pixel-identical)

| Area | Items | Worker | Status |
|---|---|---|---|
| NAV | P1-5 bottom dock (Home · Shop · Search · Cart · Help), P1-6 search that sells, P1-10 one bottom-bar system + richer menu; P2: cart badge bump, swipe-down to close, dismissible announcement | Frontend | **merged**. Worker's own scores: Menu 7.4→9.0, Search 6.8→9.2, Cart drawer 8.1→9.1. 24/24 touch runs EN/SW, laptop 0 px difference on 15 pairs. Report: `docs/qa/MOB-UX-R1-NAV/REPORT.md` |
| PDP | P1-1 price + Add on first screen, sticky Add bar; P2: photo zoom, "Goes Well With" rail, collapsed delivery card | Design Critic | **merged** after reconciling with SHOP (the clash was only in the imports, both sides kept). Worker's own score 8.7. The dock and Add bar hand over correctly in 5/5 runs; overlays sit above both 20/20; laptop 0/6 changed pixels. On arrival the Add bar, not the dock, holds the bottom slot, because the inline row starts below the fold. Report: `docs/qa/MOB-UX-R1-PDP/REPORT.md` |
| SHOP | P1-2 sticky filter bar + Filter & Sort bottom sheet, P1-3 24 at a time + Show More + back-to-top, P1-4 better cards; P2: skeletons, image sizes | Accessibility & Performance | **merged**. Worker's own scores: Shop 6.8→9.0, Category/brand 6.9→9.1. First page is 5,755 px tall (was 21,056), 24/24 touch checks pass, Back restores the exact spot, laptop 0 px difference. Report: `docs/qa/MOB-UX-R1-SHOP/REPORT.md` |
| HOME-B | P2: shelf 2.3 cards + progress + 44 px arrows, Surfex poster + no preload, compact ordering stepper, footer accordions, full-width closing CTA | SEO Researcher | **built**. Worker's own scores: Shelf 7.7→8.8, Surfex 8.7→9.0, Ordering 7.2→9.0, Closing 7.9→9.1, Footer 6.6→9.0. Laptop 0 px outside known animation noise. **Merged** after reconciling with HOME-A: both CSS blocks kept. A doubled bottom gap was found and fixed; only NAV's shared reserve remains, and the gap measures 56 px. Shelf cards match /shop. Laptop 0 px outside the known Shop By Need animation noise. Report: `docs/qa/MOB-UX-R1-HOME-B/REPORT.md` |
| FLOW | P1-7 checkout sticky total + steps + time chips + keyboard hints + remember details (opt-in), P1-8 contact leads with ways to talk; P2: cart sticky checkout, order received, track remembers | Content & Localisation | **merged**. Worker's own scores: Cart page 7.8→9.5, Checkout 6.4→9.5, Track 7.3→9.5, Contact 6.2→9.5. Laptop 15/15 identical; checkout validation, pricing and order placement untouched. Report: `docs/qa/MOB-UX-R1-FLOW/REPORT.md` |
| HOME-A | P1-9 category chips + trust row in the first screen; P2: larger slide dots | QA | **merged**. Worker's own estimate 9.0 (hero + Shop By Need), 28/28 touch checks, laptop 0 px difference. Report: `docs/qa/MOB-UX-R1-HOME-A/REPORT.md` |
| R1-RATE | Independent re-rating with the same rubric + integration checks + laptop parity vs `2abeebc` | Backend | **done**: whole site **7.21 → 8.15**, no page at 9 yet. The workers' own ~9 scores were too generous. Report: `docs/qa/MOB-UX-R1-RATE/REPORT.md` |

**Independent R1 scores:** Home 8.3 · Shop 8.1 · Category/brand 8.2 · Search 8.8 · Product 7.8 · Cart drawer 8.6 · Cart page 8.4 · Checkout 7.9 · Track 7.8 · Contact 7.1 · Menu 8.6 · 404 8.2.

**Laptop gate FAILED (live since `2d2186a`):**
- Mobile transitions run during desktop page loads (card shadows). At rest most screens match.
- Two small differences remain with transitions off: the checkout area picker text, and the header cart badge.
- Being fixed as R2-P0.

## Round 2 (dispatched 2026-12-20)

| Area | Items | Worker | Status |
|---|---|---|---|
| R2-P0 LAPTOP | Find and fix every ≥1024 px difference against `2abeebc`. Commit a reusable comparison script. | Backend | **merged: PASS.** All 16 non-Home cases match pixel for pixel (full-page, transitions-off and viewport). Home differs only in the hero animation, matching its own repeat noise. **Cause:** the full-page screenshot briefly squeezes the page to 1 px wide, which made four phone-only rules fire (card shadow, sort fade, checkout area fade, cart-badge bump). Shoppers on a laptop most likely never saw it, but the rules are now guarded anyway. Comparison script: `docs/qa/MOB-UX-R2-LAPTOP/parity.mjs`. Ships with the R2 release. |
| R2-BARS | Bottom bars hand over cleanly with never two showing at once; product sizes and prices visible above the Add bar; Add on the first screen in short landscape; the Shop up-arrow no longer overlaps "+"; dark footer through the dock space | QA | **merged: 5/5 PASS.** 0 frames with two bars visible out of 422 sampled; the page always records which bar is showing correctly; sizes and prices sit above the Add bar at 360 and 390; sticky Add in short landscape; the Shop up-arrow moved into the toolbar (0 collisions in 106 positions); dark footer down to the bottom. Laptop: 18/18 viewport matches, 17/18 full-page (the 1280 drawer once loaded a photo off-screen differently, and a repeat matched). Report: `docs/qa/MOB-UX-R2-BARS/REPORT.md` |
| R2-FLOW | Checkout: time not pre-selected (no choice still counts as No Preference), chips grouped, subtotal shown while delivery is pending. Contact: a genuine general contact route (no placeholders). Cart page, Track and 404 polish. | Content | **merged** (the Lead combined the Title Case label list). Worker's own estimates: Checkout 7.9→9.0, Contact 7.1→8.3, Cart page 8.4→9.1, Track 7.8→8.8, 404 8.2→9.1. Laptop 0 new differences. Contact and Track can only reach 9 once real WhatsApp and phone numbers are entered in Admin → Settings. Report: `docs/qa/MOB-UX-R2-FLOW/REPORT.md` |
| R2-POLISH | Search result layout and quantity, a bigger cart drawer remove button and higher-contrast prices, menu scroll hint and language marker, active brand shown in the sticky controls | SEO Researcher | **merged.** Worker's own estimates: Search 8.8→9.2, Cart drawer 8.6→9.1, Menu 8.6→9.0, Category/brand 8.2→8.8–9.0. Laptop 0 new differences. **Deferred:** scent names cut off on two-line product cards (`ProductCard.tsx`); the brand pill overlaps content in landscape. Report: `docs/qa/MOB-UX-R2-POLISH/REPORT.md` |
| R2-RATE | Independent re-rating after R2 (same rubric, integration checks, laptop parity via `parity.mjs`) | Accessibility & Performance | **done: 8.15 → 8.38.** Search 9.0, Cart drawer 8.9, Menu 8.7, Cart page 8.6, 404 8.5, Home 8.4, Checkout 8.4, Shop 8.3, PDP 8.3, Track 8.1, Category/brand 7.8 (down: the brand pill covers the first title), Contact 7.6 (8.8 once real numbers exist). Integration checks 6/7 pass; landscape PDP prices fail. Laptop PASS after repeat controls. Report: `docs/qa/MOB-UX-R2-RATE/REPORT.md` |

## Round 3 (dispatched 2026-12-20)

| Area | Items | Worker | Status |
|---|---|---|---|
| R3-PRODUCT | P1: brand pill moved inside the sticky controls (no overlap); PDP landscape summary with prices above the bar; 360 bigger bottle; 390 no half-visible second Add | QA | **merged.** Brand chip inside sticky controls; 360 bottle 39→72 px; 0 double-bar frames of 1,248; laptop 18/18. Report: `docs/qa/MOB-UX-R3-PRODUCT/REPORT.md` |
| R3-CARDS | P1: scent on its own line on cards (shelf, rail and search too); P2: cart drawer scroll cue at 360; cart page single Continue Shopping and alignment | Frontend | **merged.** 10/10 touch configs EN+SW; laptop 0 reproducible differences. Report: `docs/qa/MOB-UX-R3-CARDS/REPORT.md` |
| R3-FLOW-A | Checkout step cue (bar names the current step's next action, focuses first incomplete field) + time-group scroll; Track at 360 | Design Critic | **merged.** Worker's own: Checkout 8.4→8.6, Track 8.1→8.6 (no redundant badge, fields above dock, help beside hint, retry after a failed lookup, EN+SW). No order submitted. Report: `docs/qa/MOB-UX-R3-FLOW-A/REPORT.md` |
| R3-FLOW-B | Short-phone Home (pack above dock, scrollable chip strip); landscape menu gaps; 404 short phone | Accessibility & Performance | **merged.** Worker's own estimates: Home 8.4→8.8, Menu 8.7→8.9, 404 8.5→8.9. Distant carousel images deferred. 0 double bars in 6,829 frames; laptop 0 reproducible differences; 908 i18n keys. Report: `docs/qa/MOB-UX-R3-FLOW-B/REPORT.md` |
| Owner | Enter real WhatsApp and phone numbers in Admin → Settings (Contact 7.6 → about 8.8) | Owner | waiting |
| R3-RATE | Independent re-rating | Accessibility & Performance | **done: 8.38 → 8.50.** Search 9.0, Cart drawer 8.9, PDP 8.7, Cart page 8.7, Menu 8.7, Shop 8.6, 404 8.5, Home 8.4, Category/brand 8.4 (up from 7.8: overlap fixed, 432/432 positions clear), Checkout 8.4, Track 8.1, Contact 7.6. Laptop PASS. Report: `docs/qa/MOB-UX-R3-RATE/REPORT.md` |

## Round 4 (dispatched 2026-12-20, from R3-RATE recommendations)

| Area | Items | Worker | Status |
|---|---|---|---|
| R4-CARDS | Product type up to two lines + full scent + size on all 95 cards; both drawer suggestions fully visible at 360; cart page subtotal vs pending delivery + quantity feedback | Frontend | **merged.** Full product type now wraps to two lines (was clipped on 14 of 95 cards at 360); both drawer suggestions fit at 360; cart bar labels merchandise subtotal, quantity changes confirmed on the line. Worker's own: Shop 8.6→9.0, Category 8.4→8.8, Drawer 8.9→9.0, Cart 8.7→9.0. Laptop 20/20. Report: `docs/qa/MOB-UX-R4-CARDS/REPORT.md` |
| R4-BROWSE | Shop 360 space above Filter & Sort; landscape brand chip combined with filter count; PDP explicit zoom + trimmed narrow pack photos | QA | **merged.** Worker's own scores: Category/brand 8.4→8.8, PDP 8.7→9.0 (labelled zoom in EN+SW, narrow bottle 53% larger, prices clear). Laptop 26/26, 0 double bars in 1,263 frames. Report: `docs/qa/MOB-UX-R4-BROWSE/REPORT.md` |
| R4-RATE | Integration checks on combined main, then independent re-rating after R3-FLOW and R4 | SEO Researcher | rating |

**R2 LIVE:** `dpl_EpfD7YLbaAVuXMqfVLgdYt5VuQJx`, commit `014b415e`. Smoke check passed: all main pages 200 with the dock where expected (EN and SW), 404 for unknown pages, unknown admin pages redirect to sign-in.
**All R2 merged** at `014b415e`. Checks: tsc, eslint, i18n (906 keys), 1,043 tests, build against the local database. Also includes the admin motion foundation (A1 + A2), which keeps settled screens pixel-identical.

Each R2 build must show zero new laptop differences against main. R2-P0 owns the comparison against the `2abeebc` baseline.

**Before launch (added 2026-12-20):**
- Empty live `public.web_events`. Workers' test browsing on builds connected to the live database added anonymous test visits there.
- Replace the hosted Supabase secret key and the personal access token. Both were printed in the terminal by a Lead test command.
- Every worker must run `. ./scripts/dev/Use-LocalSupabase.ps1` before building.

**All six merged.** Combined checks pass: tsc, eslint, i18n (899 keys), 1,033 tests, production build. **LIVE:** `dpl_GmRGBL2Yh4t1sPE7fgi7SRaNcTe3`, commit `2d2186a`, released 2026-12-20. Smoke check passed: Home, Shop, SW Home and SW Shop all 200 with the dock; Cart, Checkout and Contact 200 (Cart and Checkout use their own bottom bars); Track Order 200; admin sign-in 200; unknown pages give a proper 404 in EN and SW; unknown admin pages redirect to sign-in.

**Earlier fixes from MOB-VERIFY**
- Shop By Need gap on short phones with the cart open: **merged** (`d1d2a286`). The smallest gap is now 22.75 px (it was −1.25 px), all 160 phone cases are clean, and laptop screens are unchanged. Report: `docs/qa/MOB-HOME-A/REPORT.md`.
- Checkout field hidden by the phone keyboard: **merged**. The focused field stays visible above the keyboard and any bottom bar on Checkout, Track and Contact. Laptop 9/9 identical; the worker rates Checkout's keyboard handling 10. Report: `docs/qa/MOB-FLOW/REPORT.md`.
- QA's scratch files (`r1.cjs`, `r11280.showroom-hero.png`) were removed in its final commit. Nothing left to clean up.
- **For the rating step:** the dock hides while you scroll down. At the very bottom of the homepage, its 56 px space then shows as a light strip under the dark footer. Judge whether that looks unfinished; if so, Round 2 should colour it to match the footer or drop it while the dock is hidden.
- **For the rating step:** HOME-A tested the dock's space with a stand-in. Check the real dock together with the category chips and Shop By Need once NAV is merged.

## Decisions
- **One bottom bar at a time** on phones: shared contract `src/components/layout/bottom-bar.ts` (Lead) — dock by default; product-page Add bar and checkout total bar claim the slot.
- **WhatsApp / Call buttons** only appear when a real number is set in admin (never the placeholder).
- **"Remember my details on this phone"** at checkout is **opt-in** (unticked by default) because phones are often shared.
- Search "popular" chips come from real best sellers and categories, never invented terms.
