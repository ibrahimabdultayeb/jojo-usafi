# MOB-UX R1 — HOME-B (Curated Shelf, Surfex, How Ordering Works, closing band, footer) on phones

Built on main `839e3a1f` (merged first, clean). Everything new is inside `max-width` queries (below 1024 px); laptops are untouched. Local production build, port 3005, local DB read-only. No new copy: step texts, footer titles and buttons reuse the approved EN/SW strings (no i18n change; `i18n:check` 853 keys in sync).

## What changed (phones; ordering stepper also on tablets/landscape ≤ 899 px, footer accordions ≤ 639 px)
| Section | Change |
|---|---|
| Curated Shelf | 2.3 cards visible (`flex-basis: (100vw − 41px)/2.3`, card padding 12, gap 12, taller picture frame); the existing custom scrollbar is the slim progress indicator (28 px hit area, `touch-action: pan-y`, so a vertical swipe still scrolls the page); arrows stay 44×44; card content unchanged. |
| Surfex | Already correct and kept: poster first (`poster=surfex-poster`), `preload="none"` on phones (it only preloads when the scroll-scrub is on, 900×610+). Measured `readyState 0`, `preload="none"`, poster present on every phone run. |
| How Ordering Works | Compact horizontal stepper (motion on): five 44 px numbered circles with the progress line between them; the text of the current step shows below (all five texts share one cell, so the height never jumps while scrolling). Current step follows scroll (0 when it appears, step 5 / 100 % when fully in view); tapping a circle pins that step until scrolling moves on. Reduced motion keeps the full vertical stack (all five texts visible, no hidden content). Section height 824 → 394 px at 390 EN. |
| Closing band | Main button full width, 56 px high; "Track An Order" centred 44 px link. |
| Footer | Shop / Information / Company are accordions below 640 px: 52 px headers, one open at a time, chevron, closed panels not focusable (visibility hidden), 220 ms (instant with reduced motion). Footer 936 → 471 px. Page-end reserve: `padding-bottom: calc(var(--bottom-bar-h, 0px) + env(safe-area-inset-bottom))` (below 1024 px) per `components/layout/bottom-bar.ts`. |

Code: `Showroom.tsx` (step text wrapper, `data-current` on step 1), `HomeMotion.tsx` (current step + tap pin), new `layout/FooterGroups.tsx` (client accordion), `Footer.tsx`, `showroom.css` (one appended block), `home-sections.test.ts` (footer mock).

## Desktop (≥ 1024 px) pixel diff — hard rule
Baseline = the same source without this change (built here, warmed up identically), 66 screenshots per build (1280×800, 1440×900, 1920×1080 × normal/reduced × hero, Shop By Need top/mid, shelf, Surfex 0/50/97, ordering top/end, closing, footer):

**0 differing pixels for shelf, Surfex, ordering, closing and footer at all three sizes, both motion modes, and for Shop By Need (middle).** Only the hero (22–32 px, animated canvas) and Shop By Need top (5–35 k px, animation timing) differ — the same noise two captures of the *same* build show against each other (see MOB-HOME-B report). Raw: `desktop-diff-final.json`. (A first baseline taken right after a cold server start showed a 23 k px difference on one product picture; recapturing the baseline warm gave 0, so it was cold-start image loading, not CSS.)

## Measured (24 runs: 360×640, 390×844, 390×734, 412×915, 844×390, 768×1024 × EN/SW × normal/reduced; `after/metrics.json`, `before/metrics.json`)
- Shelf: 1.37 → **2.30** cards visible at all phone sizes; arrows 44×44; add buttons ≥ 44; no horizontal page overflow.
- Ordering: height 824 → **394** (EN) / 416 (SW) at 390; no text outside the viewport at 360 SW; touch targets 44+.
- Footer: height 936–938 → **471**; three 52 px headers; opening a second group closes the first (openCount = 1).
- Page height at 390 EN: 7,443 → 6,551 px (−892).
- Stepper test (`stepper.mjs`, 360 and 390, EN and SW): progress 0 and step 1 when the section appears, partial mid-way, 1 and step 5 when fully in view, tap on circle 2 shows step 2 text inside the viewport — 4/4 pass.
- Touch swipe-through-page test (MOB-HOME-B `touch.mjs`): 16/16. 0 page errors in every run.
- Old MOB-HOME-B audit on the new build: Closing 10, Footer 10, Surfex 9.8, Ordering 9.5, Shelf 9.2; its remaining deductions are the old probes ("1.2–1.5 cards", the vertical-stack text-column width), which this round's brief replaces; at 360 the product picture is still only ~115 px wide (a consequence of 2.3 cards).

