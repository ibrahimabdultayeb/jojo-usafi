# S0c Tagged-link capture

**Built and checked locally. Every gate passed.** I merged `setup/granular-workspace-2026-12-09` first. Slice S0c is commits `f0198294` to `5e8f482f`. The first is Granular's automatic checkpoint of the early tracker and route edits. The migration was tested only on a disposable local database. Production was not touched, and nothing was pushed or deployed. **The live database needs the migration applied by the Lead** (below).

## What the shop gets

A link shared on WhatsApp Status, for example `https://<shop>/sw/shop?src=wa-status`, now shows up as its own traffic. The visit is stored with source **campaign** and campaign **wa-status**, instead of looking like "direct".

- **Fixed list only.** The label is one of `wa-status`, `wa-broadcast`, `wa-chat`, `wa-order`, `instagram-bio`, `instagram-post`, `tiktok`, `facebook`, `flyer-qr`, `bag-qr` or `other`, as in plan F6. Anything else, such as a name or phone number typed into the link, is stored as **other**. The text itself is never stored or sent.
- **First touch only.** The label is set when the visit starts and stays for the whole tab, like the existing source. Later pages keep it, even if they carry a different tag.
- **Reports can filter by link.** All seven website reports accept a `campaign` filter. The "where visitors come from" report also lists tagged visits by label, with how many placed an order.

There is nothing new on screen yet. The Website Journey rows and the Share-link helper are slice S14, and it can now be built without another migration.

## What changed

| Part | Change |
| --- | --- |
| [campaign.ts](../../../src/lib/analytics/campaign.ts) | The one fixed list, and the rule that turns any link value into a label or `other`. Letter case, spaces and underscores are forgiven (`WA_Status` → `wa-status`). |
| [tracker.ts](../../../src/lib/analytics/tracker.ts) | On landing, reads `src`, then `utm_source`, against the list. A tagged visit gets source `campaign` and keeps its label in the tab's sessionStorage. Tabs from before S0c, or with a tampered value, are handled safely. |
| [/api/events](../../../src/app/api/events/route.ts) | Accepts an optional `campaign` of up to 64 characters, cleans it with the same rule, and forwards `p_campaign` only for tagged visits. Longer or non-text values drop the batch, as other malformed input does. |
| [Migration `20261221180000_web_campaigns.sql`](../../../supabase/migrations/20261221180000_web_campaigns.sql) | Adds `web_events.campaign`, checked against the list, plus a rule that a labelled event must have source `campaign`. `jojo_ingest_web_events` gains `p_campaign` (default null): it stores an unknown label as `other` and forces source `campaign` when tagged. The seven reports and their three shared helpers gain an optional `p_campaign`. They keep the S0b test-window exclusions unchanged. |
| [analytics.ts](../../../src/lib/admin/analytics.ts) | A `campaign` filter on every reader, and the per-campaign rows in the sources report, checked against the list. |
| [database.types.ts](../../../src/lib/supabase/database.types.ts) | Regenerated from the local database. Only the new column and the `p_campaign` arguments changed, which also shows the file matched all earlier migrations. |
| [DEFINITIONS.md](../../analytics/DEFINITIONS.md) | New "Tagged links" section; the sources rule, filters and per-campaign rows are updated. |
| Tests | [campaign.test.ts](../../../src/lib/analytics/campaign.test.ts) also reads the migration and fails if its two copies of the list ever differ from the app's. Tracker, route and reader tests extended. New database test [26-web-campaigns.test.ts](../../../tests/db/26-web-campaigns.test.ts). |

## Checks

| Gate | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | 0 errors. The 12 warnings are all in older files, none in this work. |
| `npm run i18n:check` | Passed, 1,871 keys, English and Kiswahili in sync (no new text) |
| `npm run schema:check` | Passed, including "the generated database types list exactly the tables the migrations create" |
| `npm test` | 1,287 passed in 132 files |
| Fresh local reset | All 36 migrations applied in filename order; the last is `20261221180000` |
| Local database tests | 370 passed, 0 failed, 4 skipped. The skips are the usual three real Google Sheet checks and one deferred checkout change. All 7 new S0c checks passed, and the earlier web analytics (23), test-window (24) and progress (25) tests still pass. |
| `npm run build` | Passed, 227 static pages, against the local database |

**What the database tests prove**

- A `wa-status` visit is stored as source `campaign` and campaign `wa-status`, even when the batch claimed "direct".
- `Asha +255 712 234 567`, `WA-STATUS`, `wa_status` and a 300-character value are each stored as `other`, and no row contains the text.
- Every label in the app's list is stored as itself.
- Untagged visits, a blank label and an old four-argument call behave exactly as before S0c.
- The table itself refuses free text, and a label without source `campaign`.
- With a `wa-status` filter, all seven reports count only that link's visits, searches, funnel steps, products and buyers. The sources report lists `wa-status` with 2 visits, 1 with an order, and `tiktok` with 1. A call without `p_campaign` still sees every visit, and an unknown label matches nothing instead of failing.

