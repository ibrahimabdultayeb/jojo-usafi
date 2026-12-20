# Overview charts · Round 2

[Open the offline prototype](charts.html) · [Approved Overview layout](overview.html)

The first version changed figures instantly and hid the date editor until it was opened. This version keeps the full revenue history and both date handles in sight. One selection drives the daily chart, the number cards, website coverage, completed outcomes and product rankings. The current queue and stock balances stay fixed at the sample snapshot.

## Try it

1. Select **30 days**. Watch the handles open out, the seven existing bars slide across and the additional dates grow from zero. Try **Today**, **7 days**, **This month** and **Last month**. The example ends on 20 December 2026 at 12:08 EAT. Today's stripes indicate a partial day against a full earlier day.
2. **Drag either end** to resize by whole days. Drag inside the highlighted area or use the double arrow underneath it to move both dates together. **Custom** highlights as soon as the span changes. Selecting Custom directly puts focus on the first handle. No date editor opens.
3. Tab to a handle. Arrow keys change its date by one day and Shift with an arrow changes it by seven. Home and End go to the first or last permitted date. The two dates can meet for a single day. Focus the middle grip and use the same keys to move the span without changing its length.
4. Return to **7 days**, point to **18 Dec** and switch to **Gross profit**. Both amounts are below zero. On **16 Dec** profit is unknown while **Orders** is a recorded zero. Select **Compare** twice to make room for the earlier bars again. Change it again mid-slide to see the chart reverse.
5. Hover, tap, use the day buttons or press the arrow keys on the graph. Read the dates and amounts above the graph or open the daily table. The cards follow that day. Change the ranking to **Profit** to watch products move into profit order. Try the theme and language switches in the header.

## Range and motion

