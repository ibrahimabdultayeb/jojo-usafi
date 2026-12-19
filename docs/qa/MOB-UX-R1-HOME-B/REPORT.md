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
