# Overview weekly progress

**Two completed orders followed by five now reads “Too early”.** The previous value stays visible. The page showed the same result in Kiswahili, “Bado ni mapema”. [See the English example](two-to-five-en.jpg) or [the Kiswahili example](two-to-five-sw.jpg).

## How to read the card

The new card sits between Right now and At a glance. It shows completed orders, website visits and conversion, each with a result and a short explanation. I used completed orders for the wireframe’s “Orders” row because it is the first order measure on the weekly scorecard.

- On Monday in Tanzania, the card shows **Last week**. From Tuesday it shows **This week** through today. The weekly result stays separate from the date range and Compare switch.
- The shared rules compare a finished week with a typical week when there is enough history. Otherwise they use the previous week. If a small sample calls for a four-week comparison, the reason names that window.
- A grey dot means **Same**. An open circle means **Too early**. Only a meaningful change gets an arrow. Better is green and Worse is amber. A hatched mark means the period was unavailable.
- The weekly card excludes demo orders. The existing date-range cards keep their original totals, including any local demo data. This is why the counts can differ. Website results without tracking say **Not tracked**. A measured zero remains a zero.

The page uses one signed-in weekly read from S2. It passes only the three non-financial results to the list. The date-range cards use their existing data, including completed order counts for money comparisons and visits with orders out of all visits for conversion. Order staff see completed orders and units in At a glance and no money figures.

## Checks

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npx eslint src` | No errors. Three existing warnings in QuickAdvance, PdpAddBar and PhotoZoom |
| `npm run i18n:check` | 1,915 matching English and Kiswahili keys |
| `npm test` | 1,287 tests passed across 133 files |
| `npm run build` | Passed with local Supabase |

Unit tests cover the change from 2 to 5, a normal move from 20 to 26, a meaningful change from 20 to 36, the reverse direction, small money and conversion samples, partial weeks, missing coverage, the Monday boundary, the typical week and the four-week fallback.

## Screenshots

Each picture uses the built app with a signed-in local test account in Chromium. Customer names are masked. The browser height was extended to capture the whole page at each width.

| Account and language | 390 px | 1440 px | 2560 px |
| --- | --- | --- | --- |
| Owner · English | [Phone](owner-en-390.jpg) | [Desktop](owner-en-1440.jpg) | [Wide](owner-en-2560.jpg) |
| Owner · Kiswahili | [Phone](owner-sw-390.jpg) | [Desktop](owner-sw-1440.jpg) | [Wide](owner-sw-2560.jpg) |
| Order staff · English | [Phone](order_staff-en-390.jpg) | [Desktop](order_staff-en-1440.jpg) | [Wide](order_staff-en-2560.jpg) |
| Order staff · Kiswahili | [Phone](order_staff-sw-390.jpg) | [Desktop](order_staff-sw-1440.jpg) | [Wide](order_staff-sw-2560.jpg) |

The pictures were captured on Monday 21 December 2026, so the card covers 14–20 December. At capture time the local weekly reader had no trading start and no start for clean website counts. The card therefore shows “Not trading yet” for completed orders and “Not tracked” for both website rows. The separate At a glance totals still include the local demonstration data and previously recorded visits.

Across the 12 views, the browser found no clipped card content, misaligned verdicts, neutral arrows or page overflow. The visible controls met the 44-pixel minimum. All six order staff views had no money amounts. On the phone, the September 29–30 comparison against September 27–28 showed 5 completed orders and a previous value of 2 in both languages. Turning Compare off removed the comparisons without changing the week.

### Illustrations with sample numbers

The [English](example-en.jpg) and [Kiswahili](example-sw.jpg) examples show the same card rendered separately with sample numbers. The upper card is the finished week shown on Monday. The lower card is Tuesday’s unfinished week. Both examples use the actual verdict rules. The browser checked that only Better and Worse had arrows. No sample records were written to the database.

## Handoff

The local checks used Chromium with simulated screen widths. The local app server was stopped. Nothing was pushed or deployed.

**Follow-up after S6.** The weekly card now links to the merged S3 scorecard for the displayed week. See [See progress on desktop](progress-en-1440.jpg) and [Tazama maendeleo on a phone](progress-sw-390.jpg). The screenshots show Last week because the check ran on Monday. The Kiswahili wording is ready for native review.

In local Chromium, the Owner used Enter and order staff clicked the link in English at 1440 px and Kiswahili at 390 px. All four visits kept the language and selected 14–20 December even with the Overview range set to November. The link was 44 px high, aligned with the title and arrow, and fully visible. The staff scorecard showed no money rows. Typecheck, build, 2,022 translation keys and 1,337 unit tests passed. ESLint reported 12 existing warnings and no errors.

The weekly card and explanation logic are in `WeekCard.tsx` and `weekly.ts` at `59d3594c`. The date-range comparisons are in `KpiCard.tsx` and `kpi.ts` at `521000bc`. The final alignment, translations and extra tests are in `c33362e3`. These files are under `src/components/admin/overview/`, with the integration in `AdminOverview.tsx` and translations in the English and Kiswahili dictionaries.
