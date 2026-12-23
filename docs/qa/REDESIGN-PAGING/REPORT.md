# Shop paging · 23 December 2026

[Phone comparison](phone-comparison.jpg) · [Page 1](pager-en-first.png) · [Page 100](pager-three-digits.png) · [Kiswahili at 320px](after-sw-320.jpg) · [Five columns](five-columns.jpg)

The toolbar fits one 44px row. Phones have page links only below the products. Below 360px the choices are one or two columns. A saved third column returns at 360px. Arrows use icons at all widths, with English and Kiswahili names for screen readers. Both pagers disappear on one page.

Best sellers lead a continuous grid. Five columns use **10, 25 or 50** items for 2, 5 or 10 full rows. All other layouts use 12, 24 or 48. Changing page size or selecting five columns keeps the first visible family on the new page. Only the final page can have a short row.

## Evidence

Local Chromium with `. ./scripts/dev/Use-LocalSupabase.ps1` and `/dev/shop-paging` on port 3404. Long samples repeat local families in memory.

- [Alignment](alignment.mjs) · [28 cases](after.json). EN and SW, normal and long ranges at 320, 360, 390, 430, 820, 1180 and 1440px. Toolbar centre and grid edge errors were 0px. The footer was within 0.008px. Targets were at least 44px.
- [Centring regression](centres.mjs) · [20 cases](centres.json). At 4× resolution, rendered one-, two- and three-digit numbers were within 0.125 CSS px of painted button centres on both axes. Drawn SVG bounds and pill centres were 0px off, with 4px outer clearance for the row highlight. Checks include a delayed local font, navigation, resize, language change and the final short page.
- [Interactions](check.mjs) · [Results](results.json). Keyboard, focus, saved choices, first paint, empty results, ordinary links without JavaScript, range gaps, [motion](en-390-next.jpg) and [reduced motion](sw-390-reduced-next.jpg).
- Setup `0c58a227` includes the `cd405bdb` reference. Changes `2d24c229` and `2a0fc6f6`. Typecheck, EN/SW sync (2,547 keys), unit tests (1,826 passed) and ESLint (17 existing warnings, zero errors) passed. The production build passed. Both sample URLs returned 404 in the local build. Port 3404 is stopped.

One combined run logged an unexpected browser token error without a location. The isolated rerun with detailed error logging passed.

## Shop handoff

1. Follow [the dev sample](../../../src/app/dev/shop-paging/page.tsx). Run `shopRequest(params)` and `shopPage(groupFamilies(catalogue.products), catalogue, query)` on the server. Pass only the slice, position and preferences to the client. Keep `ShopPaging` mounted, key direct cards by family ID with `data-family`, honour `defaultSku` and set `--shop-results-offset` for the sticky header. Use `bestSellerEnd` for metadata only. Use `shopHref` with the clamped page and repeated brands. Propagate read errors.
2. Apply the sample viewport headers to both Shop routes. The server defaults to 12 below 1024px and 24 from 1024px and maps the saved size to full rows. Without a width hint, CSS holds the results while a session cookie enables a corrective refresh. With scripting off and no hint or preference, the fallback is 12.
3. Give each valid unfiltered page its own canonical URL and language alternates. Omit page 1. Use noindex, follow for explicit page sizes, filters, sorts, searches and invalid variants. Keep SKU sitemap links and staging restrictions.

Visible Shop and FamilyCard are unchanged. Split the full catalogue payload in StorefrontLayout during integration, then remeasure slow 3G. No live, authenticated or screen-reader listening tests.