**How the database was kept safe.** The shared local database at port 54321 holds other workers' data, and the test suite needs a fully reset database. So I used a disposable Supabase project, `jojo-s0c`, with its own ports (56321 and 56322), containers and Docker network. A small script copied the migrations and database tests byte for byte, and rewrote only the test runner's container, network and path names. It refused to continue if any rewrite missed. The types were generated from that project with `--local`. I removed the project, its data volumes and its network afterwards. The shared stack was only read, by the production build.

## Applying the migration

**For the Lead, with Owner approval.** Apply [20261221180000_web_campaigns.sql](../../../supabase/migrations/20261221180000_web_campaigns.sql) through the normal migration process. It runs in one transaction. It adds a nullable column, which is instant, then checks the existing events against the new rule and replaces the functions. That briefly holds the events table, so incoming events wait a moment. No existing row is changed: older events keep an empty label.

**Either release order is safe:**

- **New app, old database:** untagged visits and unfiltered reports work as before. A tagged visit is still counted as source `campaign`: the events route sees "no such function" and retries without the label. Only a campaign filter shows "unavailable" until the migration is in.
- **Old app, new database:** the old four-argument ingestion call and the old six-filter report calls still work, because the new argument defaults to nothing. The local tests prove both kinds of call.

Applying the migration first is still the tidiest order, so no labels are lost.

## Rollback

The ready-made [rollback.sql](rollback.sql) puts back the exact previous versions of the ingestion function, the seven reports and their three helpers, with their permissions. It also removes the column and its two checks. I generated it from the earlier migrations' own text, so nothing was retyped.

1. **Decide about the labels.** Rolling back deletes the stored campaign labels. The visits remain, still with source `campaign`. To keep the labels, save them first, out of reach of the app:

   ```sql
   create table jojo_private.web_campaign_archive as
     select id, session_id, campaign from public.web_events where campaign is not null;
   alter table jojo_private.web_campaign_archive enable row level security;
   revoke all on jojo_private.web_campaign_archive from public, anon, authenticated, service_role;
   ```
2. **Apply the rollback as a new migration.** Copy `rollback.sql` into `supabase/migrations` with a timestamp later than every other migration, and have the database owner apply it. It runs in one transaction and reloads the API's schema.
3. **Restore the app to match.** Revert the S0c commits (`f0198294` to `4cbd3810`, except the documents). Then regenerate the types from the restored local database. The S0c app keeps working on the old database in the meantime, as described above.

**Rehearsed locally.**

- I applied `rollback.sql` to the disposable database while it held test events with labels. The resulting analytics schema matched a database reset to the 35 earlier migrations, line for line. The comparison covered 14 functions with their definitions and permissions, the events table's columns and checks, and its permissions.
- I then re-applied S0c to that pre-S0c database, with existing events including two older unlabelled campaign visits. All 6 events were kept, and the schema matched the fresh 36-migration build exactly.

## Decisions and limits

- **`utm_source`.** The plan says the tracker "maps `utm_source`" but gives no mapping table. A `utm_source` is matched against the same list (`utm_source=facebook` → `facebook`), and any other value becomes `other`. `src` always wins. Before S0c any `utm_source` already counted as campaign, so that part is unchanged.
- **Per-campaign rows added now.** The task asked for a campaign filter. Plan F6 also asks for grouping, and S14 is listed as needing no migration. So the sources report now also returns `campaigns`, with visits and visits that placed an order per label. It is additive and optional, and older databases simply omit it.
- **No hidden filter on screen.** I did not let the Website Journey page read `?campaign=` from its address. Without a visible control it would silently filter the page. S14 adds the control and the address together.
- **Free text is blocked three times.** In the tracker, in the events route, and by the database function and table check. The database accepts exact labels only, so the forgiving matching of case and underscores happens in the app.
- **Parallel migration.** Mine is `20261221180000`, later than every existing one (the latest was `20261221153951`). If the other worker's new migration also redefines `jojo_ingest_web_events`, the seven reports, or `web_cohort`, `web_sales` or `web_period`, whichever runs later replaces the other's version. In that case theirs must be rebased on this one: the signatures now end with `p_campaign`. A migration that does not touch these is unaffected.
- **Not browser-tested.** S0c adds no screen. The tracker's behaviour is covered by unit tests, and storage by the database tests. A visit that lands through a tagged link in a real browser can be added to the [S0a browser check](../ANALYTICS-S0a/check.mjs) when S14 adds the screen.
