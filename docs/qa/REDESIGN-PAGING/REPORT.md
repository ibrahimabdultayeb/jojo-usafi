# Shop paging · 23 December 2026

## Delivery

Fast-forwarded to `0d57cb79`. Family logic and links are in `b857a72b`. Controls and sample are in `858ad0bf`. The visible Shop and FamilyCard are unchanged. The local-only `/dev/shop-paging` (add `?lang=sw`) example uses read-only shelf data and simple server-rendered cards. It returns 404 outside development.

## Adopting it in Shop

1. Follow `src/app/dev/shop-paging/page.tsx`. Await `shopRequest(params)`, then run `shopPage(groupFamilies(catalogue.products), catalogue, query)` on the server. Keep the full cached shelf there. Pass only the six position values and preferences to one persistent `ShopPaging`. Key each direct card wrapper by family ID and set `data-family` to that ID. Use the returned `defaultSku`. Set `--shop-results-offset` to clear the sticky header.
2. `bestSellerEnd` is the first zero-based index on this page of More Products. Zero means start there, the page length means all best sellers, and null hides headings. Facets count distinct families with the other filters applied. Use `shopHref` for filter, search, sort and page changes. Preserve repeated brand keys and use the clamped position. Propagate catalogue errors to retry UI.
3. Enable the sample's Accept-CH and Critical-CH headers for both Shop paths. A viewport hint selects 12 or 24 at 1024px. CSS selects the density at 600/1024px before paint. A valid per-page URL wins over the saved cookie. Without hints, a session width cookie and a CSS loading state allow one corrective server refresh on mismatch. No-script clients without a hint or cookie get 12 with working links.
4. Give each valid unfiltered page its own canonical and matching EN/SW alternates. Omit page 1. Mark explicit per-page, filtered, sorted, search and invalid variants noindex, follow. Keep them crawlable, retain the stricter staging policy and link every public SKU through the product sitemap. Never canonicalise page 2 to page 1.

## Local checks

On `858ad0bf` with `. ./scripts/dev/Use-LocalSupabase.ps1` and port 3404 only, `npm run typecheck`, `npm run i18n:check` (2,544 keys), `npm test` (1,817 tests), `npm run lint` (17 existing warnings, zero errors) and `npm run build` passed. Both built sample URLs returned 404. Server stopped.

`node docs/qa/REDESIGN-PAGING/check.mjs` passed in Chromium. EN and SW at 320, 390, 820, 1180 and 1440 covered the first 12 visible frames, 44px controls, keyboard, bottom return, density choices, resizing and persistence. Phone tests also checked no-JS paging and empty results. See [measurements](results.json), [page change](en-390-next.jpg), [density](sw-1440-rows.jpg), [per page](en-390-select.jpg) and [reduced motion](sw-390-reduced-next.jpg). Frames join top and bottom crops, with the Next development badge hidden.

## Limits

The current `StorefrontLayout` still passes all products to `CatalogueProvider`. Split that payload at integration and fetch off-page cart SKUs and search suggestions on demand. Measure the integrated response and slow 3G again. No live traffic, authenticated checks or screen-reader listening test.
