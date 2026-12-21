# S0b • Excluding test traffic

20 December 2026 · Code `c846d79d` and `cb1890e2` on `granular/jojo-backend-a8abb4` · Local only

## What changed

The [new migration](../../../supabase/migrations/20261221153950_web_exclusions.sql) lets the Lead exclude confirmed test periods from all seven website reports. It starts with an empty private table. It leaves events, orders, collection and retention intact. No dates were inferred from the traffic spike.

The [report reader](../../../src/lib/admin/analytics.ts) accepts the time bounds for both comparison periods. [Coverage](../../../src/lib/admin/journey.ts) merges overlaps and marks a fully excluded period as untracked. For a week, up to three excluded hours add a note. Longer gaps make the week partial. The helper keeps exact intervals. The existing summary bar groups internal gaps at the end.

A session can still count outside the window. The landing page and sales attribution queries needed their own checks because they read raw events separately. Paid sales and buyers still count without a traffic filter. See the [definitions](../../analytics/DEFINITIONS.md).

## Local checks

The usual local database held 269 orders and 13,915 events. I kept it intact by running the suite on an isolated local Supabase copy. Only the temporary runner’s paths, container names, network and ports changed. The test files and migration were identical to the committed versions.

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npx eslint src` | Passed with three existing warnings in QuickAdvance, PdpAddBar and PhotoZoom. The new database test also passed lint. |
| `npm test` | 1,136 passed |
| `npm run test:db:local` | 356 passed, including all four [new tests](../../../tests/db/24-web-exclusions.test.ts). Four existing skips cover three external Sheet checks and the deferred checkout change. |
| `npm run schema:check` and `npm run i18n:check` | Passed. All 33 local migration versions matched. English and Kiswahili keys matched. |
| `npm run build` | Passed with local settings. The final run built 258 static pages. |

From 11 am to noon the reports ignored seven test events from two sessions. Every report returned the gap. Unfiltered sales kept the paid order. The visit just before 11 am and the one at noon still counted. Removing this window restored both sessions. Adding it back excluded them again. The undo check ran in a transaction and was rolled back.

Owner and service writes succeeded. Anonymous, non-staff, order staff and Manager calls were denied. Reports withheld the reason. The local database check listed 22 warnings about existing policies and an extension, none naming these changes.

## Browser evidence

I signed in as local order staff in Chromium with reduced motion. Website Journey showed two sessions on the partially excluded day. With the entire day excluded, sessions and conversion showed **Not tracked** in English and **Haikufuatiliwa** in Kiswahili. One paid order remained visible. The next day showed a genuine zero with the excluded comparison still labelled. Neither language overflowed horizontally at 390, 430, 768, 1024, 1440, 1920 or 3440 pixels.

The screenshots show synthetic local data. See [English phone](en-390.png), [English desktop](en-1440.png), [Kiswahili phone](sw-390.png) and [Kiswahili desktop](sw-1440.png).

## Lead handoff

Only the Lead should apply the migration to the live database after review. Use the normal migration process in version order. If the tagged-link migration also changes these functions, preserve both filters and rerun the seven-report test before integration. The tracker, events route, Overview, charts and order details are unchanged.

Use the exact start and end of a confirmed test run. This example uses **local fixture dates only**. The end is exclusive.

```sql
select public.jojo_add_web_exclusion(
  '2026-12-10 11:00+03', '2026-12-10 12:00+03', 'LOCAL private test run'
);
```

To undo one window, the database owner can remove its exact row from `jojo_private.web_exclusions` using both timestamps and the reason. Retained events count again unless another window covers them. To retire the feature, use a follow-up migration to restore the prior definitions of `web_context`, `web_cohort`, `web_sales` and `jojo_analytics_top_pages`, revoke the add function and keep the private table for review.

The isolated test stack was stopped. The live database was untouched. Nothing was pushed or deployed.
