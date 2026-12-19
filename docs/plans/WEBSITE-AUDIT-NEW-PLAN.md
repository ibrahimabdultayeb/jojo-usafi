# Website audit (new version) — 30-item checklist

*Lead, 19 December 2026. Source (read-only): `Jojo Usafi User Website Audit — New.txt`. Every item is checked by the worker that builds it, rechecked by the worker after finishing, verified again in a separate QA pass on the combined build, and finally rechecked by the Lead.*

**Release:** the Owner said "go live" with 28/30 independently passed. LIVE on 19 Dec via `dpl_Dpo8mgEKZy2vqop3CWn2Y2aArJAF` (commit `96c16d4`), straight to production. Smoke-checked: 10 routes/assets 200; homepage shows Title Case need cards and the new pictures; Three Moments and the ordering sentence are gone in EN and SW. Follow-up release with the item 27 and 29 fixes (independently verified, 30/30 PASS) LIVE via `dpl_CwPnQ8bTYBpf5bLjuarevAQnu9EF` (commit `13f06d5`); live homepage serves the new build with "Expand Video" and Title Case need cards.

## Work packages

| Package | Items | Worker | Status |
|---|---|---|---|
| SF-NAV — header, side menu, search, cart close, shared arrow animation | 7, 8, 9, 10, 12, 13, 14, 15, 16, 19 (+ verifies 11) | Frontend | ✅ merged (`93f6174`) |
| SF-PDP — product detail page | 1, 2, 4, 5 | Design Critic | ✅ merged after rework (item 5 redone, labels reconciled) |
| SF-SHOP — product cards, scroll return, buttons, category loading, breadcrumbs | 3, 17, 18, 20, 21 | Accessibility & Performance | ✅ merged (`ef3c326`); homepage-shelf part of item 3 queued to SF-HOME-A |
| SF-LABELS — Title Case labels across the website (EN + SW), incl. category titles | 6, 11 | Content & Localisation | sent |
| SF-ASSETS — new Multix hero cutout; five Shop-by-need pictures | 22, 25 (pictures) | Backend | ✅ merged (`6ca0a00`) |
| SF-HOME-A — featured products, Surfex video, remove Three moments, ordering progress, remove ordering text | 26, 27, 28, 29, 30 (+ item 3 shelf) | SEO Researcher | ✅ merged (`a628075`) incl. item 3 shelf hover; item 27 small-screen rework running |
| SF-HOME-B — Shop-by-need colours and scroll-driven tilt carousel | 24, 25 | QA | ✅ merged (`c132273`): SF-ASSETS pictures + palette, contrast 12.9–14.0:1 |
| SF-HERO — hero product buttons | 23 (+ item 11 browser check) | Frontend | ✅ merged (`6e7449b`) |
| SF-VERIFY — independent check of all 30 items on the combined build | 1–30 | Backend | ✅ **30 PASS / 0 FAIL** (`2dc64f4`) after fixes for 20, 27, 29; label strays fixed; no regressions |

## Item tracker

