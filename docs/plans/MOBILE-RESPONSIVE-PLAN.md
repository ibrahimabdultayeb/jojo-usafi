# Mobile responsiveness — audit, rating and fixes (customer website only)

*Lead, 19 December 2026. Owner: "it's perfect on the laptop however it is not responsive on the mobile device, please make it responsive now, don't change the layout for the laptop, audit the responsiveness, rate it and perfect it. only the user website, not the admin portal."*

## Rules for every worker
- **Laptop/desktop must not change:** at 1024 px and wider, before/after screenshots at 1280, 1440 and 1920 must be pixel-identical (or every difference explained and approved). Change styles only inside mobile/tablet rules (< 1024 px).
- **Customer website only.** No admin pages.
- **Devices tested:** 320×568, 360×640, 375×667, 390×844, 412×915, 430×932, phone landscape 844×390, tablets 768×1024 and 820×1180 — touch, high-DPI, and with the browser bar showing (shorter screen).
- **Rating (out of 10) per page/section, before and after**, using one shared rubric (below).

## Rating rubric (start at 10, subtract)
| Problem | Points off |
|---|---|
| Page scrolls sideways / content wider than the screen | −3 |
| Content cut off, overlapping or hidden | −2 |
| Janky, stuck or broken scroll animation on touch | −2 |
| Body text under 14 px, or form fields under 16 px (iPhone zooms in) | −1 |
| Buttons/links smaller than 44 px to tap | −1 |
| Awkward spacing, alignment or empty gaps | −1 |
| Sticky bars, notch or home-indicator overlap | −1 |
| Pictures squashed, cropped badly or too small | −1 |
| Landscape phone broken | −1 |

## Work packages

| Package | Pages / sections | Worker | Status |
|---|---|---|---|
| MOB-HOME-A | Hero, brand logos, Shop By Need (full-screen slides) | QA | ✅ merged (`33b5f24`) — desktop 0 changed pixels in 12 views; logo touch-drag fix ✅ merged (`390e2f0`) |
| MOB-HOME-B | Curated Shelf, Surfex, How Ordering Works, closing band, footer | SEO Researcher | ✅ merged (`5461462`) after two reconciles — desktop 0 changed pixels |
| MOB-NAV | Header, side menu, search, cart drawer, announcement bar, WhatsApp/support button, mobile dock, language picker | Frontend | ✅ merged (`ddc3a21`) — desktop 0 changed pixels in 15 views |
| MOB-SHOP | Shop page, filters/categories, sort, product cards, breadcrumbs, empty/loading states | Accessibility & Performance | ✅ merged (`0509fc5`) — desktop 0 changed pixels in 15 views |
| MOB-PDP | Product page (photo, sizes, quantity/add to cart, delivery card, dropdowns, related products) | Design Critic | ✅ merged — desktop 0 changed pixels in 20 views; tablets/landscape now two-column (photo capped to screen height) |
| MOB-FLOW | Cart page, checkout, order received, track order, contact, 404/error pages | Content & Localisation | ✅ merged — desktop 15/15 identical; time wheel no longer traps touch scroll; 2 local test orders (JU-000004, JU-000005, local DB only); breadcrumb follow-up ✅ merged (shared component, desktop 18/18 identical) |
| MOB-VERIFY | Independent re-audit and final ratings of every page on the combined build | Backend | after the six above |

## Ratings

| Page / section | Before | After | Independent |
|---|---|---|---|
| Header | 8 | 10 | |
| Side menu | 7 | 10 | |
| Search (incl. phone keyboard) | 4 | 10 | |
| Cart drawer | 5 | 10 | |
| Announcement bar | 9 | 10 | |
| WhatsApp/support button | 8 | 10 | |
| Mobile dock | 7 | 10 | |
| Language picker | 5 | 10 | |
| Shop — breadcrumbs | 9 | 10 | |
| Shop — title / intro | 10 | 10 | |
| Shop — category filters | 9 | 10 | |
| Shop — brand chip / sort | 10 | 10 | |
| Shop — product grid and cards | 6 | 10 | |
| Shop — add to cart on cards | 7 | 10 | |
| Shop — results count | 9 | 10 | |
| Shop — loading / empty | 9 | 10 | |
| Shop — Back keeps scroll position | 10 | 10 | |
| Home — hero | 6 | 10 | |
| Home — brand logos | 7 | 10 (touch-drag fix `390e2f0`, desktop 0 px) | |
| Home — Shop By Need (full height) | 4 | 10 | |
| Home — Shop By Need (browser bar visible) | 4 | 10 | |
| Home — Curated Shelf | 7 | 10 (fixed a scrollbar touch trap) | |
| Home — Surfex | 6 | 9 (landscape probe artefact; side-by-side on landscape) | |
| Home — How Ordering Works | 8 | 10 | |
| Home — closing band | 8 | 10 | |
| Footer | 9 | 10 | |
| Product page — photo + thumbnails | 8 | 9.5 (landscape photo capped to screen height by design) | |
| Product page — title / brand / badges | 8 | 10 | |
| Product page — price & sizes | 9 | 10 | |
| Product page — quantity + Add To Cart row | 6 | 10 | |
| Product page — breadcrumbs | 9 | 10 | |
| Product page — delivery card / dropdowns | 10 | 10 | |
| Product page — related products heading | 9 | 10 | |
| Cart page | 8 | 10 | |
| Checkout | 8 | 10 | |
| Order received | 9 | 10 | |
| Track order | 8 | 10 | |
| Contact (incl. Report A Problem) | 9 | 10 | |
| 404 / error pages | 10 | 10 | |

*Scores are the worst result across all tested phones/tablets (incl. browser-bar and landscape), EN + SW, normal + reduced motion.*

## Release

**Release 1 LIVE** (Owner: "now?"): `dpl_xtYDGmxK5kYUXnYazFWupv4cNq47`, commit `dbcb567` — MOB-NAV, MOB-SHOP, MOB-PDP, MOB-FLOW (+ breadcrumbs), MOB-HOME-A. tsc, eslint, i18n, 1,026 tests, build passed; 8 pages 200 after release. **Release 2 LIVE**: `dpl_9XL3g4APZkNJJ2HzZDCbse1F8u3P`, commit `80397ba` — MOB-HOME-B + logo touch-drag fix; 1,027 tests and build passed. MOB-VERIFY ✅ done (`d2cac675`): **9.91/10 overall**, laptop parity 15/15 zero pixels vs 2abeebc. Below 10: Checkout 8 (focused field partly hidden by the keyboard) → fix sent to Content; Shop By Need 9 (arrow touches CTA at 320×458 with cart) → fix sent to QA.
Combine → full checks → desktop pixel check → live → independent re-audit on the live build.
