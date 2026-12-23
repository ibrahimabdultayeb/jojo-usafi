# Storefront payload review

## Product page integration · 23 December 2026

I fast-forwarded the frontend branch from `f9c5454a` to the local setup tip `3a05d883` before editing. The implementation is `157a0896` and the regression tests are `7fb15c3e`. The newer Shop arrived on setup during this run. The browser results below cover the starting merge plus these changes. The Shop comparison is a source review of `5266ca26`.

### What changed

- **Size data.** A swipe to 750 ml had a photo and link, but the slide lacked its own price and stock. [Product selection](../../../src/lib/catalogue/product-selection.ts) now uses one published catalogue snapshot for the chips, gallery and recommendations. An item without a family code stands alone. Each slide carries its own image, price, stock quantity and availability. The slide label includes the price.
- **Goes Well With.** [PdpRelated](../../../src/components/product/PdpRelated.tsx) sends each recommended size once. The regular FamilyCard below 1024 px can select every published size, including sold-out packs. The laptop ProductGrid still opens on the original recommended packs in order, with their descriptions. On the English 5 L Multix Lemon Fresh page, the React response went from **85,130 to 78,530 bytes** with the same eight distinct SKUs.
- **Saved quantity.** With a 20-line cart paused, the bar and picker showed 3 and then 4 while the note still read “In Stock”. [PdpStockNote](../../../src/components/product/PdpStockNote.tsx) now reads the same local quantity as the controls. [AddToCartControl](../../../src/components/product/AddToCartControl.tsx) keeps the draft input blank until storage is ready and while the saved count is shown. The bar still displays the unit price. The saved details response cannot overwrite the edited quantities.
- **Shared GET.** No route, database or cache changes. [Route tests](../../../src/app/api/shelf/route.test.ts) cover the 2,048-character and 32-parameter limits, duplicates, control characters, unknown parameters, the 24-SKU boundary, invalid and absent SKUs, unpublished items in all modes, 503 and conditional requests. The real local server returned 405 for POST, PUT, PATCH and DELETE, a bodyless 200 for HEAD and 204 for OPTIONS. The public view still uses the `catalogue` tag and 300-second refresh. HTTP uses `public, max-age=0, must-revalidate`. A matching ETag returned 304. Isolated catalogue changes to price, stock and publication returned 200 with the updated data. Errors were uncached.

### Local verification

The production build ran on `127.0.0.1:3405` with loopback Supabase. QA used isolated browser storage and public catalogue reads. No authenticated flow, live site, order submission, reset, push or deployment. WebKit used the existing document-only exception for HTTPS upgrades on loopback. The product tools used `BASE=http://127.0.0.1:3405`. Browser commands below use Node and paths relative to `docs/qa/`.

| Check | Result |
|---|---|
| [REDESIGN-PAYLOAD/product.mjs](product.mjs) | All 95 published SKUs matched the anonymous view. 190/190 EN and SW route responses matched the exact family and suggestion sets, with photo, price and stock for every size. During one repeat the local stock of EP01-A02 changed from 478 to 474. The test fetches again on an explicit Next STALE response, then compares values. |
| Delayed product interactions | 24/24 combinations of Chromium and WebKit, EN and SW, 390, 768 and 1440 px, empty and 20-line carts. Each request waited 150 ms. Saved pack requests stayed on hold through the first edit, the size switch and the second Add. Checked the initial number frame by frame, both Add locations on phones, swipe or keyboard navigation, size taps, confirmation after restore, 96 related Adds and laptop links. |
| [REDESIGN-PAYLOAD/measure.mjs](measure.mjs) after product | Six Chromium runs at 360 × 640, 1.6 Mbps, 150 ms and 4× CPU slowdown, both languages with 0, 1 and 20 lines. The Ozone 1500 ml page carried six SKUs. A click increased the stored quantity in 4.53–4.66 s from navigation. Output stayed in the local scratch folder. |
| REDESIGN-PRODUCT/tools | `interactions.mjs` 42/42 and `navigation.mjs` 15/15. `laptop-diff.mjs capture` on both builds and `compare` found zero differing pixels by its threshold across 30 full-page Chromium screenshots, five products × two languages × 1024, 1440 and 1920 px. |
| REDESIGN-NAV/check.mjs matrix and detail, SCROLL-LOCK/check.mjs | 168/168 route checks, 28/28 interactions and 4/4 scroll locks. |
| REDESIGN-PAYLOAD/check.mjs | 32/33 on the repeat run. The WebKit SW search peaked at 239 ms against a 200 ms limit and passed at 35–62 ms on the focused rerun. An earlier Chromium Shop check counted 48 links during startup. It now waits for one grid and checks exactly 24 before any continuation request. All four Show More cases passed on the repeat run. |
| MOBILE-FIX-BACK/check.mjs | 59/60 on the full run. Chromium SW Home at 768 px returned to the wrong card once. The unchanged case passed all three focused repeats, including horizontal position. |
| OWNER-DEC23-MOTION/check.mjs matrix, cues and pace | 15/16 on the full run. WebKit SW at 768 px triggered an arrow on a quick pass. Its first retry saw an out-of-order keyboard event. The same case then passed twice in isolation. All five extra widths passed. At 4× CPU slowdown the drawers ran at 26–54 fps during parallel checks and 38–59 fps separately, with a 16.7 ms median on the separate run. |
| Offline gates | `npm run build` passed on the implementation, 228 static pages. With the regression tests included, `npm run typecheck`, `npm run lint` (15 warnings, zero errors), `npm run i18n:check` (2,565 keys) and `npm test -- --maxWorkers=3` (1,922 tests in 178 files) passed. |

