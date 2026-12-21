# S2 Progress data

## What the scorecard receives

The [migration](../../../supabase/migrations/20261221153951_progress_scorecard.sql) adds 19 measures and a single settings row. [Progress](../../../src/lib/admin/progress.ts) reads 13 weeks or 35 days by default, oldest first, including the current period. Each metric carries its S1 sample and coverage. For example, pass `rows.map(row => row.completedOrders)` to `judgeWeek` with the selected date. The two service medians also have rolling four-week samples.

Only active staff can read the reports. Owner and Manager receive the money group. The database omits it for order staff. Demo orders are excluded. Only a flag indicates whether demos exist.

The Owner can set the trading date. Until then the first paid non-demo completion sets the start day. The Lead must set the verified clean-counting date after S0a goes live. Website numbers are **untracked** until then. Excluded windows leave paid orders intact. Confirmation time uses the plan's provisional Monday to Saturday hours of 08:00 to 18:00 in Tanzania. The full [measure definitions](../../analytics/DEFINITIONS.md#progress-data) include coverage, costs and stock.

## Local verification

I merged setup at `3377cc6c` and verified S2 through `7de99b60`. I used a disposable Supabase project on this computer. The temporary local runner used separate paths, ports, containers and network. All 35 migration files and all 29 database test files matched the project copies byte for byte. The test data was synthetic. No production data was read or changed.

| Check | Result |
| --- | --- |
| Fresh local reset | All 35 migrations applied in filename order. All 35 versions matched the local database history. |
| Local type generation | The generated body matched the local public schema output. The app keeps the existing nullable logo, draft and social link contracts in [types.ts](../../../src/lib/supabase/types.ts). |
| `npm run typecheck` | Passed |
| `npm run lint` | Zero errors and 12 warnings in unchanged files |
| `npm run i18n:check` | 1,871 keys in sync across English and Kiswahili |
| `npm run schema:check` | Passed. The check now compares the same Sheet conflict argument types independently of their order. |
| `npm test` | 1,276 passed, including five [reader tests](../../../src/lib/admin/progress.test.ts) |
| `npm run test:db:local` | 363 passed, including all five [S2 checks](../../../tests/db/25-progress.test.ts). Three external Sheet tests and one deferred checkout change were skipped. |
| `npm run build` | Passed with local Supabase and 259 static pages. |
| Rollback rehearsal | All four S2 objects disappeared inside a transaction. Rolling back the rehearsal restored the settings row. |

A storefront order and simultaneous demo counted as one completed order, TZS 1,800 of product sales and TZS 2,200 collected. An excluded week returned no visit count and kept the paid order. An observed empty week returned zero visits. Tests used signed-in local staff sessions. Browser screens are outside this data slice.

## Rollback

Restore the previous app version or remove calls to the two readers first. The additive database objects can stay in place. To remove them, save the two settings dates in a private change record, then have the database owner apply a new migration in this order. Avoid cascading drops. If later features depend on these functions, resolve those dependencies first.

```sql
begin;
drop function public.jojo_progress_weeks(integer);
drop function public.jojo_progress_days(integer);
drop function jojo_private.progress_rows(integer, integer);
drop table public.progress_settings;
notify pgrst, 'reload schema';
commit;
```

This removes only the scorecard functions and its settings row. It leaves orders, stock history, website events and S0b exclusions intact. Regenerate the types from the restored local schema before rebuilding. To restore S2 later, reintroduce the migration contents in a new migration and restore the two saved dates.
