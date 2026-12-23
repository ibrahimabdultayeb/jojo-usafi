# Shop paging · 23 December 2026

## Alignment update

Setup `f3cceae3` → baseline `4cd3c6d2` → controls `681264e0`. The shared toolbar now uses one 44px row, saving 52px on phones. Below 600px the numbered pager sits below the products with the range above it. Wider screens also keep a small top pager. Both disappear on a single page.

[Phone comparison](phone-comparison.jpg) · [820 SW before](before-sw-820.jpg) · [820 SW after](after-sw-820.jpg)

The screenshots pair toolbar and footer crops. The long range uses a local sample of 201 cards repeated in memory. At 320px the long Kiswahili range reads **121–144/201** in the toolbar. The footer and spoken range retain “121–144 kati ya 201”. The picker menu and accessible name always use the full wording.

## Local checks

- [Before](before.json) and [after](after.json) by `node docs/qa/REDESIGN-PAGING/alignment.mjs`. All 28 combinations passed in Chromium. EN and SW at 320, 360, 390, 430, 820, 1180 and 1440px, normal and long ranges. The toolbar centres, grid edges, icons and pill all measured 0px off target. Footer error was at most 0.008px. Minimum target was 44px.
- `node docs/qa/REDESIGN-PAGING/check.mjs` covered keyboard, saved choices, focus return, single-page and empty results, phone links without JavaScript, [motion](en-390-next.jpg) and [reduced motion](sw-390-reduced-next.jpg). [Results](results.json).
- With `681264e0` and `. ./scripts/dev/Use-LocalSupabase.ps1`, `npm run typecheck`, `npm run i18n:check` (2,546 keys), `npm test` (1,823 passed), `npm run lint` (17 existing warnings, zero errors) and `npm run build` passed. Built sample routes returned 404. Port 3404 stopped.

## Adopting it in Shop

1. Follow `src/app/dev/shop-paging/page.tsx`. Use `shopRequest(params)` and `shopPage(groupFamilies(catalogue.products), catalogue, query)` on the server. Give one persistent `ShopPaging` the six position values and preferences. Key direct card wrappers by family ID, set `data-family`, use `defaultSku` and set `--shop-results-offset` for the sticky header.
2. Three columns remain available at 320px following the card checks. Set `narrowPhoneMax={2}` to cap widths below 360px without losing a wider saved choice. Test with `/dev/shop-paging?narrow=2` or `?fixture=long&per=24&page=6&lang=sw`.
3. `bestSellerEnd` is the first local index of More Products. Null hides headings. Count families using the other filters. Use `shopHref` for all changes with repeated brand keys and the clamped page. Propagate catalogue errors.
4. Adopt the sample's viewport headers for both Shop paths. Hints select 12 or 24 at 1024px. CSS sets density. Without hints, a session cookie and loading state allow a corrective refresh. No-script clients without hints or cookies get 12.
5. Self-canonicalise each valid unfiltered page with EN/SW alternates. Omit page 1. Use noindex, follow for size, filter, sort, search and invalid variants. Retain staging restrictions and public SKU sitemap links.

## Limits

Visible Shop and FamilyCard unchanged. `StorefrontLayout` still passes the full catalogue to the browser. Split that payload at integration and measure slow 3G again. No live traffic, authenticated checks or screen-reader listening test.