The timing and position failures were intermittent. Focused repeats kept the same assertions. Browser results describe emulation on this machine. The local server is stopped and port 3405 was checked for listeners. After integration, repeat the focused product and navigation checks against the new Shop before retiring the old GET mode.

### Shop handoff after server paging

Compared the old callers with Backend `5266ca26`. The first four replacements are already in that commit. Resolve any merge overlap in favour of the new paging interfaces. No Shop file or shelf mode was removed here.

| Area | Old code to leave behind or remove once callers have switched |
|---|---|
| ShopView | Full pack list from `shopPacks`, `shopCounts`, manual continuation URL with offset, first `SKU_BATCH` slice, pack totals and `resultsKey`. The replacement uses `shopRequest`, `shopPage`, family totals, position, facets and only the current page’s sizes. |
| ShopGrid | Initial/total/continuation props, desktop load-all subscription, cumulative page limit, `remaining`, `useShelf`, per-SKU merge, Show More, its focus target, progress/retry and batch-based rotation/history updates. Keep the new FamilyCard grid, remembered sizes, empty state and paging rotation. |
| ShopControls | `ShopCounts` and counts passthrough, old category/brand input props, standalone results key and pack navigation helpers. Keep the replacement’s facet counts, URL handling, loading, retry and `useShopPosition`. |
| ShopSheet | Counts map and reduction over brand pack totals, catalogue lookup and manual URL assembly. The new sheet uses draft selection, supplied brands and `countMatches` on family facets. Keep the sheet and its Back behaviour. |
| shelf-request | After confirming no old clients, retire the `shop` union branch, filter validation, ShopQuery parsing, `shopPacks`, `ShopCounts`, `shopCounts`, Shop offsets/batch selection and Shop-only imports. Reject retired requests explicitly. Keep publication filtering, strict shared validation, pack limits, search pagination and suggestions. |
| use-shelf | No remaining caller at `5266ca26` passes a finite target. The target argument, prior-page accumulation across calls, loaded reference and partial completion checks can go. Keep the loop across search pages, atomic SKU batches, cancellation, failure, retry and online recovery for Header, Cart, catalogue lookups and suggestions. |

Update the Shop-mode assertions in `shelf-request.test.ts`, `route.test.ts` and [check.mjs](check.mjs) at removal. Replace the old 24 → 48 Show More test and pack-tile measurement selector with the server pager’s family, Back and focus checks. Keep the pack batch constant for saved carts.

## Setup integration · 23 December 2026

Merged `76060c85` preserving both test suites. Home sends **13 of 95 packs** in EN and SW. Six cards offer 12 sizes, including two sold out. The hero reuses three prices and Surfex sends its one displayed size. Selecting another size and adding worked during saved-cart recovery.

[Follow the 750 ml selection through Cart and Checkout](merged-home-checkout.webp). Both pages start with **zero embedded packs**. Checkout waits for the saved lines. A failed lookup leaves the stored receipt and separate cart intact. Scoping drawer photo styles fixed an overlap in Cart.