[React Bits Trim Range](https://reactbits.dev/micro/trim-range) supplies the selection model, pointer capture, draggable span, two grips and ruler. The [registry response](../../reference/reactbits/TrimRange-TS-TW.json) is archived unmodified. The [local component](charts-src/TrimRange.tsx) uses Motion 14, CSS and inline SVG. Audio, transport controls and external icons have been removed from the running prototype.

The ruler always shows the **50 shop days from 1 Nov to 20 Dec**. Its bars are daily revenue even when the larger chart shows profit or orders. At 390 pixels the whole strip fits. Fewer date labels keep it legible and both ends stay reachable. The two 44 × 52 pixel targets extend away from the span, so they remain separate even on a one-day range. The grip underneath gives that small selection another place to grab. The complete selected dates and inclusive count remain printed above.

- Bars are keyed by shop date. Their signed SVG paths move over 390 ms with an ease-out and up to 60 ms of stagger. Added and removed bars grow or shrink at zero. The comparison bars have their own keys. Grid positions and the baseline move while tick labels crossfade.
- The selection and mini rings follow the cursor. The lines retain gaps. Selected controls reuse the project's Rubber Segment edge motion, adapted for two rows on phones. Figures use the existing admin Counter's rolling digit strips. Product rows use Motion layout changes keyed by SKU. Rail lengths use horizontal scaling. Stock fills on entry and remains unchanged when only the period changes.
- The reduced-motion treatment uses a 120 ms opacity fade. The outgoing copy is inert and hidden from assistive technology. Focus and the live announcement stay with the interactive controls. No drawing movement is required in that mode.

## Build and repeat the checks

Run this single command from the project root with the existing dependencies.

```powershell
node node_modules/vite/bin/vite.js build --config docs/design/admin-mockups/charts-src/vite.config.mts
```

The [local Vite configuration](charts-src/vite.config.mts) writes only `charts.html`. Open that file directly. The page contains the classic script, CSS and icons. No server, network, package changes or live data are needed.

To reproduce the checks and frame strips, run `node docs/design/admin-mockups/charts-src/verify.mjs`. This script uses the installed Playwright and Sharp in isolation from the app.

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

The plot and corresponding mini include zero and the extrema of visible series. Narrow screens thin the printed date ticks and retain one group per day. The step buttons give precise access when the bars are close. The readout stays outside the plot. Hover, touch and keys leave the last selection in place. A range change starts on the last complete day if available. The daily table, accessible slider values and polite status announcement expose exact readings.

Change is current minus previous. Divide by the absolute previous value for the percentage. With a zero baseline show just the amount. With an unknown value suppress both deltas. Known profit totals exclude unknown costs, with a note. If no trading day has usable costs, show the unknown state. Quiet zeroes cannot beat a day trading at a loss.

**KPI examples.** Use the daily mini for collected revenue. The same pattern fits gross profit and placed orders where those cards exist. On the approved five cards, drop the decorative curves for completed orders and average order value unless daily completion counts are explicitly loaded. The helper `getDashboardCompletions` exists but the current Overview does not call it. Never divide by placements. Keep sessions and conversion as period figures. [Website coverage](../../../src/lib/admin/journey.ts) uses `tracking_since`, `retained_from` and `refreshed_at`. Before tracking starts, display “Not tracked yet” for website data only. Keep expired history distinct. Neither is evidence of zero sales.

**Order pipeline.** New, confirmed, preparing and out for delivery divide by their combined live count. The median time beside them describes orders placed in the selected period. Completed, failed and cancelled divide by their own outcome total for that period. A zero denominator leaves empty tracks and no percentage.

**Best sellers.** Units, revenue and profit re-rank completed product lines. Use the supplied `share_pct` across the entire result, including unlisted products. Never scale the leader to 100%. For loss-making or undefined shares, keep the figures and omit misleading lengths. The example can inspect all its rows. In the app do not infer that a limited top ten contains every loss. If the supplied shares cannot be interpreted safely, show values only.

**Stock watch.** The seven divisions measure estimated days of cover against the existing under-seven-day watch threshold. The source uses the rolling 30-day sales pace and available inventory. Six days fill six divisions. Out of stock has an empty track with explicit wording. It stays a current snapshot when dates change.

## Implementation after approval

| Area | Change | Preserve |
| --- | --- | --- |
| `AdminOverview.tsx`, `overview/Insights.tsx` | Pass the shop date and a small, separate website coverage summary to the chart. Pass the active date through a shared client selection where minis need it. | Approved bands, Suspense boundaries, role checks, order links and server-loaded rows. Fetch only the permitted overview history for the ruler. |
| `overview/TrendPanel.tsx`, `DailyRibbon.tsx`, `insights.module.css` | Replace the dashed path with adjacent bars. Add a legend, signed change, tap persistence, partial label, step controls and daily table. Keep calendar alignment and one shared scale. | Existing metric selection, keyboard slider, paid/completed/placed links, totals, best day and retry states. Keep `ribbonScale` in `ribbon.ts` and reuse `deltaPercent` in `dashboard-metrics.ts`. |
| `ActivityRibbon.tsx`, `overview/KpiCard.tsx`, `overview.module.css` | Reuse the existing [Activity Ribbon](https://reactbits.dev/micro/activity-ribbon) idea of inspecting a point by position. Add labelled endpoints, latest dot, selected value, zero line and gap-safe straight segments. Use the shared scale for matching measures. | Keep `SeriesPath.tsx` available to other consumers. Use a signed bar path for daily comparison. Keep the card's original value, cost coverage, retry and drill-down logic. |
| `overview/JourneySummary.tsx`, `journey.module.css` | Show coverage labels separately. Use intervals for long ranges instead of a cell per date. | Keep period-only website and completion cards, the existing coverage rules and the definitions link. |
| `overview/Insights.tsx`, `Operations.tsx`, `SellerList.tsx`, `ContextMeter.tsx`, `operations.module.css` | Use a shared continuous rail with a real zero. Add per-group totals, SKU shares and the seven-day cover track. | Keep active and outcome counts separate. Keep ranking queries, expanded details, permission checks, stock order, receive actions and the existing watch threshold. |
| Admin theme and dictionaries | Map the twelve chart variables once in the shared admin theme. Add labels and spoken readouts to `src/lib/i18n/dictionaries/en.ts` and `sw.ts`. | Keep the existing theme switcher and locale handling in the app. The prototype switches and all sample rows stay in this file only. |

In [RangePicker.tsx](../../../src/components/admin/overview/RangePicker.tsx), replace the Overview-only `editing` state, collapsed custom form and date inputs with this permanent band at the top of `TrendPanel.tsx`. Keep the existing preset names, Compare, validation and URL helpers. Lift the active span to the shared Overview parent. Update from already loaded dates while dragging, then commit one URL change on release or a settled keyboard selection. Keep the separate journey filters working. Use the shop calendar, with no hard-coded sample limits in production.

The current loader only fetches the selected and comparison series. Supply a bounded daily history using existing server checks. Staff without finance permission must receive an orders-only strip. Reuse the existing range queries for outcomes and rankings. Keep the last confirmed figures visible with a pending indicator while new server data loads. Never present values for the old range under a new label.

Preserve Supabase permissions and business rules. Validate aligned rows with `alignDays`. Missing, duplicate or failed rows need a retry state. A failed comparison keeps the current series with a message. Do not substitute a zero or reuse stale dates. Retain the orders-only view and units-only ranking for staff without financial access.

Before integration, test all-zero and loss-only periods, unknown and partly known costs, a zero baseline, missing prior data, partial tracking, expired history, role restrictions, slow and failed requests, empty and filtered results, focus recovery, both languages, and the range and order links. Check real assistive technology and touch devices in the integrated app.

## Round 2 verification

[Playwright checks](charts-src/verify.mjs) opened the compiled file directly in offline Chromium. Each strip shows the start, an intermediate frame around 150 ms and a frame around 450 ms. The script also samples the actual bar dimensions or handle position three times so a static picture cannot pass as movement.

| Interaction | What to look for |
| --- | --- |
| [7 days to 30 days](../../qa/ADMIN-UI-CHARTS-2/range.jpg) | The starting handle moves left. The original week shifts to the right as new days grow. |
| [Revenue to gross profit](../../qa/ADMIN-UI-CHARTS-2/metric.jpg) | The baseline rises. Look for the loss on 18 Dec and the missing cost on 16 Dec. |
| [Compare off](../../qa/ADMIN-UI-CHARTS-2/compare-off.jpg) | Earlier bars shrink and fade while current bars widen. |
| [Compare on](../../qa/ADMIN-UI-CHARTS-2/compare-on.jpg) | The outlined bars grow back and the current bars make room for them. |
| [Drag the start handle](../../qa/ADMIN-UI-CHARTS-2/drag.jpg) | Selection grows from seven days to 21. The ending date stays fixed. |

The layout pass covers 32 combinations of 390, 430, 768, 1024, 1440, 1920, 2560 and 3440 CSS pixels with both languages and palettes. It checks overflow, grip bounds and ruler labels. The interaction pass checks keyboard limits and seven-day steps, dragging the span, touch emulation on the end handle, preset day counts, day readouts, the table, ranking changes, motion reversal, the selected ring, the narrow Kiswahili summary and the 120 ms reduced-motion fade.

No console errors, warnings or network requests were observed in the offline page. The root typecheck passed and the unit suite passed all 1,098 tests. These checks cover sample data in Chromium and the existing project tests. They do not establish live authenticated behaviour, physical-device performance or screen-reader output. No store or admin application code changed. Owner approval comes before integration.
