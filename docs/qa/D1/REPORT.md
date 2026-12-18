# D1 dashboard data foundation

## Data and permissions

The single forward migration `supabase/migrations/20261218120000_dashboard.sql` adds cost history, a private order-line snapshot, an internal sales view and three staff RPCs. Placement functions are unchanged. Owners and managers can append and read costs. Existing lines stay uncosted. The trigger takes the latest effective cost at insertion and ignores a supplied cost. Authenticated clients must select explicit permitted order-item columns. The raw snapshot and internal view are hidden even from staff clients.

`src/lib/admin/dashboard.ts` uses the signed-in server client. Pass `{ from, to }` as ISO timestamps with offsets. Use inclusive start and exclusive end, normally midnight in Dar es Salaam (+03:00). Failure returns null. A successful empty ranking returns an empty array. Order staff receive counts, stage durations, unit rankings and stock. Money keys are omitted.

- Summary has `current`, `previous` (same elapsed duration) and `now`. Stage medians are seconds for orders placed in each period, with null for an unobserved transition. The dashboard key `dispatched` maps to `out_for_delivery`. Awaiting confirmation is separate.
- **Collection limitation**. Only unpaid orders out for delivery are identifiable. Checkout stores a preferred clock time without a date. Add a scheduled date before including non-dispatched orders due today. Do not infer a date from placement or free text.
- Revenue and fees follow payment. Sales follow completion. Order discounts are allocated proportionally in whole TSh. Uncosted sales contribute to sales totals but are excluded from profit and the margin denominator. Show the coverage percentage beside partial results. Profit is null for wholly uncosted sales. Empty days show zero.
- Seller shares use the selected metric across the full period before limiting. Stock uses the main location. Cover uses trailing 30-day completed units and is null without recent sales.

## Application by Lead

1. Review the final combined migration and the column grants. Apply the file once through the approved migration process after confirming the intended target and prior migrations. Never reset a hosted database.
2. Regenerate and review database types, then refresh the saved schema contract after application. The checked-in D1 types are authored locally. The offline contract test reads pending signatures from the migration.
3. Verify role-specific reads before enabling the dashboard. Enter only approved costs. No prices, historical estimates or live data were loaded by D1.

## Verification

18 December 2026, code through `3f0f3b0`. The first DB run caught an incorrect state literal. The final run used a fresh Docker reset with the corrected migration.

| Check | Result |
| --- | --- |
| Local stack reset and `npm run test:db:local` | 332 passed, 0 failed, 4 skipped |
| `tests/db/21-dashboard.test.ts` | All 6 passed, including cost privacy, snapshot history, range maths, EAT dates, unpaid deliveries and role shaping |
| `npm test --silent` | 801 passed across 72 files, including 4 dashboard wrapper checks |
| `npm run schema:check`, `npx tsc --noEmit`, `npm run lint` | All passed |

The four skips cover three external Sheet checks and the deferred legacy checkout cutover. Local fixtures remain in the disposable stack. Reset locally before another full run. No hosted database, live Sheet, browser test or deployment was used. Dependency installation reported 17 audit findings (9 moderate, 5 high, 3 critical). Dependency remediation was outside D1.
