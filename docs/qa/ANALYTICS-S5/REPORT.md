# Overview alerts · S5

The Overview now shows today's alerts below the action strip. The highest-priority visible alert also appears in the morning briefing. All verification used an isolated, disposable local Supabase project with synthetic data.

## Rules, coverage and links

[The migration](../../../supabase/migrations/20261222090000_overview_alerts.sql) calculates the eight F3 rules at read time. Urgent items come first, then the oldest evidence. The Overview date filter does not change these windows. Dates use Africa/Dar_es_Salaam.

| Alert | When it appears | Action |
| --- | --- | --- |
| Out of stock | Available at or below zero and at least 10 views in 168 hours or 3 today | Receive stock on the product |
| Running out | Fewer than 5 days left at the in-stock pace, at least 5 units sold and 7 days in stock over 28 days | Review the product |
| Waiting | New or awaiting confirmation for over 60 open minutes, Mon–Sat 08:00–18:00 | Filtered orders |
| Conversion | Last 7 completed days rated Worse against typical with at least 300 sessions | Website Journey funnel |
| Failed deliveries | At least 2 failed attempts in the same zone in 168 hours | Orders filtered by zone |
| Order issue | Still open after 24 hours, grouped by order | Order issues |
| Unmet demand | Same labelled search with zero results at least 5 times in 168 hours | Website Journey searches without results |
| Tracking | Over 30% of at least 5 storefront orders without a matching order event last Monday–Sunday, or a possible gap in the last 7 full days | Website Journey coverage for the relevant week or day |

**Interim destinations.** F4's reorder list and F10's zone view are pending, so the product and filtered orders are the closest available actions. The forecast uses D8's 3-day lead plus 2 days. Search results open the calendar dates touched by the rolling window. Website Journey may therefore include an additional part-day.

**Coverage.** Conversion uses up to four earlier eligible, non-overlapping 7-day windows from the previous twelve. It needs two usable periods and the S1 median, holiday, sample, expected-event, relative-change and pooled z-score checks. No wider trend replaces an inconclusive result. Tracking uses complete S2 day evidence, including covered zero-visit days with orders or at least 20 typical visits. Exclusions and known gaps do not supply false zeroes. If both tracking checks fire, the card prioritizes the missing order count. The SQL holiday helper follows S1's fixed dates and Easter offsets. Keep it in sync when lunar holidays are confirmed.

## Permissions and daily dismissal

The authenticated, staff-checked security-definer RPC has a fixed empty search path. Its private helpers have no client grants. It adds no table or RLS bypass for callers. It excludes demo orders and accounts for demo inventory movements. The response contains no financial fields, complaint text or customer contact fields. Order staff see a manager handoff in place of stock-edit actions.

One server request supplies both the card and the briefing. A failed read offers retry and suppresses an all-clear. Five alerts are visible before expansion. The briefing keeps its own five-sentence limit, merging overlapping topics and keeping owner collection amounts with deliveries when necessary.

Dismiss one alert with its × control or dismiss all currently returned alerts. “Show dismissed” restores them. The device stores the staff-specific key, Tanzania date and alert identities, with a refresh at shop midnight. Counts may change without reviving a dismissed subject. A new subject can still surface. Other devices have independent preferences. If storage is blocked, dismissal lasts only in memory.

## Database checks and rollback

The local environment came from `scripts/dev/Use-LocalSupabase.ps1` with an isolated copy pointed at the disposable stack `jojo-s5-c4b3`. API and PostgreSQL were restricted to loopback ports 58321 and 58322. The shared stack was left intact.

- Applied the S5 migration and ran [the transaction-only test](../../../tests/db/overview-alerts.sql) with PostgreSQL stop-on-error. The 28 rule assertions cover positive and silent cases, including both tracking paths. Additional assertions cover anonymous and service-role grants, non-staff rejection, order staff projection, calendar boundaries, demo exclusion and an initially quiet result.
- Rehearsed [rollback.sql](rollback.sql) locally. All four S5 functions were gone and both public S2 readers remained. Roll back the application alongside the SQL to avoid a missing-reader warning. The script drops only the four new functions and reloads the API schema.
- Reset the isolated database from scratch using `supabase db reset --local --yes --workdir tmp/s5`. Verified the 37 migration files and application order through `20261222090000`. Reran the SQL test after reset. All assertions passed again. No shared-data mutation suite ran.
- Regenerated `src/lib/supabase/database.types.ts` from that local public schema. Only the new function signature changed. The offline contract reads the pending migration and preserves the historical hosted snapshot.

| Check | Result |
| --- | --- |
| TypeScript | Passed |
| ESLint | Passed, 0 errors and 12 unrelated warnings |
| Translation keys | Passed, 2,079 synchronized keys |
| Unit tests | Passed, 1,358 tests in 138 files |
| Schema check | Passed, 37 tables, 3 views, 17 enum types and 82 functions |
| Production build | Passed with the local database configuration |

## Browser checks and screenshots

