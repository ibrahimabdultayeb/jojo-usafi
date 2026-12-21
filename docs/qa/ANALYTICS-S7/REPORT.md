# Run-out forecast and reorder list

## What changed

**Built and checked locally on 21 December 2026.** Open **Reports → Reorder list** or **More → Reorder list**. Order staff can use More without opening financial reports. No push, deployment or live database access took place. The [Overview follow-up](#overview-parity-check) is now complete locally.

The setup merge advanced the worktree to `6f2e60a9`. The code under test includes these commits.

| Commit | Changes |
| --- | --- |
| `4a2db591` | [Migration](../../../supabase/migrations/20261221190000_stock_forecast.sql) and [database types](../../../src/lib/supabase/database.types.ts) generated from local Supabase |
| `7efed5a3` | [Reader](../../../src/lib/admin/stock-forecast.ts), sorting, unit and [database tests](../../../tests/db/27-stock-forecast.test.ts), offline schema contract and rollback rehearsal |
| `e28eb619`, `e8a5e136` | [Reports page and save action](../../../src/app/%28admin%29/admin/more/analytics/reorder/), [list and settings](../../../src/components/admin/reorder/), Reports and More links, page title, English and Kiswahili copy, phone layout and alignment |

Owners and managers can edit the shop defaults and each supplier’s delivery time. Clearing a supplier value restores the default. The settings action checks stock-edit permission, the database checks active membership and role, and the change enters the audit log. The general shop settings policy stays Owner-only. The database omits supplier details, stock values and slow-mover details for order staff. The reader also strips unexpected fields. Only stock editors get Receive stock links.

## How the figures work

**The main check passed.** A product sold 16 real units and spent 20 of 28 days out of stock. The result was **16 ÷ 8 = 2 units per day**. With no stock left, three days for delivery and 14 days of cover, the list suggested **34 units**. A simultaneous 16-unit demo sale and its reservation had no effect on the pace.

- The calculation counts paid, completed, non-demo sales by completion time. It adds up the actual hours with stock available at the main location, including parts of days, from the movement balances after reservations. It removes demo movement effects from that history. Current stock is the inventory’s available quantity.
- The normal window is 28 rolling days. Only a full stockout uses the 90-day fallback. That test sold 20 units in 10 available days and also returned 2 per day. Fewer than five units or seven available days gives no estimate. Out-of-stock products show recorded views from the last seven days when tracking is available, excluding known test windows.
- Days left equals available units divided by pace. Run-out uses the current Tanzania date plus whole days left, rounding down to avoid a late order. The order date is that date less the supplier’s lead time. Product, family and brand supplier links are checked in that order. A missing override uses the shop default. Same-day supply is allowed.
- Multiply pace by the sum of lead time and cover, then subtract current stock. The result rounds up and stops at zero. The list shows a dash when no order is due or no estimate is supported. It puts positive suggestions first, ordered by deadline. Reports lists active products and searches by name or SKU. The shared meter displays up to seven days of cover.
- W4’s slow movers were first received at least 30 days ago, still have available stock and have no paid completion in the last 30 days. The cost total uses current unit costs and is withheld when a cost is missing.

## Overview handoff

**For the Overview worker.** In [StockWatch](../../../src/components/admin/overview/Operations.tsx), replace `getDashboardStock(now)` with `getStockForecast(role)` from `@/lib/admin/stock-forecast`. The old [dashboard reader](../../../src/lib/admin/dashboard.ts) requests `jojo_dashboard_best_sellers` with a 30-calendar-day pace. Leave that ranking for Best sellers.

1. Use the new reader’s `rows` and keep the existing retry state if the result is null. Use active products with known `available`. For the current watch threshold, keep sold products with zero available or a known `daysLeft < 7`. Compare the raw value before rounding. Keep missing pace unknown.
2. Use `product_id`, `sku`, `name`, `available` and `units` directly. Use `pace` as units per in-stock day. Map `daysLeft` to `days_of_cover` for StockMeter, rounding only the displayed value to one decimal. Do not recalculate from units or calendar days. Use `windowDays` to mark the 90-day fallback and update the old 30-day caption. Link to `/admin/more/analytics/reorder`.
3. After integration, compare the same SKUs in both screens, including the 8-day fixture and the 90-day fallback. See the completed check below.

## Overview parity check

**Passed on 21 December 2026.** Signed-in Playwright checks compared the same synthetic SKUs by code on Stock watch and Reorder list using isolated local Supabase. The briefing, expanded Best sellers cover and running-out alert also use S7 figures. S5 still determines which alerts fire.

| SKU | Sales and time in stock | Result on both screens |
| --- | --- | --- |
| S7-08 | 16 units in 8 of 28 days, excluding a demo sale and reservation | 2/day, out for 5 days, order 34 now |
| S7-90 | 20 units in 10 days using the marked 90-day fallback | 2/day, out for 40 days, order 34 now |
| S7-PACE | 56 units in 28 days, 9 available, two-day supplier lead | 2/day, 4.5 days left, runs out 25 Dec, order 23 units by 23 Dec |

The owner briefing matched the pace and both dates. Order staff saw the same pace and run-out date without purchasing instructions, costs, currency or stock-edit links. Six days of evidence gave S7-SHORT no forecast and kept it off Stock watch. Both languages passed layout checks from 390 to 3440 pixels. Typecheck, 2,199 translation keys, 1,462 unit tests and production build passed. ESLint had 12 existing warnings and no errors.

| Signed-in view | Stock watch | Reorder list | Briefing |
| --- | --- | --- | --- |
| Owner · EN | [390](parity-overview-owner-en-390.jpg) · [1440](parity-overview-owner-en-1440.jpg) | [390](parity-reorder-owner-en-390.jpg) · [1440](parity-reorder-owner-en-1440.jpg) | [390](parity-briefing-owner-en-390.jpg) · [1440](parity-briefing-owner-en-1440.jpg) |
| Owner · SW | [390](parity-overview-owner-sw-390.jpg) · [1440](parity-overview-owner-sw-1440.jpg) | [390](parity-reorder-owner-sw-390.jpg) · [1440](parity-reorder-owner-sw-1440.jpg) | [390](parity-briefing-owner-sw-390.jpg) · [1440](parity-briefing-owner-sw-1440.jpg) |
| Order staff · EN | [390](parity-overview-staff-en-390.jpg) · [1440](parity-overview-staff-en-1440.jpg) | [390](parity-reorder-staff-en-390.jpg) · [1440](parity-reorder-staff-en-1440.jpg) | Checked in browser |
| Order staff · SW | [390](parity-overview-staff-sw-390.jpg) · [1440](parity-overview-staff-sw-1440.jpg) | [390](parity-reorder-staff-sw-390.jpg) · [1440](parity-reorder-staff-sw-1440.jpg) | Checked in browser |

## Checks and screenshots

I ran `scripts/dev/Use-LocalSupabase.ps1` before the checks. The existing local instance on port 54321 was shared. I ran the reset, tests, type generation, production build and signed-in browser checks against an isolated Supabase project named `jojo-s7a8` on loopback ports 57321 and 57322. The temporary runner used that project’s container names, network and paths. All 37 migrations and 31 database test files matched the repository copies byte for byte. I removed the temporary project and network afterwards.

| Check | Result |
| --- | --- |
| Fresh local reset | All 37 migrations applied in filename order through `20261221190000`. All versions matched database history. |
| `supabase gen types typescript --local --schema public` | Regenerated locally. The repeat comparison matched after normalising line endings and the final newline. |
| `npm run typecheck` | Passed |
| `npm run lint` | Zero errors and 12 existing warnings in unchanged files |
| `npm run i18n:check` | 2,005 keys matched across English and Kiswahili |
| `npm test` | All 1,312 tests passed in 134 files |
| `npm run test:db:local` | 374 passed, including all four S7 tests. Three external Sheets checks and one deferred checkout cutover check skipped. |
| `npm run schema:check` | Passed, 37 migrations |
| `npm run build` | Passed with 259 static pages and the dynamic reorder route |

**Signed-in browser checks.** Playwright used the production build with disposable local users and synthetic sales. The screenshot quantities are examples. The Owner changed and restored the default, applied and cleared a supplier override, opened Edit by keyboard, recovered from an empty search, located a SKU, collapsed the sidebar and followed Receive stock to the correct product form. Order staff saw quantities and no TZS amounts, settings or receipt links. For the Manager, I temporarily denied the two functions separately. The failed save retained the entered value. Restoring access allowed a save. A failed read showed an error and retry restored the list.

**Layout.** With reduced motion enabled, the Owner view passed at 390, 430, 768, 1024, 1440, 1920, 2560 and 3440 CSS pixels in both languages. Order staff passed at 390, 1440 and 2560. The [22 measurements](layout.json) show no horizontal overflow, tabular figures, centred action icons and less than one pixel of variation between the main figures’ vertical centres at desktop widths. The screenshots show the final layout. Animation timing and a deliberately slow connection were not measured.

| Signed-in view | 390 | 1440 | 2560 |
| --- | --- | --- | --- |
| Owner · English | [Phone](owner-en-390.jpg) | [Desktop](owner-en-1440.jpg) | [Wide](owner-en-2560.jpg) |
| Owner · Kiswahili | [Phone](owner-sw-390.jpg) | [Desktop](owner-sw-1440.jpg) | [Wide](owner-sw-2560.jpg) |
| Order staff · English | [Phone](staff-en-390.jpg) | [Desktop](staff-en-1440.jpg) | [Wide](staff-en-2560.jpg) |
| Order staff · Kiswahili | [Phone](staff-sw-390.jpg) | [Desktop](staff-sw-1440.jpg) | [Wide](staff-sw-2560.jpg) |

The [settings screen](settings-en-1440.jpg) shows shop defaults and supplier overrides. Kiswahili copy still needs native review.

## Rollback and next step

I ran the [rollback rehearsal](rollback.sql) inside a local transaction. Both functions and all three settings columns disappeared, and the earlier Progress function remained. Rolling back the transaction restored both functions, the 3-day and 14-day settings and two suppliers using the default. I checked the restored schema again with local type generation.

For a real rollback, restore the previous app first. The additive database changes can stay in place. If removal is necessary, privately preserve the shop defaults and supplier overrides. Have the database owner use the two function drops and two table alterations from the rehearsal in a new migration, reload the schema cache and regenerate types. The rehearsal itself always rolls back. No orders or stock movements need to be removed.

The project owner confirmed S7’s migration is live. The Overview follow-up used the existing migration locally and made no database changes outside the disposable test stack.
