# ANALYTICS-DATA verification

19 December 2026 · Local Docker only · Branch `granular/jojo-backend-a8abb4`

## Scope

The storefront emits eight first-party events. The [tracker](../../../src/lib/analytics/tracker.ts) and [route](../../../src/app/api/events/route.ts) send and accept at most 20 events and 4,096 UTF-8 bytes per request. The browser flushes after 1.4 seconds, at a batch boundary or on page hide. It uses same-site fetch with keepalive, credentials omitted and no referrer. Neither checkout nor rendering waits for ingestion.

The endpoint validates the actual byte stream, rejects extra fields and cross-site requests, and respects DNT, GPC and Save-Data. It returns 204 for both accepted and discarded requests. A deferred service-role call has a 2.5-second timeout. Atomic shared counters allow at most 120 events per tab session and 6,000 globally per minute. These limit storage writes. They do not block incoming HTTP traffic or guarantee delivery.

The [single migration](../../../supabase/migrations/20261220120000_web_analytics.sql) adds restricted raw storage, private counters, coverage metadata, ingestion, cleanup and seven staff aggregate functions. It does not backfill traffic. The [typed readers](../../../src/lib/admin/analytics.ts) return null on transport, access or shape errors. [Definitions](../../analytics/DEFINITIONS.md) cover time boundaries, attribution, role differences and missing data. This change supplies data for the admin UI.

## Evidence

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx eslint src` | Passed |
| `npm test --silent` | 892 tests passed across 85 files, including tracker, intake and reader failures |
| `npm run i18n:check` | Passed, 601 EN and SW keys |
| `npm run schema:check` | Passed offline, 29 migrations and 35 tables. The existing ADM-02 pending notice remains. |
| `node scripts/lib/local-db-stack.mjs reset` followed by `npm run test:db:local` | 339 passed, 4 skipped. All five new database tests passed. |
| Tracker size | 1,751 bytes gzipped for tracker and React event listeners combined, transpiled to ES2022 without comments or minification. Excludes shared framework code and call sites. |
| `npm run build` | Passed using only local Supabase configuration. All 223 static pages generated with no warnings or catalogue errors in the final build. |
| Chromium storefront | Passed against the local production build at 430 × 875 with reduced motion. Six requests returned 204 and all 13 sent events were stored for one session. |

[Database tests](../../../tests/db/23-web-analytics.test.ts) used synthetic orders and events. They verified denial of raw reads for anonymous callers and staff, denial of aggregate access for non-staff, all seven reports for staff, and both privileged roles' AOV. They also check deduplication, order existence, the four filters, midnight boundaries, out-of-order funnel steps, quotas and cleanup.

- Four sessions, two converting, gave 50% conversion. The preceding period had one session and no conversions.
- The funnel counted 3 views → 2 additions → 1 checkout → 1 placement by session. One of two searches returned zero results.
- Search-attributed orders gave 3 eligible completions and TZS 1,800 AOV after discount, excluding delivery and a cancelled order. The product and category breakdowns each reported 6 purchased units.
- Two purchasers included one returning and one new purchaser. One bought twice in range, giving a 50% repeat rate.
- Deleting one synthetic 14-month-old event preserved the current four sessions.

## Browser verification

A Playwright run followed a mobile campaign visit through two searches (one with no results), a product, two additions, a removal and checkout. It placed a synthetic order for the local Upanga zone and waited for the confirmation view. Network requests outside the loopback storefront and local API were blocked. No WhatsApp message was sent. Payload and header checks found no cookies, referrer, campaign value or test customer details on event requests. Source and device stayed fixed. The database check scoped to the browser session found all eight types.

| Event | Rows |
| --- | ---: |
| session_start | 1 |
| page_view | 4 |
| search | 2 |
| product_view | 1 |
| cart_add | 2 |
| cart_remove | 1 |
| checkout_start | 1 |
| order_placed | 1 |

Three additional Kiswahili shop visits independently simulated Do Not Track, Global Privacy Control and Save-Data. Each produced zero analytics requests and no analytics sessionStorage entry. These were browser assertions on the public storefront. Staff permission assertions used authenticated local API clients.

The first browser pass exposed an origin check that silently dropped valid requests when Next.js normalised a loopback address to localhost. The corrected route checks the browser-facing host, scheme and port. The regression test accepts the intended authority and rejects a mismatched host, port or scheme.

Docker is shared across worktrees. A concurrent reset interrupted an early build's catalogue reads and a browser attempt. The local-only guards remained enabled. The fresh-fixture helper also correctly stopped with `ERROR:  Fresh local reset required` when two local staff fixtures already existed. The final run preserved those accounts and loaded the repository catalogue and Upanga placeholder into empty business tables. Repeat this test with exclusive use of the disposable stack. Use the [local instructions](../LOCAL-DB/REPORT.md), reset, run `node scripts/demo-data/local.mjs prepare` to copy the local catalogue and placeholder zones, then run `node scripts/demo-data/local.mjs build`. Use a background production server with the same local environment. Check the session's rows in the local database after confirmation. A 204 response alone is insufficient.

## Lead handoff

1. Review the single migration above and confirm the target, backups and migration history through the approved release process. Earlier schema dependencies include the order, catalogue, staff and dashboard functions. Check for conflicting versions and unrelated pending changes first.
2. Apply version **20261220120000** once as postgres through the project's migration runner, in timestamp order, before enabling the tracker. The file contains its own transaction. If using the approved SQL endpoint instead, submit the complete UTF-8 file in one request and reconcile that version with migration history before the next push. Never run a database reset on hosted data.
3. Verify that the API schema has refreshed and that the seven functions resolve. Using an active staff session, read the overview over today's Tanzania range. Before any accepted batches, expect null tracking coverage. After an eligible storefront visit, check the coverage timestamp and session count. An unauthenticated caller must have no read access. Order staff must receive no AOV in either period.
4. Arrange a daily job as postgres or service role to run `select public.jojo_cleanup_web_events();` and monitor the removed-row count. **The migration does not install a scheduler.** Retention relies on this job. If rollout must pause, disable the tracker first and preserve the restricted tables for review.

No hosted database, Vault entry or deployment was accessed for this work.

## Owner question

No privacy page exists in this storefront. Where should the English and Kiswahili notice about optional tab-level analytics, linked orders, search labels, browser opt-outs and 13-month retention appear, and should measurement require explicit opt-in before launch? No footer copy or persistent visitor ID was added.
