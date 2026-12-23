# Shop cleanup · 23 December 2026

Fast-forwarded to setup `08c2085d`. Rechecked the [inventory](../REDESIGN-PAYLOAD/REPORT.md) across static and dynamic imports, routes, API callers, staff code, tests, scripts, dictionaries, CSS, SEO and no-JS links.

## Removed

- `9dcfd94c` removed `ShopCounts` and `shopCounts`. Their sole caller was **“matches the grid when counting filtered brands and kitchen packs”** in `shelf-request.test.ts`, the only deleted test. `shop-page.test.ts` covers family facets including Kitchen.
- `a40e45aa` removed the finite target and partial results from `useShelf`. Header, cart, SKU lookups and suggestions all pass a single key. Kept completed-result reuse after interruptions, search paging, atomic cart batches, cancellation and retry.
- `faa7725a` removed `ProductGrid.priorityCount`, its `ProductCard` photo flag and `.shop-float`. Only old Shop passed a priority count. Related products retain lazy photos and individual Suspense boundaries. Remaining float tests assert absence.

## Kept

- ShopView, ShopGrid, ShopControls and ShopSheet already use server pages, remembered sizes and draft family filters. Pack totals, continuation, desktop load-all and manual URLs were gone.
- The payload script and route tests still request `/api/shelf?mode=shop`. Kept `shopPacks`, validation, sorting and offsets. Both builds returned identical ordered SKUs at offset 24. Offline comparison matched 206 valid responses and 11 rejections. No page, redirect, query or canonical changes. The catalogue and sitemap use `product_shelf`. No unused database function identified.
- Other pages use shelf messages and breadcrumbs. Kiswahili review scripts read `shop.paging.more` and tests read `prev` and `next`. Left `.shop-sort` with QA since the old scrollbar script targets GlideSelect. No worker-owned files changed.

## Verification

Application `faa7725a` passed `npm run typecheck`, `eslint src`, `npm run i18n:check` (2,560 keys), `npm test` (1,939 tests) and `npm run build`.

| JavaScript bytes | Before | After | Saved |
|---|---:|---:|---:|
| All 170 client chunks | 3,124,907 | 3,124,469 | 438 |
| Shop total EN / SW | 720,497 / 720,504 | 720,150 / 720,157 | 347 each |
| Shop route EN / SW | 582,049 / 582,264 | 581,702 / 581,917 | 347 each |

One cold Chromium visit per locale and build at 390 × 844. Counted unique scripts through 4.5 seconds after Shop was ready. Route includes requested page and layout manifest files. Gzip savings were 143 bytes across the build and 102 per visit.

- [Journey](../REDESIGN-SHOP/journey.mjs), filters, retry, delayed rotation, 12 payload cases and [Back](../MOBILE-FIX-BACK/shop.test.mjs) 7/7 passed. Without JS, each locale exposed 48 families and 95 product links.
- `70681c3b` replaced Show More and old tile selectors. Family paging and Back focus passed in Chromium and WebKit (loopback HTTPS exception). Chromium passed Add, cart retry with 24 + 3 SKUs and simulated three-page search.
- The [development pager check](../REDESIGN-PAGING/check.mjs) initially targeted the missing empty toolbar and a hidden loader, then raced a reload. `e43b014e` and `e5c08fee` fixed those checks. The full rerun passed 14 width/language cases, keyboard, empty, no-JS, motion and reduced motion.
- Home, Multix 750 ml, Cart and Checkout loaded. Staff catalogue redirected to sign-in with `/admin/products` preserved. Authenticated access was untested.

Local Supabase only. Port 3404 stopped. No changes to port 3000, database, hosting or remote branches.
