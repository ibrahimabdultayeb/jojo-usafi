# MOB-HOME-B — mobile responsiveness: Curated Shelf, Surfex, How Ordering Works, closing band, footer

Owner: "it's perfect on the laptop however it is not responsive on the mobile device … don't change the layout for the laptop, audit the responsiveness, rate it and perfect it."
Built on main `e802edf`. Real Chromium (Playwright) with mobile emulation + touch + high DPI, against `next start` on port 3005 (stopped by its own process id), local stack read-only.

## Ratings (shared rubric, start 10, subtract) — worst device per section, before → after

| Section | Before (min / avg) | After (min / avg) |
|---|---|---|
| Curated Shelf | **7** / 7.88 | **10** / 10.00 |
| Surfex | **6** / 8.82 | **9** / 9.94 |
| How Ordering Works | **8** / 8.71 | **10** / 10.00 |
| Closing band | **8** / 8.65 | **10** / 10.00 |
| Footer | **9** / 9.35 | **10** / 10.00 |

Full per-device table (17 device/viewport combinations incl. the browser-bar-visible cases, EN + SW, normal + reduced motion = 340 section measurements before and after): `ratings.md`; raw findings `audit-before-*.json` / `audit-after-*.json`.
Devices: 320×568, 360×640, 375×667, 390×844, 412×915, 430×932, phone landscape 844×390, 768×1024, 820×1180, and each portrait size again with the height reduced by 110 px (browser bar showing).

The one rating below 10 is Surfex on phone landscape (9): the audit's "gap between text and video" probe reads a *negative* gap because the two columns now sit side by side — a measurement artefact, not a visual gap (see `frames/after-surfex-844x390-landscape.jpg`).

## How ratings were measured
`audit.mjs` measures, per section/device: sideways page scroll (−3); content outside the screen or text wider than its box, video taller than the visible screen (−2); scroll-animation faults — ordering progress must be 0 when the painted track first appears and 100% when the section is fully in view (−2); body text < 14 px and labels/captions < 12 px (−1); tap targets < 44 px (−1); spacing (cards visible on a phone must be 1.15–1.6, text-to-video gap, squeezed columns, oversized headline/padding) (−1); safe-area / fixed-dock overlap at the end of the page (−1); pictures too small or squashed (−1); landscape faults (−1). Subjective spacing was also checked by eye on the frames.

## Issues found (before) → fixes
| Issue | Where | Fix (all CSS, all below 1024 px) |
|---|---|---|
| Eyebrow labels 10–11 px; card brand line 10 px; step numbers 10.5 px; caption 11 px | all five | 12 px minimum on tablets/phones |
| Step descriptions 13.5 px | Ordering | 14 px |
| Add-to-cart / quantity buttons under 44 px | Shelf | 44 × 44 minimum |
| Cards showed 1.6+ at 430 px (not obviously swipeable) | Shelf | card width = about 1.35 cards on phones (`clamp`, ≤ 639 px) |
| Link and button text 13 px | Shelf / Surfex / Closing | 14 px on phones |
| Surfex stacked on phone landscape: video taller than the screen | Surfex | 844×390 etc.: text and video side by side, video capped to the visible height |
| Five narrow columns (≈125 px) on tablets and phone landscape | Ordering | steps stack vertically (same design as phones) up to 899 px, centred, max 640 px |
| Closing headline 43 px on ≤ 379 px screens | Closing | 36 px |
| Footer links 34 px tall on 640–899 px; short words under 44 px wide | Footer | 44 px tall everywhere ≤ 899; 44 px minimum width ≤ 1023 |
| No home-indicator padding | Footer | `env(safe-area-inset-bottom)` |
| **Real bug found by touch testing:** a vertical swipe that began on the shelf scrollbar was swallowed (`touch-action: none`), freezing the page at that position | Shelf scrollbar | `touch-action: pan-y` on the bar and thumb; finger drags on the thumb still move the shelf |

Files: `src/views/showroom.css` (one appended, clearly marked block; nothing existing was edited), nothing else. The Surfex pinned scroll-video is unchanged on laptops; on phones and tablets it never pins (its existing behaviour below 900 × 610), so nothing can trap or jump.

## Desktop unchanged (hard rule)
48 screenshots (1280×800, 1440×900, 1920×1080 × normal/reduced motion × shelf, Surfex start/middle/end, ordering top/end, closing, footer) taken before the changes, then again after the changes and after the final build, pixel-compared with `sharp`:
**0 differing pixels, 0 differing screenshots** (twice). The capture itself is deterministic (two baseline captures differed by 0 px). `desktop-diff.json`.