| # | Item (short) | Package | Built | Worker recheck | QA verify | Lead recheck |
|---|---|---|---|---|---|---|
| 1 | Animate product-page dropdowns | SF-PDP | ✅ merged | ✅ rechecked after merge | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 2 | Product-page quantity stepper (type, − left, + right) | SF-PDP | ✅ merged | ✅ rechecked after merge | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 3 | Product cards: keep glow, no lift | SF-SHOP | ✅ merged (shop, related, homepage shelf) | ✅ shop + shelf rechecked | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 4 | Less space between brand and product name | SF-PDP | ✅ merged | ✅ rechecked after merge | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 5 | Image bottom aligns with Delivery & Payment card | SF-PDP | ✅ merged (frame follows info column; thumbs below) | ✅ 5 product types × 4 widths × EN/SW; Lead viewed | ✅ PASS (SF-VERIFY) | ✅ viewed level-bottom shots |
| 6 | Title Case labels site-wide | SF-LABELS | ✅ merged (~340 labels EN+SW, guard test) | ✅ pass 2 scan | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 7 | Search dropdown scrollbar flash | SF-NAV | ✅ merged | ✅ fresh-load recheck EN+SW | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 8 | Menu icon: circle always visible, own hover colour | SF-NAV | ✅ merged | ✅ fresh-load recheck EN+SW | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 9 | Menu: no horizontal scrollbar on category hover | SF-NAV | ✅ merged | ✅ fresh-load recheck EN+SW | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 10 | Menu: fill empty top-left beside Close | SF-NAV | ✅ merged | ✅ fresh-load recheck EN+SW | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 11 | Menu: Title Case category titles | SF-LABELS (SF-NAV verifies) | ✅ merged (category-labels.ts) | ✅ menu checked in browser EN+SW (SF-HERO) | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 12 | Menu: language section background | SF-NAV | ✅ merged | ✅ fresh-load recheck EN+SW | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 13 | Menu: category section background | SF-NAV | ✅ merged | ✅ fresh-load recheck EN+SW | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 14 | Menu: underline words only on hover, no wide rectangle | SF-NAV | ✅ merged | ✅ fresh-load recheck EN+SW | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 15 | Menu: up-right arrows with forward swap animation | SF-NAV | ✅ merged | ✅ fresh-load recheck EN+SW | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 16 | Menu stays open after language change | SF-NAV | ✅ merged | ✅ fresh-load recheck EN+SW | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 17 | Shop: return to previous scroll position | SF-SHOP | ✅ merged | ✅ two bilingual passes | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 18 | Start-shopping animation only on Start shopping | SF-SHOP | ✅ merged | ✅ two bilingual passes | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 19 | Cart: no outline flash on Close | SF-NAV | ✅ merged | ✅ fresh-load recheck EN+SW | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 20 | Category filter: loader inside clicked button | SF-SHOP | ✅ merged | ✅ two bilingual passes | ✅ PASS on independent recheck (32 trials, `09cb367`) after fix `46d93ae` | ✅ verifier evidence reviewed |
| 21 | Breadcrumbs: larger, links, subtle hover | SF-SHOP | ✅ merged | ✅ two bilingual passes | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 22 | Hero: new Multix can | SF-ASSETS | ✅ merged (approved Lemon Fresh v5 cutout) | ✅ repeat checks | ✅ PASS (SF-VERIFY) | ✅ viewed hero |
| 23 | Hero: circular buttons that grow to "View Product" | SF-HERO | ✅ merged | ✅ two passes + post-merge recheck EN/SW; Lead viewed hover frame | ✅ PASS (SF-VERIFY) | ✅ viewed hover frame |
| 24 | Shop by need: better colour scheme | SF-HOME-B | ✅ merged (blue, yellow, lavender, mint, pink) | ✅ two bilingual passes | ✅ PASS (SF-VERIFY) | ✅ viewed cards |
| 25 | Shop by need: five pictured cards, scroll-driven tilt carousel | SF-HOME-B + SF-ASSETS | ✅ merged (pictures + scroll-driven tilt, arrows, bars) | ✅ two bilingual passes; Lead viewed tilt frames | ✅ PASS (SF-VERIFY) | ✅ viewed tilt frames |
| 26 | Featured products: pinned horizontal scroll | SF-HOME-A | ✅ merged | ✅ recheck PASS | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 27 | Surfex: bigger video, expand, centred text, hold | SF-HOME-A | ✅ merged: pinned on every viewport (390–1920), touch scroll chains | ✅ worker recheck 8 viewports EN/SW | ✅ PASS on independent recheck (32 combos + touch) after fix 3 | ✅ viewed expand + 374/374 measurements true |
| 28 | Remove "Three moments from an order" | SF-HOME-A | ✅ merged | ✅ recheck PASS | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
| 29 | Ordering progress: start visible, finish earlier | SF-HOME-A | ✅ merged | ✅ recheck PASS | ✅ PASS on independent recheck (0% at first visibility → 100% at the band) | ✅ 374/374 measurements true |
| 30 | Remove "No account or card details needed…" | SF-HOME-A | ✅ merged | ✅ recheck PASS | ✅ PASS (SF-VERIFY) | ✅ verifier evidence reviewed |
## Owner feedback round 2 — after seeing the live site (19 Dec)

| Package | Owner's words | Worker | Status |
|---|---|---|---|
| OWNER-R2-A | "revert these sections to what it was before, the curated shelf, just update it so that it has a nice proper scroll bar" — Featured products shelf and Surfex back to the pre-audit versions (undo items 26 and 27); shelf gets a nicely designed visible scrollbar; keep item 3 (no lift), 28, 29, 30 and Title Case text | SEO Researcher | ✅ merged — shelf + Surfex back to pre-audit; custom brand scrollbar (drag, track click, keys); Lead viewed shelf frame |
| OWNER-R2-B | "what if it was full screen and the text would sit on the left with the mockups on the right and it switches. use a better colour scheme please that matches the theme" — Shop by need as a full-screen scroll-switching showcase, navy/blue theme palette | QA | ✅ merged (`c821c21`) — full-screen blue scenes, text left / mockup right, phone stacked; Lead viewed 1440 + 390 SW; confirm real header in final check |

