# D3 · Daily trend and order pipeline

18 December 2026 · Verified code `5d2618b2ae584d0bc1948b5d1f47e192fb436767`, built on D2 `3affa92`.

## Implementation

**Daily trend** shares the selected period’s time series with the KPI ribbons. Comparison adds one request for the preceding equal number of Dar es Salaam days. The server aligns dates and restricts the interactive chart to permitted metrics. Each bar and the dashed comparison line share a zero baseline and scale. Missing costs leave gaps. Total and best-day links open the matching paid, completed or placed orders.

**Order pipeline** separates current queues from selected-period outcomes. New counts only new orders. The action strip also includes orders awaiting confirmation. Each group’s bars use the sum of its own displayed rows. Median time uses the selected period’s stage transitions. A dash means no transition was observed. Failed and Cancelled links filter by the relevant event timestamp.

The page and loading state use the D2 grid and card slots. Changes include `AdminOverview.tsx`, `ActivityRibbon.tsx`, the components and styles under `src/components/admin/overview/`, the order model and filters, the two dictionaries, and `src/lib/admin/dashboard-trend.ts` with tests. No migration was required.

## Local screenshots

| Signed-in role | Desktop | Phone |
| --- | --- | --- |
| Owner | [1440 px](owner-1440.jpg) | [390 px](owner-390.jpg) |
| Order staff | [1440 px](order-staff-1440.jpg) | [390 px](order-staff-390.jpg) |

Playwright used the production build and local fixture accounts against the existing Docker seed. All four JPEGs are below 200 KB. The final seven-day view shows 124 orders and TSh 1,516,100 collected. A new order appeared in the local stack during testing. The final checks used current local records for comparison.

## Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Passed after the build finished regenerating Next.js types |
| `npx eslint src` | Passed |
| `npm test --silent` | 834 passed in 75 files |
| `npm run i18n:check` | 470 matching keys |
| `npm run build` | Passed, 252 pages generated |
| `git diff --check` | Passed |

- Both roles passed browser checks in English and Kiswahili at 390, 430, 768, 1024, 1280, 1440, 1920 and 3440 CSS pixels. The chart spans eight desktop columns with four for the pipeline. They stack below 1280. The phone chart remains visible.
- Checked arrow navigation, hover, Home, current and previous values against local records, all three Owner metrics, the counts-only staff view, comparison off, retention of the selected metric, reduced motion and the initial chart animation. Chromium exposed the exact day and comparison values in a polite live region after each arrow press.
- All seven pipeline links matched the local order counts for both roles. The empty range kept its current queue and showed zero outcomes. Tested single-day and 30-day ranges.
- Simulated local query failures separately for the prior series, all series and summary. The current chart survived a missing comparison, the pipeline survived a failed series, and the chart survived a failed summary. Retry restored the view. The final browser run had no page errors after moving date-range formatting to the server.

## Limits and next step

Accessibility checks inspected Chromium’s accessibility tree. No audible screen-reader session was run. Manager permissions were unit-tested. The build reported an existing invalid-price fixture in storefront structured data. No hosted data, shared QA suite or deployment was used. D4 can use the remaining dashboard slots for best sellers, stock, deliveries and health.
