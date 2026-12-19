# Mobile Shop · Round 1

**Shop 6.8 → 9.0 · Category and brand 6.9 → 9.1 · Desktop 0 changed pixels**

These are implementation self-ratings using the [mobile rubric](../../plans/MOBILE-UX-PLAN.md). Independent scoring remains with R1-RATE.

## Before and after

[Before](before.jpg) · [After](after.jpg) · [English filters](en-sheet.jpg) · [Kiswahili filters](sw-sheet.jpg) · [Multix EN](en-brand.jpg) · [Multix SW](sw-brand.jpg)

The [review](../MOB-UX-R1-REVIEW/REPORT.md) measured a 21,056 px page for 95 products. At 390 × 844 the new first page measured 5,755 px with 24 cards. The result total still counts all matches. The URL records the number of batches in `page`. Mobile pagination limits mounted cards, while the full published catalogue still reaches the client. Desktop expands to the complete grid on hydration.

The bar stays flush below the measured header. Category selection retains its in-button loader. The sheet combines brand selections with OR and intersects them with the category or Kitchen collection and current search. Clear resets the draft while retaining the search text. The primary action applies the draft. Slow filter requests and card images show skeletons after 300 ms with a minimum 400 ms display.

Mobile cards have a 1:1.05 frame, two-line titles and a ringed add control. The home shelf uses separate card markup, so its card contents received matching styles without changing the rail. The first card add per tab session offers View for 1.6 seconds. The toast and back-to-top button reserve the shared dock height and safe area.

## Rubric scores

| Criterion | Shop before | After | Filtered before | After |
|---|---:|---:|---:|---:|
| First impression | 7 | 9 | 7 | 9 |
| Hierarchy | 7 | 9 | 7 | 9 |
| Findability | 6 | 9 | 6 | 10 |
| Thumb reach | 6 | 9 | 6 | 9 |
| Readability | 8 | 9 | 8 | 9 |
| Product presentation | 7 | 9 | 7 | 9 |
| Path to purchase | 7 | 9 | 7 | 9 |
| Feedback | 6 | 9 | 6 | 9 |
| Consistency | 8 | 9 | 8 | 9 |
| Performance feel | 6 | 9 | 7 | 9 |
| **Average** | **6.8** | **9.0** | **6.9** | **9.1** |

Filtered browsing earns the extra point for visible, individually removable brands, live totals and persistent category access. Long names still truncate visually, and the category section follows a long brand list. The performance rating reflects interaction and page size. No new throttled LCP measurement was taken.

## Touch and keyboard checks

Chromium touch emulation at each size in English and Kiswahili, with normal and reduced motion. Each linked file contains four runs.

| Viewport | Runs | Back from item 40 | Horizontal overflow |
|---|---:|---|---:|
| [360 × 640](touch1.json) | 4 | 48 cards, 0 px difference | 0 |
| [390 × 844](touch0.json) | 4 | 48 cards, 0 px difference | 0 |
| [390 × 734](touch2.json) | 4 | 48 cards, 0 px difference | 0 |
| [412 × 915](touch3.json) | 4 | 48 cards, 0 px difference | 0 |
| [844 × 390](touch4.json) | 4 | 48 cards, 0 px difference | 0 |
| [768 × 1024](touch5.json) | 4 | 48 cards, 0 px difference | 0 |

All 24 runs measured 52 px bars, 44 px chips, no header gap, two columns, 15 px titles and 17 px prices. Images beyond six were lazy. Each run exercised back-to-top, Escape, sorting, Multix (8 predicted and returned), Clear, Show More and browser Back. No uncaught page errors were reported.

Additional browser checks covered keyboard opening, Shift+Tab wrapping, focus restoration, scroll lock, footer reduced motion, backdrop tap and 90 px touch drag. Adding twice showed the toast once. Sorting from page 2 restored 24 cards. Two brands predicted and returned 16. Laundry with Multix predicted and returned zero in Kiswahili. A delayed category request displayed skeletons. Appending to 48, 72 and 95 changed scroll by 0 px each time. At 360 px the product recommendations and home shelf both measured 15/20 titles without page overflow.

## Desktop comparison

[Baseline RGB hashes](before.json) · [Final hashes and changed pixel counts](after.json)

Local production builds of `839e3a1f` and `0b37f6e6`, identical local catalogue, Chromium with one raster thread, English selected, reduced motion, 1×, full viewport, loaded fonts and visible images decoded. No masks, cropping or tolerance. Values are changed RGB pixels.

| Viewport | All | Laundry | Multix | Lemon | No match |
|---|---:|---:|---:|---:|---:|
| 1280 × 800 | 0 | 0 | 0 | 0 | 0 |
| 1440 × 900 | 0 | 0 | 0 | 0 | 0 |
| 1920 × 1080 | 0 | 0 | 0 | 0 | 0 |

The extra 1024 × 768 all-products view also matched exactly.

## Build checks and handoff

Verified application commit `0b37f6e6fc6c9dc29d6c652b29f1ebd4bf08b952`. The following evidence commit updates QA files only.

- `npx tsc --noEmit` and `npx eslint src --quiet` passed.
- `npm run i18n:check` passed for 863 keys.
- `npm test --silent` passed all 1,029 tests in 103 files.
- `npm run build` passed with 224 static pages.

Changes cover ShopView, ShopControls, ShopGrid, ShopSheet, Shop CSS, reusable BottomSheet, ProductGrid, ProductCard, ProductPhoto, LoadingPhoto, AddToCartControl, mobile card CSS, both dictionaries and the Kitchen visibility test harness.

Only local production builds on loopback port 3004 and the existing local Docker catalogue were used. No hosted database, data reset, authenticated end-to-end flow, physical-device audit, push or deployment. The cart stayed in browser storage. NAV owns the header badge and dock. Check the integrated dock, toast and back-to-top placement on a physical phone during independent scoring.
