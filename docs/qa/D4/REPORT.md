# D4 · Admin Overview

18 December 2026 · Code through `f40a48a4db7fbb793d150deece27c4dfe5411a05`, built on D3 `da75518` and D2 `3affa92`.

## Completed bands

- **Best sellers** lists five products initially. Expand to ten or open a row with a click, Enter or Space. Each ContextMeter shows the share of the selected metric across all sales in the period. Details include a daily units chart, available stock, days of cover and links to completed orders. Profit uses recorded costs only.
- **Stock watch** uses all products sold in the trailing 30 days. It lists products with under seven days of cover first, then sold-out items. Receive stock opens the selected SKU’s existing Add stock form. No inventory adjustment runs on navigation.
- **Deliveries today** shows confirmed, preparing and dispatched orders. Preferred times sort first, then untimed orders in placement order. Item counts sum quantities. The amount due is zero on paid orders. The first five rows are visible with a control to show the full queue.
- **Sales by zone** uses completed product sales after discounts and excludes delivery fees. Order staff see completed order counts. **Payment mix** uses the value collected by payment date, including delivery fees, matching the revenue card.
- **Health** shows sync status, pending conflicts and product counts. Its missing-image and missing-cost links select matching product lists. Scheduled costs do not count until effective. A recorded zero cost counts as present.

The main changes are under `src/components/admin/overview/`, `src/lib/admin/dashboard.ts` and `src/lib/admin/dashboard-operations.ts`. Related changes cover the loading layout, ContextMeter, English and Kiswahili dictionaries, product and order filters, stock receipt link and tests. The offline schema check reads the D1 cost table definition from the existing migration. No new migration or permission changes.

## Screenshots

| Signed-in fixture | Full-page JPEG |
| --- | --- |
| Owner | [1440 px](owner-1440.jpg) · [390 px](owner-390.jpg) |
| Order staff | [1440 px](order-staff-1440.jpg) |
| Owner, empty sales period | [1440 px](empty-1440.jpg) |

The production build used the local Docker database. Browser traffic was restricted to the local app. The screenshots use synthetic accounts, orders and costs. The empty period is 1–7 January 2019. Current queues, stock watch and catalogue health remain visible because they describe current conditions.

## Verification


| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Passed |
| `npx eslint src` | Passed |
| `npm test --silent` | 838 tests passed in 76 files |
| `npm run i18n:check` | 526 matching keys |
| `npm run build` | Passed, 252 static pages generated |
| `git diff --check` | Passed |

- Signed in through the local app in Chromium as Owner and Order staff. Both roles passed English and Kiswahili layout checks at 390, 430, 768, 1024, 1280, 1440, 1920 and 3440 CSS pixels. All four JPEGs are below 325 KB.
- Verified Enter and Space, five and ten rows, all Owner rankings, the first seller’s share, stock visibility, the preferred-time order and the full queue count. Compared zone values and eight Owner and six Order-staff order links against the local orders. Both product filters matched Health. Opened the correct SKU’s Add stock form without submitting.
- Checked the staff view for restricted controls, financial figures and financial data keys. Staff see unit rankings, counts, read-only cover and catalogue image coverage. Sync details and cost information remain restricted by the existing permissions.
- Simulated local failures separately for rankings, stock, deliveries, zones, payments and costs. Checked that the other cards remained usable, the failed query had a retry and the slow response showed loading placeholders. Exercised the empty period for both roles.
- Ran axe on the Overview with an expanded seller and reduced motion at 390, 768, 1024, 1280 and 1440 for both roles. It reported no violations and flagged some contrast checks as incomplete. A separate calculation using computed text and background colours gave a minimum ratio of 5.74 to 1. Full accessibility certification is outside the scope of this browser check.

## Limits

- Checkout records a preferred time without a scheduled date. Deliveries today shows the active queue regardless of placement date. The collection chip still counts unpaid dispatched orders only.
- The shared local dataset changed during testing. The final captures use local synthetic data including a fresh set of 29 D4 orders and nine sample costs. No hosted data, real stock movement, live Sheet sync or deployment was involved. The build skipped structured product data for an unrelated invalid-price fixture.
- Browser sign-in covered the two requested roles. Manager uses the Owner’s dashboard capabilities. Real cost entry and release validation remain separate D5 and D6 work.