| OWNER-R2-C | "please remove the why jojo section, we dont need it" — remove Why Jojo section, its copy and its admin Website switch (DB column and draft key untouched) | SEO Researcher (after R2-A) | ✅ merged — section, copy and admin switch removed (DB untouched); item 29 progress still passes; Lead viewed after frame |

| OWNER-R2-D | "the transition where the button change widths … extremely smooth … switch between variants … smooth, if the picture needs to load … a loader in the center and instead of snapping me back to the top, simply slide me up smoothly" — product page add-to-cart width animation and variant switching | Design Critic | ✅ merged — coordinated width glide, prefetch + cross-fade + centred loader + eased scroll; items 1, 2, 4, 5 rechecked |

| SF-VERIFY-R2 | independent check of R2-A/B/C/D + regression of audit items on the combined build | Backend | ✅ done (`249eb76`): 15 PASS, 2 FAIL → Lead ruling: R2-A Surfex sticky stage = faithful revert (cd16185 has the same sticky rule; "no pinning" was a Lead brief error) → PASS; R2-D reduced-motion blank frame → fix sent to Design Critic, then recheck |

**Round 2 LIVE** (Owner: "JUST PUSH WHAT YOU CAN RIGHT NOW AND THEN POST THE NEXT UPDATE TOO"): `dpl_HFZQk7ca7EPWfgSLwiXxm5YWbbC6`, commit `7aa1561` — R2-A, R2-B, R2-C, R2-D live; live homepage checked (Shop By Need + Curated Shelf present, Why Jojo and Surfex expand gone). Next update LIVE: R2-D reduced-motion blank-frame fix via `dpl_Eybr7mn2AWh72Trh9kCuojwRBPZ1` (commit `5617ea6`); product page 200 on the new build; independent after-release recheck ✅ PASS (32/32 switches, 4,109 frames, zero blank frames; `c593cf5`). Round 2 complete.

Plan: all are checked by their workers, then independently, then by the Lead, then released (Owner prefers going live directly).

## Owner feedback round 3 — Shop by need pictures and colours (19 Dec)

Owner: "I LOVE THE ANIMATION IT IS ALMOST PERFECT" — keep layout and motion.

| Package | What | Worker | Status |
|---|---|---|---|
| OWNER-R3-A | Recompose all five pictures as real product groups on one surface, true relative sizes, own contact shadows, one light direction, small depth offset, labels/caps visible; Kitchen = Chap Chap Lemon 5 L + small Chap Chap; Laundry = Ozone + Tashu 5 L (behind-right); Washroom = Quack + Zero Stain close with breathing room; Housekeeping = Flax + Multix 5 L (behind-right); Handwash = non-green Softi + Bubbles 5 L (behind-right). Same file names. | Backend | ✅ merged (`9c73659`) — Tashu 5 L, Chap Chap Lemon 5 L + 750 ml Lemon, Quack + Zero Stain, Flax + Multix 5 L, Rose Softi + Bubbles 5 L Bubblegum; Lead viewed contact sheet |
| OWNER-R3-B | Five slide backgrounds/glows as one cohesive navy→brand-blue family ("shouldn't look very different"), AA contrast, no layout/motion change | QA | ✅ merged (`17ac388`) — navy→brand-blue family, min contrast 5.37:1; Lead viewed strip. Follow-up ✅ merged (`c0ab85e`): brand lines Ozone · Tashu / Chap Chap / Quack · Zero Stain / Flax · Multix / Softi · Bubbles (EN+SW) |

**Round 3 LIVE**: `dpl_HHiewqqwP6jmrAP6tCHbyijj2ju6`, commit `6d21ebe` (pictures + cohesive palette + brand lines); tsc, eslint, i18n, 1,026 tests, build passed; live homepage shows the new brand lines. Independent after-release check SF-VERIFY-R3 ✅ PASS 40/40 (`d05ad9b`), min contrast 8.44:1; Lead viewed the combined strip. Round 3 complete.

## Owner feedback round 4 — Shop by need polish (19 Dec)

| Package | What | Worker | Status |
|---|---|---|---|
| OWNER-R4-A | Pictures: Laundry = Tashu Ocean Paradise 5 L + Ozone further right, more overlap, cast shadow; Kitchen = Chap Chap Orange Fresh 5 L + 750 ml half-overlapping (matching Orange 750 ml if a real photo exists); Housekeeping = Multix Blue Fresh 5 L + Flax right, more overlap, ~6–10% smaller; Personal = Softi right, more overlap; all extremely realistic, subtle shadows | Backend | ✅ merged (`dbb66b5`) — overlaps 38.5 / 49.5 / 38.5 / 39.6 %, matching Orange Fresh 750 ml, Flax −8.1%; Lead viewed contact sheet |
| OWNER-R4-B | Unique-but-related background effect per category behind the products; ArrowSwap hover on the CTA; tighter text spacing; per-slide accent colours from the products for label, brand line, button, progress bar and glow (AA) | QA | ✅ merged (`582bc17`) — tinted linework per category, accents (aqua/orange/yellow/lavender/pink), tighter copy, forward ArrowSwap CTA, min contrast 4.74:1 |

