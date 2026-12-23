# Shop review · 23 December 2026

Local production build **cb01a11d**, including setup **3a05d883**. Both `/shop` and `/sw/shop` use the new Shop.

## What changed

- ShopView groups sizes, filters and sorts on the server. ShopGrid uses the approved FamilyCard and quantity control. The first page has 12 products below 1024px and 24 from 1024px. Five-column mode offers 10, 25 or 50 for complete rows.
- ShopControls and ShopSheet keep category, sort and brand together. The phone and tablet bar follows the header. Laptops have one category row and a sidebar. ShopPaging and ShopReturn preserve the reading position.
- [12 response checks](payload.json) found exactly 23 sizes for the first 12 products and 47 for the first 24, with no unrelated sizes in any response. The shared layout, catalogue context and cart match setup.
- With JavaScript disabled, four Shop pages exposed 48 products and links to all 95 sizes in each language. Clean pages have their own canonical addresses. Page one points to Shop. Search, filters, alternate sorts, page sizes and invalid pages use noindex and follow in production. Staging retains nofollow. The sitemap is unchanged.

## Side-by-side screenshots

Mockup on the left, local site on the right. The first pass corrected the active pill and sheet spacing. The second matched the row icons, category visibility and title spacing. The current header, local test banner, opening sizes and stock labels explain visible differences. The desktop mockup shows 12, while the requested default is 24.

[Phone](compare-390.webp) · [Filter & Sort](compare-filter.webp) · [Tablet](compare-820.webp) · [Laptop](compare-1440.webp)

![Phone comparison](compare-390.webp)

[Loading](loading.jpg) · [Kitchen and brand](en-filtered.jpg) · [No results](sw-empty.jpg) · [Offline retry](sw-offline.jpg) · [Last page](en-360-last.jpg) · [Five columns](en-1440-density.jpg) · [Landscape](sw-844-default.jpg) · [Wide screen](sw-1920-default.jpg)

## Browser checks and performance

[Grid measurements](measurements.json) passed 148 checks over 710 rows and 2,118 card appearances. The largest difference within any row was **0.016px** against a 0.5px limit, including photos, pack baselines, names, sizes, prices, Add centres and card edges. Counts included 520 in-cart, 160 low-stock and 30 sold-out appearances.

Both languages covered 320, 360, 390, 430, 844×390, 768, 820, 1023, 1024, 1180, 1280, 1440, 1920, 2560 and 3440 CSS pixels. We checked every available column count, last pages and a single sold-out result. At 1024 and 1440 we changed size, sorted Kitchen by price within a brand, reloaded and added the chosen size.

| [Slow phone test](speed.json) | Transferred | Add enabled | Cart change confirmed |
| --- | ---: | ---: | ---: |
| English | 975 KiB | 7.13 s | 7.71 s |
| Kiswahili | 978 KiB | 7.24 s | 7.70 s |

One cold Chromium visit per language, 360×640 at 2×, CPU slowed 4×, 150 ms latency, 200,000 B/s down and 94,000 B/s up. Timing starts at navigation with a saved cart item. Bytes include the tap and 1.5 seconds after load. The cart check reads browser storage.

## Verification and limits

- All 28 Shop rotation sequences passed, including preserving the draft and reading position. A 520 ms delay previously left the selected product offscreen. [Both delayed cases](rotation.mjs) passed after the fix. The combined Shop and Home suite finished **27/28**. The Home shelf moved offscreen at 820×1180 in English with reduced motion. That case passed in isolation. Home needs a separate review.
- Shop Back tests passed 7/7, panel and language checks 20/20 with zero measured drift, scroll lock 4/4. Chromium and WebKit used loopback only. WebKit’s existing test exception prevents an HTTPS upgrade on local HTTP. Keyboard paging, normal and reduced motion, delayed filters, offline retry and product-page Back passed in Chromium.
- Typecheck, 2,560 translation keys, 1,921 tests and the production build passed. ESLint found zero errors and 15 existing warnings outside Shop.
- The grid, payload, Back and lock checks ran on **788f0337**. After the rotation fix, we repeated the comparisons, Shop journey, rotation, timing, build and code checks on **cb01a11d**.
- Local Supabase only. The server on port 3404 is stopped. Browser carts were isolated fixtures. No customer orders, hosted checks, migrations, push or deployment. Review the screenshots before integrating.
