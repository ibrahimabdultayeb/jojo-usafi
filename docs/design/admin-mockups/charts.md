# Overview charts for owner review

[Open the interactive prototype](charts.html) · [Compare the approved Overview](overview.html)

**Decision requested** — Try the paired bars and the linked day readout before approving an app change. This is a chart study with illustrative data, isolated from the store. It keeps the trend beside the pipeline and pairs best sellers with stock. The three mini charts are examples for metrics with daily values. They do not propose moving or replacing the approved Overview cards.

## How to try it

1. Start on **7 days**. Saturday 19 Dec is the latest complete shop day. Its TSh 1,784,200 compares with TSh 1,220,000 on Saturday 12 Dec. The change is +TSh 564,200 (+46.2%).
2. Hover or tap **18 Dec**, then switch to **Gross profit**. Both amounts fall below zero. On **16 Dec**, profit is unknown, while **Orders** is a measured zero. Earlier dates still have orders even though the website was untracked.
3. Select **20 Dec**. The stripes mean today is still in progress. The comparison is against a whole earlier day. The figures are as of 12:08 East Africa Time (EAT), without a projection.
4. Turn **Compare** off and try **Today**, **30 days**, **This month**, **Last month** or **Custom**. The example calendar runs from 1 Nov to 20 Dec 2026 with earlier comparison data. This limit applies only to the example. Try 16 Nov alone for a quiet day.
5. Switch light/dark or English/Kiswahili at the top. On a phone the sun and moon switch the palette. Use Tab to reach the selected metric, the plot or a mini. Arrow keys move through tabs or days, Home and End jump to the ends. The day buttons give a larger touch target. Escape closes the date editor.

## What the marks mean

| Mark | How to read it |
| --- | --- |
| Solid blue on the left | The current day. Bar height measures a value from zero. The same blue measures ordinary counts and shares elsewhere. |
| Outlined bar on the right | The corresponding day of the immediately preceding interval. It uses the same axis and zero. The outline keeps the comparison distinct even without colour. |
| Pale column and bold date | The day being read. A ring follows that date in every mini. The larger endpoint dot marks the latest day in the range. |
| Diagonal stripes on a bar | Today's partial value. The legend and readout also say “Today so far”. |
| Open circle at zero | A recorded zero. It has no positive height. |
| × and a break in the mini | Cost unknown. The figure and change cannot be calculated for that day. No line bridges a missing value. |
| Below the baseline | A loss. Current losses are red, earlier ones keep their comparison outline. A signed change shows direction independently of whether a profit was positive. |
| Green, red, amber | Green indicates an increase or completed outcome. Red indicates a decrease, loss, failed delivery or no stock. Amber identifies unknown costs and low cover. Cancelled orders use muted text and fill. All have labels or signs. |
| Website coverage strip | Each cell represents a shop day. Blue means some observation, even if only part of that day. Grey hatching means no tracking. The selected date shows its coverage in words. This strip never stands for the number of visits. |

Both palettes use only `--surface`, `--surface-2`, `--border`, `--text`, `--muted`, `--accent`, `--accent-soft`, `--compare`, `--grid`, `--positive`, `--negative` and `--warning`. The first five set the card, background, rules, figures and captions. Accent and soft accent distinguish values and selection. Comparison outlines are stronger than gridlines. Keep these roles when substituting the lighter themes.

## Where the numbers come from

The [Overview loader](../../../src/app/%28admin%29/admin/page.tsx) requests a summary, website analytics and current daily rows. It requests earlier daily rows only for comparison. The prototype makes no requests. It uses fixed examples aligned to the approved mockup's week, with extra dates, costs and outcomes for interaction tests. Catalogue names and SKUs identify the products. All quantities, cash figures, stage times and stock balances are illustrative.

**Daily trend.** The [database definition](../../../supabase/migrations/20261218120000_dashboard.sql) and [trend builder](../../../src/lib/admin/dashboard-trend.ts) distinguish these measures.

| Measure | Source and unit |
| --- | --- |
| Revenue | `revenue` sums non-cancelled payments by payment date, including delivery fees. TSh axes shorten thousands and millions to K and M. The readout gives whole shillings. |
| Gross profit | `gross_profit` uses completed product sales less recorded costs, by completion date. Unknown costs are excluded. A day with sales and no usable costs can be null. A numeric day can still include only some known costs. |
| Orders | `orders` counts orders placed that day, excluding cancellations. The scale uses whole counts. |

[Ranges](../../../src/lib/admin/dashboard-range.ts) use calendar days in Tanzania. Today is one day. The rolling ranges include today. This month starts on the first and ends today. Last month is the full preceding calendar month. Both custom dates count. Compare aligns day one with day one of the immediately preceding **equal number of days**, including for month ranges. Both dates are printed. Turning comparison off removes earlier bars, values, columns and changes, then recalculates the scale.

The plot and corresponding mini include zero and the extrema of visible series. Narrow screens keep the value axis fixed and let long ranges scroll by day. The readout stays outside the plot. Hover, touch and keys leave the last selection in place. A range change starts on the last complete day if available. The daily table, accessible slider values and polite status announcement expose exact readings. Only control colours and the switch can transition, and only with motion enabled.

Change is current minus previous. Divide by the absolute previous value for the percentage. With a zero baseline show just the amount. With an unknown value suppress both deltas. Known profit totals exclude unknown costs, with a note. If no trading day has usable costs, show the unknown state. Quiet zeroes cannot beat a day trading at a loss.