**Round 4 LIVE**: `dpl_9q36faqrH5HcAuwxGHMFcpcYGSFn`, commit `c525e98`; tsc, eslint, i18n, 1,026 tests and build passed. Combined after-release check SF-VERIFY-R4 ✅ PASS 40/40 (`4e2fa3f`), min contrast 8.42:1, ArrowSwap hover/unhover/keyboard pass; Lead viewed the combined strip. Round 4 complete.

## Owner feedback round 5 — angled packs (19 Dec)

Owner loves the patterns and colours; arrangement "still looks off".

| Package | What | Worker | Status |
|---|---|---|---|
| OWNER-R5-A | Gentle 3D yaw (≈8–18°) on packs, varied compositions per slide (V, open V, one turned…), overlap reduced ~5–8 points (Kitchen ≈42%), realistic turned shading and shadows | Backend | ✅ merged (`722ccff`) — turned packs, varied compositions (incl. open V for Washroom), overlaps ~32–42%; Lead viewed laundry + kitchen |
| OWNER-R5-B | Brighter Kitchen orange accent (AA); larger background patterns filling more empty space, still behind products only | QA | ✅ merged (`9342972`) — vivid Kitchen orange (min contrast 4.58:1), patterns 112%→132% desktop / 122% phone with soft fades; Lead viewed Kitchen slide |

**Round 5 LIVE**: `dpl_2AoyjbJ9REGtrZohBtetmtJUGVS9`, commit `84fb78b`; tsc, eslint, 1,026 tests, build passed. Combined after-release check SF-VERIFY-R5 ✅ PASS 40/40 (`cd77114`), Kitchen button 7.73:1, no collisions/cropping; Lead viewed the combined strip. Round 5 complete.

## Owner feedback round 6 (19 Dec)

| Package | What | Worker | Status |
|---|---|---|---|
| OWNER-R6-A | "no the angled products dont look good, just put them straight" — straight, front-facing packs again (R4 style), keeping the R5 reduced overlaps; brighter orange and larger patterns stay | Backend | ✅ LIVE — `dpl_9V4XTazZiueTBaUvjnkfecjRALPX`, commit `2abeebc`: straight packs, overlaps 32.0 / 42.4 / 0 / 32.0 / 33.0 %; verified on the combined build at 1440 + 390; tsc, 1,026 tests, build passed; Lead viewed Housekeeping |

## Notes and decisions
- **Title Case rule** (items 6, 11): the same rule as the admin (`src/lib/admin/page-title.ts`) — capitalise every word of a label in English and Kiswahili; keep units, acronyms and brand casing (5L, TSh, EcoPlus). Sentences, help text, messages and product content stay sentence case.
- **Start shopping animation** (item 18): the animated border stays only on the homepage hero "Start Shopping" button.
- **Shop-by-need pictures** (item 25): designed from real product cutouts only (no AI-made products or altered labels), transparent backgrounds so the card colours (item 24) can change. Easy to swap later if the Owner supplies designed pictures.
- **New Multix can** (item 22): cutout of the Image Studio Multix Lemon Fresh 5L that is already the live product photo; Image Studio is read only.
- **Scroll-driven sections** (items 25, 26, 27, 29) all fall back to calm, non-pinned versions for visitors who turn off animations.
- **Open question for the Owner (item 6):** Swahili connecting words are capitalised too ("Jinsi Ya Kuagiza"), same as the admin. Keeping "ya", "na", "wa" lowercase is a one-line change if preferred.
- **Lead finding for SF-VERIFY:** Shop-by-need card titles are not fully Title Case ("Dishwashing & degreasing" → "Dishwashing & Degreasing"); sweep `showroom-copy.ts` card titles and any other stray labels.
- **Lead finding (outside the audit):** the live Simba Car Wash 5L photo (EP16-A02) shows white streaks at the base of the can — an Image Studio photo defect, not code. Report to the Owner; fix only with approval.
- **Workers:** Sonnet, medium effort. Each task is checked by its worker, rechecked by the worker, verified again by an independent pass, and rechecked by the Lead.