All 33 [payload checks](check.mjs) passed in the final run, covering Chromium and WebKit in EN and SW. Warm search took 14–86 ms. An earlier WebKit sample reached 427 ms under full CPU load. Navigation, Back, scroll lock, drawer and arrow motion, and all four [checkout tests](../REDESIGN-CHECKOUT/checkout.test.mjs) passed. Production build, typecheck, 2,557 translation keys and 1,897 unit tests passed. ESLint retained 17 warnings.

Tests used local Supabase and a browser receipt fixture. Port 3405 is stopped. No orders, push or deployment.

## Original payload comparison

The measurements below predate the new Home, Cart and Checkout. They describe the first payload change.

The layout shares brands, categories and a Kitchen availability flag. That Home passed six featured packs. The current Shop grid starts with 24 and sends filter counts. It loads later batches on Show More or to fill the desktop list. Search loads a public index on open and filters it locally.

The cart still stores SKUs and quantities only. Saved details load in batches of up to 24. New Adds use the displayed product. The public GET endpoint uses the existing tagged catalogue cache with a five-minute refresh and HTTP revalidation. Checkout still prices on the server.

## Before and after
Measured from setup `8d4ea576` and the revised production build on loopback port 3405 with local Supabase. Chromium at 360 × 640, DPR 2, 1.6 Mbps down, 150 ms latency and 4× CPU slowdown. Each page has six cold browser runs per build across EN and SW and empty, one-line and 20-line carts. The server route was warm.

Medians before → after. Sizes in KiB and times in seconds. The HTML includes the initial React data (RSC). The two sizes overlap.

| Page | SKUs | HTML | RSC | HTML transferred | JS transferred | First heading | Action |
|---|---:|---:|---:|---:|---:|---:|---:|
| Home | 95 → 6 | 380 → 201 | 242 → 81 | 44 → 28 | 374 → 376 | 1.92 → 2.10 | 5.32 → 5.21 |
| Shop | 95 → 24 | 414 → 255 | 203 → 59 | 42 → 28 | 399 → 401 | 3.33 → 2.69 | 6.44 → 6.71 |
| Product | 95 → 4 | 202 → 111 | 138 → 55 | 28 → 20 | 374 → 376 | 0.50 → 0.54 | 3.99 → 4.26 |
| Cart | 95 → 0 | 151 → 60 | 116 → 33 | 21 → 13 | 377 → 417 | 1.65 → 1.67 | 3.63 → 3.84 |
| Checkout | 95 → 0 | 168 → 77 | 116 → 34 | 25 → 16 | 424 → 426 | 1.65 → 1.64 | 3.77 → 4.31 |

Shop HTML fell 38% and its React data fell 71%. The first heading appeared 0.64 s sooner. **Working Add took 0.27 s longer on Shop and Product.** Checkout readiness rose by 0.54 s. Script transfer did not shrink. The next performance work should profile initial JavaScript and the wait for saved lines. These local times use the audit profile and differ from its earlier absolute timings.

Action means a click that increased the saved quantity. Cart and Checkout report time to an enabled primary control or empty-cart link. JavaScript includes prefetches through 1.5 s after load. [Compare runs](index.html) · [Before](before.json) · [After](after.json)

## Original checks and handoff
- All 25 [payload checks](check.mjs) passed. Chromium and WebKit covered both languages, offline recovery, slow and failed replies, Add during a delayed 20-line restore, missing packs, Checkout placeholders and Back/Forward. A WebKit hydration error on early scrolling was fixed by moving the back-to-top control into the toolbar. WebKit used the existing test-only exception for HTTPS upgrades on loopback.
- Warm input to matching frame took 58–83 ms in Chromium at 4× CPU slowdown and 23–138 ms in WebKit at native speed. No request per keystroke.
- TypeScript, 1,840 unit tests, 2,548 translation keys, production build and ESLint passed. ESLint retained 17 warnings.
- Navigation passed 168 route and 28 interaction checks. Back passed all 60 cases and scroll lock passed four. A separate 1440 px Chromium check confirmed all 95 packs remained reachable in both languages.
- Motion passed 16 cases and five extra arrow widths. The throttled drawer runs measured 51–60 fps. Median frame time was 16.7 ms, with a longest frame of 116.7 ms on the first Menu open.
- CartView, CheckoutView, ProductView and the product cards are untouched. There is no suggestions section on this branch. The cart worker can call `useCartSuggestions(skus)` when that section is added. Keep the shared layout independent of products when integrating the new family pager.

Local checks only. No orders, hosted changes, migrations, pushes or deployments.