## Touch and scroll behaviour
- `touch.mjs`: real touch swipes through shelf → Surfex → ordering → closing → footer to the end of the page on 390×844, 390×734 (bar showing), 360×640, 320×568, 430×932, 844×390, 768×1024, 820×1180, EN and SW: **16/16 pass** — never stalls, never goes backwards, reaches the end, no sideways overflow, no page errors, ordering progress monotonic and reaches 100%.
- `thumb-touch.mjs`: finger drag on the scrollbar thumb scrolls the shelf, and a horizontal swipe on the cards scrolls it, at 390×844, 320×568 and 844×390: **3/3 pass**.
- Ordering progress: 0% when the painted track first appears and 100% when the section is fully in view, checked on every phone/tablet in the audit (normal motion), including short and landscape screens.

## Evidence (`frames/`, JPEG, all < 150 KB)
`before-<section>-<device>.jpg` and `after-<section>-<device>.jpg` for 390×844, 320×568, 844×390 (landscape), 768×1024 and 390×734 (browser bar visible), each of the five sections.

## Checks
`tsc`, `eslint src --quiet`, `i18n:check`, `npm test`, `npm run build` all pass.

## Limits
Chromium touch emulation, not a physical iPhone/Android; iOS Safari's collapsing address bar is approximated by the "browser bar visible" shorter viewports. The shelf scrollbar thumb is a drag target ~12 px tall with a taller invisible hit area; the shelf itself also swipes natively, so the bar is a secondary control on touch.

## Reconciliation with main (MOB-HOME-A, MOB-NAV, MOB-SHOP, MOB-PDP merged)

- **Conflict:** only src/views/showroom.css, because MOB-HOME-A and I both appended a mobile block at the end of the file. Resolved by keeping both blocks untouched (mine for shelf / Surfex / ordering / closing / footer, theirs for hero / brand logos / Shop By Need). Git had matched the last closing brace of my landscape rule with theirs, which left my @media unclosed (the build caught it as a PostCSS error); I restored that one brace. No rule was dropped or edited; braces balance (419 / 419).
- **Desktop (>=1024):** 66 screenshots per build (1280x800, 1440x900, 1920x1080 x normal/reduced motion x hero, Shop By Need top and middle, shelf, Surfex 0/50/97, ordering top/end, closing, footer), old main (e802edf) vs the merged build: **0 differing pixels for every stop of my sections and for Shop By Need (middle)**. Two stops differ and are shown to be capture noise, not layout changes: the hero (22-32 px, one speck from the animated canvas; the old build differs from itself by the same 22 px at 1920) and Shop By Need top (animation-timing dependent; the OLD build differs from ITSELF by 5,615-35,393 px between two identical captures, and the merged build by 6,277-25,153 px, same files, same order of magnitude). Files: desktop-diff-pre-vs-merged.json.
- **Mobile re-audit on the merged build** (320x568, 390x734 browser bar, 844x390 landscape; EN+SW; normal+reduced motion = 12 runs per section): Shelf **10**, Surfex **9** (the known landscape probe artefact; 10 on the portrait sizes), Ordering **10**, Closing **10**, Footer **10**; 0 page errors. Touch swipe-through-the-page test 16/16 and thumb/card touch test 3/3 still pass with MOB-HOME-A's rules present.
- Checks on the merged tree: tsc, eslint, i18n:check, npm test (101 files / 1026 tests), npm run build pass.

### Second reconcile (main cc18f703: shared breadcrumb 44 px tap targets, logo-drag helper)

- `git merge setup/granular-workspace-2026-12-09` was clean (no showroom.css change); the earlier conflict resolution stands.
- Desktop pixel diff, main (cc18f703, built here against the same local data) vs merged build, 66 screenshots at 1280/1440/1920: **0 differing pixels for every stop of my sections (shelf, Surfex, ordering, closing, footer) and Shop By Need middle**. Only hero (22-32 px) and Shop By Need top (reduced motion) differ, and merged-vs-merged recapture differs by the same amount (animation noise). (An earlier comparison against an old capture showed the first product as "Out Of Stock": local data changed, not CSS, so a fresh main baseline was built.)
- Mobile audit on the merged build (320x568, 390x734 bar, 844x390; EN+SW; normal+reduced = 12 runs/section): Shelf **10**, Surfex **9.67** (min 9, landscape probe artefact), Ordering **10**, Closing **10**, Footer **10**; 0 page errors. Touch swipe test 16/16. Raw: audit-merged2.json, touch-merged2.json.
- tsc, eslint, i18n:check, npm test (1026), build all pass.