**KPI examples.** Use the daily mini for collected revenue. The same pattern fits gross profit and placed orders where those cards exist. On the approved five cards, drop the decorative curves for completed orders and average order value unless daily completion counts are explicitly loaded. The helper `getDashboardCompletions` exists but the current Overview does not call it. Never divide by placements. Keep sessions and conversion as period figures. [Website coverage](../../../src/lib/admin/journey.ts) uses `tracking_since`, `retained_from` and `refreshed_at`. Before tracking starts, display “Not tracked yet” for website data only. Keep expired history distinct. Neither is evidence of zero sales.

**Order pipeline.** New, confirmed, preparing and out for delivery divide by their combined live count. The median time beside them describes orders placed in the selected period. Completed, failed and cancelled divide by their own outcome total for that period. A zero denominator leaves empty tracks and no percentage.

**Best sellers.** Units, revenue and profit re-rank completed product lines. Use the supplied `share_pct` across the entire result, including unlisted products. Never scale the leader to 100%. For loss-making or undefined shares, keep the figures and omit misleading lengths. The example can inspect all its rows. In the app do not infer that a limited top ten contains every loss. If the supplied shares cannot be interpreted safely, show values only.

**Stock watch.** The seven divisions measure estimated days of cover against the existing under-seven-day watch threshold. The source uses the rolling 30-day sales pace and available inventory. Six days fill six divisions. Out of stock has an empty track with explicit wording. It stays a current snapshot when dates change.

## Implementation after approval

| Area | Change | Preserve |
| --- | --- | --- |
| `AdminOverview.tsx`, `overview/Insights.tsx` | Pass the shop date and a small, separate website coverage summary to the chart. Pass the active date through a shared client selection where minis need it. | Approved bands, Suspense boundaries, role checks, order links and server-loaded rows. No extra queries for this design. |
| `overview/TrendPanel.tsx`, `DailyRibbon.tsx`, `insights.module.css` | Replace the dashed path with adjacent bars. Add a legend, signed change, tap persistence, partial label, step controls and daily table. Keep calendar alignment and one shared scale. | Existing metric selection, keyboard slider, paid/completed/placed links, totals, best day and retry states. Keep `ribbonScale` in `ribbon.ts` and reuse `deltaPercent` in `dashboard-metrics.ts`. |
| `ActivityRibbon.tsx`, `overview/KpiCard.tsx`, `overview.module.css` | Reuse the existing [Activity Ribbon](https://reactbits.dev/micro/activity-ribbon) idea of inspecting a point by position. Add labelled endpoints, latest dot, selected value, zero line and gap-safe straight segments. Use the shared scale for matching measures. | Keep `SeriesPath.tsx` available to other consumers. The daily comparison needs no path animation. Keep the card's original value, cost coverage, retry and drill-down logic. |
| `overview/JourneySummary.tsx`, `journey.module.css` | Show coverage labels separately. Use intervals for long ranges instead of a cell per date. | Keep period-only website and completion cards, the existing coverage rules and the definitions link. |
| `overview/Insights.tsx`, `Operations.tsx`, `SellerList.tsx`, `ContextMeter.tsx`, `operations.module.css` | Use a shared continuous rail with a real zero. Add per-group totals, SKU shares and the seven-day cover track. | Keep active and outcome counts separate. Keep ranking queries, expanded details, permission checks, stock order, receive actions and the existing watch threshold. |
| Admin theme and dictionaries | Map the twelve chart variables once in the shared admin theme. Add labels and spoken readouts to `src/lib/i18n/dictionaries/en.ts` and `sw.ts`. | Keep the existing theme switcher and locale handling in the app. The prototype switches and all sample rows stay in this file only. |

Leave `RangePicker.tsx`, the page loader, Supabase functions, access controls and business rules in place. Validate aligned rows with `alignDays`. Missing, duplicate or failed rows need a retry state. A failed comparison keeps the current series with a message. Do not substitute a zero or reuse stale dates. Retain the orders-only view and units-only ranking for staff without financial access.

Before integration, test all-zero and loss-only periods, unknown and partly known costs, a zero baseline, missing prior data, partial tracking, expired history, role restrictions, slow and failed requests, empty and filtered results, focus recovery, both languages, and the range and order links. Check real assistive technology and touch devices in the integrated app.

## Verification

The original mockup kept the revenue basis, values and axis after selecting Orders and hovering another date. The offline prototype changed them in Chromium.

- [Light at 1440](../../qa/ADMIN-UI-CHARTS/light-1440.jpg) and [light at 390](../../qa/ADMIN-UI-CHARTS/light-390.jpg)
- [Dark at 1440](../../qa/ADMIN-UI-CHARTS/dark-1440.jpg) and [dark at 390](../../qa/ADMIN-UI-CHARTS/dark-390.jpg)
- [Four interaction frames](../../qa/ADMIN-UI-CHARTS/interaction.jpg) show the initial revenue selection, hover on 18 Dec, gross profit on the same day, then orders.

Playwright checked the local HTML with network access disabled. The layout pass exercised 504 combinations of seven widths (390, 430, 768, 1024, 1440, 1920 and 3440 CSS pixels), English/light and Kiswahili/dark, six ranges, three metrics and both comparison settings. It checked horizontal overflow, mark and date collisions, selection and removal of comparisons. The four full-page captures use English in both palettes with reduced motion.

Browser assertions covered mouse hover, simulated taps, tab and plot keys, visible focus, the live region text, custom date validation, scroll boundaries, financial signs, zeroes, missing costs, empty sellers, ranking and bar denominators. No outside requests or script errors were observed. This was an offline prototype check. No authenticated dashboard, database, physical handset or screen reader was exercised. The app remains unchanged pending approval.