## Rubric scores (criteria 1–10 as in the review; my own judgement, 0–10, section = average)
| Section | Before | After | Main reasons |
|---|---|---|---|
| Curated Shelf | 7.7 | **8.8** | Hint of more cards and progress bar clear, 44 px arrows; loses points for small pictures/3-line names at 138 px card width (card restyle belongs to the product-card worker). |
| Surfex | 8.7 | **9.0** | Poster-first and no data until played (confirmed); look unchanged. |
| How Ordering Works | 7.2 | **9.0** | Half the height, readable in SW at 360, progress logic preserved, tap to explore. |
| Closing band | 7.9 | **9.1** | Full-width 56 px thumb CTA. |
| Footer | 6.6 | **9.0** | Half the height, 52 px headers, safe-area/bottom-bar reserve. |
| **HOME-B average** | **7.6** | **9.0** | Home overall was 7.8 (HOME-A scores separately). |

## Notes / limits
- Reduced motion (system or footer toggle) keeps the vertical ordering stack so all five texts stay visible; the stepper needs the scroll-driven state.
- The shared bottom dock is not in the build yet (`--bottom-bar-h` unset = 0); the footer reserve is ready for it.
- Footer accordions apply below 640 px; tablets (640–1023) keep the two-column footer; phone landscape (844×390) keeps the two-column footer too.
- Screenshots: `before/` and `after/` (360×640, 390×844, 844×390; EN + SW; shelf, surfex, ordering top/end, closing, footer closed/open). Scripts: `shots.mjs`, `stepper.mjs`.
- Checks: `tsc`, `eslint src --quiet`, `i18n:check`, `npm test` (103 files / 1029 tests), `npm run build` all pass.

## Reconcile (main `8648ae7d`: HOME-A, NAV dock, SHOP merged in)
**Conflict:** only `src/views/showroom.css`, one hunk where my appended block and HOME-A's appended block met. As in the earlier rounds git matched the closing brace of my last `@media (max-width: 899px)` with HOME-A's final brace, leaving mine unclosed. Resolution: both blocks kept verbatim (mine first, HOME-A's second, under a comment), one closing brace restored for mine. No selector was shared, so nothing was dropped or weakened. `home-sections.test.ts` kept my `./FooterGroups` mock (main added none).

**Double reserve (found and fixed):** NAV pads the whole storefront (`.jojo-storefront { padding-bottom: calc(var(--bottom-bar-h) + env(safe-area-inset-bottom)) }`, `mobile-navigation.css`). My footer reserve (and an older footer safe-area padding from MOB-HOME-B) would have stacked on it. **Kept the shared one (NAV's); the footer now has `padding-bottom: 0`.**

Measured with the real dock (`reconcile.mjs`, results in `reconcile/results.json`, 0 page errors):

| | 360×640 EN/SW | 390×844 EN/SW | 844×390 EN/SW |
|---|---|---|---|
| (a) gap below the footer at the very bottom | **56 px** (dock 56 + safe area 0 in emulation) | **56 px** | 0 px (no dock at ≥ 768 px, by NAV's design) |
| storefront / footer padding-bottom | 56 px / 0 | 56 px / 0 | 0 / 0 |
| (b) 3 footer headers tappable (not covered), one open at a time | yes | yes | n/a (two-column footer) |
| (b) closing CTA | 326×56, hit-tested, above dock | 356×56, same | 207–216×54, same |
| (c) shelf visible cards | 2.30 | 2.30 | 3.33 |
| (c) shelf card radius / shadow / bg | 16 px, same two-layer soft shadow, white | same | 18 px (existing tablet value) |
| (d) hero chips (7) + trust row (3) | render | render | render |
| (d) Shop By Need lowest control vs dock top | 644 ≤ 646 clears | 848 ≤ 850 clears | no dock |
| (e) stepper | 4/4 pass (progress 0 on appear, 1 + step 5 when complete, tap pins) | pass | pass; reduced-motion stack heights unchanged (868/881, 824, 734) |

(c) With SHOP's card styling the shelf cards use the same radius/shadow/white card as `/shop`, titles clamp to two lines, the add button is its round 44 px version; at 2.3 cards the "+" sits on its own row at the right, the Out Of Stock pill is full width, nothing squashed (screens `reconcile/shelf-*`, `shop-390-en.jpg`). The shelf has no Best Seller badge (that is a /shop-only feature).
Note: the dock hides while scrolling down (NAV behaviour), so at the very bottom the 56 px band is the light page background under the dark footer; it is exactly the dock's height, once.

**Laptop parity** vs main's HEAD built here (warm captures, 66 screenshots: 1280×800, 1440×900, 1920×1080 × normal/reduced × hero, Shop By Need top/mid, shelf, Surfex 0/50/97, ordering top/end, closing, footer): **0 differing pixels for hero, Shop By Need middle, shelf, Surfex, ordering, closing and footer.** Only Shop By Need top differs (5 files, 8–35 k px, animation timing); two captures of the *same* merged build differ the same way (mine vs mine: same files, 4–22 k px), so it is noise. Raw: `desktop-diff-reconcile.json`.

Checks after the merge: `tsc`, `eslint src --quiet`, `i18n:check` (877 keys), `npm test` (1029), `npm run build` all pass. Scratch folder `tmp-desktop/` removed.