Playwright signed in through local Supabase Auth for both an owner and an order staff member. Isolated fixture orders and events triggered all eight alerts. These images show synthetic data in the local production build. Browser assertions ran separately from screenshot capture in the same sessions.

| Account | Language | Phone | Desktop | Wide |
| --- | --- | --- | --- | --- |
| Owner | EN | [390](owner-en-390.jpg) | [1440](owner-en-1440.jpg) | [2560](owner-en-2560.jpg) |
| Owner | SW | [390](owner-sw-390.jpg) | [1440](owner-sw-1440.jpg) | [2560](owner-sw-2560.jpg) |
| Order staff | EN | [390](order_staff-en-390.jpg) | [1440](order_staff-en-1440.jpg) | [2560](order_staff-en-2560.jpg) |
| Order staff | SW | [390](order_staff-sw-390.jpg) | [1440](order_staff-sw-1440.jpg) | [2560](order_staff-sw-2560.jpg) |

[Expanded owner view showing every rule](expanded-en-1440.jpg)

- Checked widths of 390, 430, 768, 1024, 1440, 1920, 2560 and 3440 CSS pixels with reduced motion. The card fit at each size. No clipped controls or targets below 44 pixels high were detected. Phone screenshot heights were extended to show the default card clear of the bottom navigation.
- Checked the top alert and five-line briefing limit, Enter to dismiss, persistence after reload, replacement by the next alert, restore, dismiss all, expansion and expiry using a prior date. Switched accounts in the same browser to verify isolation. Order staff saw no stock-edit links or money in the card or briefing.
- Loaded all eight owner destinations in English and the six accessible order staff destinations in Kiswahili. Verified HTTP 200, matching paths and the target elements for anchored links. No stock or order changes were submitted.
- Reloading with a saved dismissal initially caused a hydration mismatch. The two sections now read the device state after matching the server render. The full rerun had no uncaught Overview page errors.
- Rehearsed rollback again with a signed-in owner at 390 pixels. The card offered retry without showing zero, and independent briefing topics remained visible. Reapplied the migration and followed retry to recover all eight alerts.

## Kiswahili for native review

All new templates and labels are listed below. Braces mark values inserted at runtime. The briefing reuses these alert sentences.

| Key | Kiswahili |
| --- | --- |
| `title` | Tahadhari |
| `urgent` | Haraka |
| `warning` | Angalia |
| `dismiss` | Ficha kwa leo |
| `dismissAll` | Ficha zote kwa leo |
| `restore` | Onyesha zilizofichwa |
| `quiet` | Hakuna tahadhari kwa sasa. |
| `hidden` | Tahadhari zote za sasa zimefichwa kwa leo. |
| `more` | Onyesha zote ({count}) |
| `less` | Onyesha chache |
| `out` | {name} imeisha lakini imetazamwa mara {count} katika siku 7 zilizopita. |
| `low` | Kwa kasi ya sasa, {name} inaweza kuisha kabla ya siku moja kupita. |
| `day` | Kwa kasi ya sasa, akiba ya {name} itatosha kwa takribani siku 1. |
| `days` | Kwa kasi ya sasa, akiba ya {name} itatosha kwa takribani siku {days}. |
| `waitingOne` | Agizo 1 limesubiri kuthibitishwa kwa zaidi ya saa moja wakati duka likiwa wazi. |
| `waiting` | Maagizo {count} yamesubiri kuthibitishwa kwa zaidi ya saa moja wakati duka likiwa wazi. |
| `conversion` | Katika siku 7 kamili zilizopita, {rate} ya ziara zilileta agizo, chini sana ya kiwango cha kawaida cha {typical}. |
| `zone` | Majaribio {count} ya kufikisha maagizo katika eneo la {zone} hayakufanikiwa katika siku 7 zilizopita. |
| `issue` | Tatizo la agizo {order} halijatatuliwa kwa zaidi ya saa 24. |
| `search` | Utafutaji wa “{term}” haukuleta matokeo mara {count} katika siku 7 zilizopita. |
| `missing` | Mfumo wa ufuatiliaji haukurekodi maagizo {missing} kati ya {total} ya mtandaoni wiki iliyopita. |
| `gap` | Huenda taarifa za ufuatiliaji wa tovuti za tarehe {date} hazijakamilika. |
| `receive` | Pokea akiba |
| `product` | Angalia bidhaa |
| `notify` | Mjulishe meneja |
| `orders` | Angalia maagizo |
| `funnel` | Angalia hatua |
| `issues` | Angalia matatizo |
| `searches` | Angalia utafutaji |
| `coverage` | Kagua ufuatiliaji |

## Handoff

The starting merge brought the branch to `98fe7080`. The S5 changes are in `235210ce` (migration, SQL tests and rollback), `a08406e7` (local types), `918c9e36` (Overview, briefing, translations, links, reader and tests), `f7873bff` (layout and matching) and `c472aa55` (reload fix). This folder contains the QA evidence.

The Next.js server and disposable database stack were stopped. The shared local stack was left running as found. No live database access, push or deployment took place. Native Kiswahili review remains open. Apply the migration before enabling the new reader in any later rollout.
