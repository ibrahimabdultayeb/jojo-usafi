# S9 · Goals on Progress and Overview

## Polish

The goal editor now has **20 px of padding on all four sides**. A simulated 34 px phone safe area increased only the bottom to 54 px. Save messages replace the guidance above the button. The backdrop stays dim while saving. On Overview and Progress, the tracking-gap explanation now reads “Not judged until someone checks it.” or “Haitolewi uamuzi hadi ikaguliwe.” Other explanations now omit the repeated labels for tracking, trading, partial weeks, expired records and early verdicts. Figures and rules are unchanged.

| Language | Width | Idle | Saving | Error and retry | Last week |
| --- | ---: | --- | --- | --- | --- |
| EN | 390 | [Form](polish-en-390-idle.jpg) | [Saving](polish-en-390-saving.jpg) | [Retry](polish-en-390-error.jpg) | [Overview](polish-en-390-overview.jpg) |
| EN | 1440 | [Form](polish-en-1440-idle.jpg) | [Saving](polish-en-1440-saving.jpg) | [Retry](polish-en-1440-error.jpg) | — |
| SW | 390 | [Form](polish-sw-390-idle.jpg) | [Saving](polish-sw-390-saving.jpg) | [Retry](polish-sw-390-error.jpg) | [Overview](polish-sw-390-overview.jpg) |
| SW | 1440 | [Form](polish-sw-1440-idle.jpg) | [Saving](polish-sw-1440-saving.jpg) | [Retry](polish-sw-1440-error.jpg) | — |

**[Frame measurements](polish-frames.json)** showed 0 px of movement or resizing of the dialog, title, input and button across 3,165 frames. Chromium exercised validation, saving, failure, retry and success at 390, 430, 768, 1024, 1440, 1920 and 3440 px in both languages with the admin and fallback fonts. Reduced motion also passed at 390 and 1440. Failure retained the target and focus. Repeated Enter did not submit twice. Escape restored focus after success.

Verified `2b17ffd8` locally, including the spacing and copy changes in `72dca000`. `npm test` ran 1,529 tests, `npm run i18n:check` checked 2,354 keys, and `npm run typecheck` and `npm run build` passed. `npm run lint` reported 12 existing warnings and no errors. The build and browser checks used local HTTP fixtures for Supabase, including a simulated Owner session. No live database, push or deployment.

## What the team can do

**Progress now shows goals above the scorecard.** The Owner can set a weekly or monthly target. The Overview week card shows the main goal, with monthly completed orders first when available. The goal panel always names the period it is measuring, even while looking at a previous scorecard week.

The recommended first goals are **completed orders per month** and **time to confirm** from **1 February 2027**. They come first in the form. The form defaults to that date until then, and also offers the current and next periods. No targets are installed automatically. The other choices are product sales, new buyers, conversion and first-time delivery.

The editor uses the shared Sheet, RubberSegment through the admin Segment component, and the shared loading indicator. A failed save keeps the input and focus, and offers a retry. Both pages use the same calculation and Rail meter. The Progress integration adds one optional slot above the existing content to keep the Service work separate.

## How pace and suggestions work

- **Suggestions** use the Progress library’s typical week from two to four complete weeks, or the middle of the previous three complete months. The form offers a rounded 10% increase. For confirmation time, I treated improvement as 10% fewer minutes. Percentages stop at 100%. If history is too short or there is no positive baseline, the Owner can still enter a target.
- **Orders, new buyers and sales** accumulate from the start of the calendar period in Tanzania. Expected progress includes the elapsed fraction of today. After four fully measured weeks, each weekday gets its usual weight from the middle of the four observations. The calculation sums those weights over the actual dates of this week or month. It uses elapsed time when there is no usable pattern.
- **Pace** compares the actual total with the expected amount rounded to a whole unit. A match is on pace. Reaching the full target takes priority. The daily amount divides the remaining shortfall by the full days after today and rounds up. On the final day it shows the balance due today.
- **Rates and time** compare directly to the target. Lower confirmation time is better. A time bar fills when the median is within the limit, otherwise it shows the limit divided by the actual median. The report shows “Too early to tell” below 10 confirmations or 30 observations for a rate. Monthly confirmation times use the median of individual orders. Monthly conversion counts distinct sessions.
- **Missing days** never count as zero. If a required day is missing, untracked or only measured from partway through, the panel withholds the full-period pace. A measured zero still counts. Demo orders are excluded. The monthly confirmation calculation follows S2’s opening hours of Monday to Saturday, 08:00 to 18:00 in Tanzania. Keep that rule in sync when Service introduces configurable hours.

## Access and history

| Role | See non-financial goals | See sales goals and amounts | Set or replace a goal |
| --- | --- | --- | --- |
| Owner | Yes | Yes | Yes |
| Manager | Yes | Yes | No |
| Order staff | Yes | No | No |

Each target repeats until replaced for that measure and frequency. A new start ends the previous version when it takes effect. An edit for the same period supersedes its earlier version immediately. The original row stays intact. The Owner alone can read raw revisions and insert through row-level security. The database assigns the actor and time. Updates and deletes are blocked, and retrying the same save creates no extra revision.

Every change writes `goal.set` to the Activity Log with the actor, earlier and new values, and effective dates. The staff reader filters money in the database. The server validates the response with Zod and filters money again for order staff. Counts, shillings and minutes are whole numbers. Percentage targets use hundredths of a percentage point.

## Checks on the local copy

Merged `setup/granular-workspace-2026-12-09` at `14c7b510` without conflict. The [new migration](../../../supabase/migrations/20261222130000_progress_goals.sql) and local types are in `4879a2b2`. The [model](../../../src/lib/admin/goals-model.ts), reader, action and tests are in `4505814a`. The [form](../../../src/components/admin/progress/goals/GoalForm.tsx), shared panel, Activity Log labels and translations are in `799597af`. The precision fix and additional tests are in `fe0cdd49`. Reduced-motion timing is in `a0c27264`.

All database work ran locally using `scripts/dev/Use-LocalSupabase.ps1` and a disposable Supabase project named `jojo-s9a8` on loopback ports 62321 and 62322. A temporary copy of the local runner used separate names, ports and paths. The migrations and all 33 database test files matched their originals byte for byte. The original local stack and other workers’ projects were left alone. No live database access, push or deployment.

| Check | Result |
| --- | --- |
| Fresh reset and types | `supabase db reset --local` applied all 40 migrations in order. Regenerating with `supabase gen types typescript --local --schema public` after reset matched the committed types. |
| Local database suite | `npm run test:db:local` passed 382 tests including [all four S9 tests](../../../tests/db/29-progress-goals.test.ts). Three real Sheets checks and one deferred legacy checkout removal check remained skipped. |
| Unit tests | `npm test` passed all 1,515 tests in 146 files. The [pace tests](../../../src/lib/admin/goals.test.ts) cover partial months, leap days, time zones, missing days, weekday weighting, the last day, percentage limits and confirmation time. [Reader tests](../../../src/lib/admin/goals-reader.test.ts) check access, invalid data and scheduled targets. |
| TypeScript, translations and schema | `npm run typecheck`, `npm run i18n:check` and `npm run schema:check` passed. All 2,325 translation keys matched. The local database security check flagged only the existing public citext extension. |
| Lint and build | `npm run lint` reported zero errors and 12 existing warnings in QuickAdvance, PdpAddBar and PhotoZoom. `next build` passed with 259 static pages and dynamic admin routes. |

The database refused a Manager, order staff, a signed-in nonstaff user and an anonymous writer. A scheduled target left the current goal active. Replacing a target kept both revisions and both audit entries. Order staff received no sales goals through the report, raw table or Activity Log. The Manager could read sales goals and had no editor.

**Browser checks** used actual local sign-ins on the production build with synthetic records. After the full database suite, a separate reset and fixture run omitted only the S9 test file so we could start with no goals. The local trading start was then moved back to exercise suggestions with enough history. The Owner saved 45 completed orders, edited it to 60 and added confirmation time and sales targets. I also checked the Activity Log, a scheduled new-buyer goal, and read failure followed by Retry. The same completed-order total appeared on Progress and Overview in both languages.

Temporarily denying inserts demonstrated the error state. The value 45 and keyboard focus remained in place. Restoring access and pressing Retry saved the goal. The busy button kept its dimensions and the spinner was centred. The form kept the save button in place when changing the measure and showing validation. Escape restored focus to the opener. The standard phone sheet moved over 300 ms. With reduced motion the rows and dialog faded over 120 ms without sliding.

## Screenshots and layout

The [measurement file](layout.json) covers 114 checks at 390, 430, 768, 1024, 1440, 1920, 2560 and 3440 CSS pixels. There was no horizontal page overflow, clipping or overlap in the measured goal controls or rows. The sampled icon centres and number baselines had a maximum difference of zero pixels. Figures use tabular numerals. The only form screenshots are for the Owner because order staff cannot open the form.

The screenshots use a local shop date of 21 December 2026. The Overview calls its weekly card “Last week” on Mondays. The empty-state and form captures preceded the sub-minute display fix. The filled views include it. Test orders confirmed almost instantly give **&lt;1 min**. These figures describe synthetic test orders only.

| Role | Language | Width | Without goals | Owner editor | With goals | Week card |
| --- | --- | --- | --- | --- | --- | --- |
| Owner | EN | 390 | [No goals](owner-en-390-empty.jpg) | [Form](owner-en-390-form.jpg) | [Goals](owner-en-390-set.jpg) | [Overview](owner-en-390-overview.jpg) |
| Owner | EN | 1440 | [No goals](owner-en-1440-empty.jpg) | [Form](owner-en-1440-form.jpg) | [Goals](owner-en-1440-set.jpg) | [Overview](owner-en-1440-overview.jpg) |
| Owner | EN | 2560 | [No goals](owner-en-2560-empty.jpg) | [Form](owner-en-2560-form.jpg) | [Goals](owner-en-2560-set.jpg) | [Overview](owner-en-2560-overview.jpg) |
| Owner | SW | 390 | [No goals](owner-sw-390-empty.jpg) | [Form](owner-sw-390-form.jpg) | [Goals](owner-sw-390-set.jpg) | [Overview](owner-sw-390-overview.jpg) |
| Owner | SW | 1440 | [No goals](owner-sw-1440-empty.jpg) | [Form](owner-sw-1440-form.jpg) | [Goals](owner-sw-1440-set.jpg) | [Overview](owner-sw-1440-overview.jpg) |
| Owner | SW | 2560 | [No goals](owner-sw-2560-empty.jpg) | [Form](owner-sw-2560-form.jpg) | [Goals](owner-sw-2560-set.jpg) | [Overview](owner-sw-2560-overview.jpg) |
| Order staff | EN | 390 | [No goals](staff-en-390-empty.jpg) | Hidden | [Goals](staff-en-390-set.jpg) | [Overview](staff-en-390-overview.jpg) |
| Order staff | EN | 1440 | [No goals](staff-en-1440-empty.jpg) | Hidden | [Goals](staff-en-1440-set.jpg) | [Overview](staff-en-1440-overview.jpg) |
| Order staff | EN | 2560 | [No goals](staff-en-2560-empty.jpg) | Hidden | [Goals](staff-en-2560-set.jpg) | [Overview](staff-en-2560-overview.jpg) |
| Order staff | SW | 390 | [No goals](staff-sw-390-empty.jpg) | Hidden | [Goals](staff-sw-390-set.jpg) | [Overview](staff-sw-390-overview.jpg) |
| Order staff | SW | 1440 | [No goals](staff-sw-1440-empty.jpg) | Hidden | [Goals](staff-sw-1440-set.jpg) | [Overview](staff-sw-1440-overview.jpg) |
| Order staff | SW | 2560 | [No goals](staff-sw-2560-empty.jpg) | Hidden | [Goals](staff-sw-2560-set.jpg) | [Overview](staff-sw-2560-overview.jpg) |

Extra views include the suggested target in [English](suggestion-en-390.jpg) and [Kiswahili](suggestion-sw-390.jpg), [confirmation minutes](minutes-en-390.jpg), [failed save with retry](retry-en-390.jpg), [collapsed sidebar](owner-en-1440-collapsed.jpg) and [scheduled target](owner-sw-1440-scheduled.jpg).

## Rollback rehearsal

The [local rehearsal](rollback.sql) removed the reader, goals table and audit trigger function inside a transaction. It confirmed that S2’s weekly reader was still available and all five audit entries survived. Cancelling the transaction restored the five goal revisions, authenticated access and the denial of anonymous access.

To withdraw S9 while keeping real history, restore the earlier app first, then use a new migration to revoke access to the S9 reader and table. Retain the table and Activity Log for history. Regenerate types if the schema changes. The rehearsal deliberately tests removal only on the disposable copy.

## Kiswahili for native review

**Native review pending.** Please check the wording for pace, the daily amount still needed and the shorter time target. Keep placeholders in braces unchanged. The first 45 keys belong to `adminGoals`. The final four entries appear in the Activity Log.

| Key | English | Kiswahili |
| --- | --- | --- |
| `title` | Goals | Malengo |
| `set` | Set a goal | Weka lengo |
| `asOf` | As of {date} | Hadi {date} |
| `empty` | No goals yet | Bado hakuna malengo |
| `emptyOwner` | Start with completed orders per month and time to confirm. | Anza na maagizo yaliyokamilika kwa mwezi na muda wa kuthibitisha. |
| `emptyStaff` | Goals will appear here once the Owner sets them. | Malengo yataonekana hapa baada ya Mmiliki kuyaweka. |
| `failedRead` | Couldn’t load goals. | Imeshindikana kupakia malengo. |
| `ahead` | Ahead | Uko mbele ya lengo |
| `onPace` | On pace | Uko kwenye mwendo |
| `behind` | Behind | Uko nyuma ya lengo |
| `reached` | Goal reached | Lengo limefikiwa |
| `early` | Too early to tell | Bado ni mapema kujua |
| `unknown` | Not enough tracked data | Hakuna data ya kutosha iliyorekodiwa |
| `scheduled` | Starts {date} | Linaanza {date} |
| `expected` | Expected so far {value} | Iliyotarajiwa hadi sasa {value} |
| `daily` | {n} more per day for {d} days | Siku {d} zimebaki, zinahitajika {n} zaidi kila siku |
| `tomorrow` | {n} more by tomorrow | Zinahitajika {n} zaidi kufikia kesho |
| `today` | {n} more today | Zinahitajika {n} zaidi leo |
| `lower` | Shorter is better | Muda mfupi ni bora |
| `higher` | Higher is better | Kiwango kikubwa ni bora |
| `goal` | Goal | Lengo |
| `month` | Monthly | Kila mwezi |
| `week` | Weekly | Kila wiki |
| `period` | How often | Mara ngapi |
| `metric` | Measure | Kipimo |
| `starts` | First period | Kipindi cha kwanza |
| `target` | Target | Lengo |
| `minutes` | Minutes or less | Dakika au chini |
| `repeat` | Repeats until changed. Earlier goals stay in the Activity Log. | Linarudiwa hadi libadilishwe. Malengo ya awali hubaki kwenye Kumbukumbu ya Shughuli. |
| `suggestion` | Suggested goal | Lengo lililopendekezwa |
| `increase` | 10% above typical, rounded | Zaidi ya kawaida kwa 10%, baada ya kuzungusha namba |
| `faster` | 10% less time than usual, rounded | Muda mfupi kwa 10% kuliko kawaida, baada ya kuzungusha namba |
| `use` | Use {value} | Tumia {value} |
| `needWeeks` | A suggestion needs at least two full weeks with a measurable result. | Pendekezo linahitaji angalau wiki mbili kamili zenye matokeo yanayopimika. |
| `needMonths` | A suggestion needs three full months with a measurable result. | Pendekezo linahitaji miezi mitatu kamili yenye matokeo yanayopimika. |
| `save` | Save goal | Hifadhi lengo |
| `saved` | Goal saved | Lengo limehifadhiwa |
| `done` | Done | Imekamilika |
| `invalid` | Enter a positive whole number up to 2,147,483,647. | Weka namba nzima kuanzia 1 hadi 2,147,483,647. |
| `invalidRate` | Enter 0.01 to 100, with up to two decimal places. | Weka namba kati ya 0.01 na 100 yenye desimali zisizozidi mbili. |
| `failed` | Couldn’t save. Your target is still here. | Imeshindikana kuhifadhi. Lengo lako bado lipo hapa. |
| `forbidden` | Only the Owner can set goals. | Mmiliki pekee anaweza kuweka malengo. |
| `retry` | Try again | Jaribu tena |
| `weighted` | Based on typical weekdays | Kulingana na mwenendo wa kila siku ya wiki |
| `straight` | Based on elapsed time | Kulingana na muda uliopita |
| `admin.activity.actions.goalSet` | Goal set | Lengo limewekwa |
| `admin.activity.fields.target_percent` | Target (%) | Lengo (%) |
| `admin.activity.fields.starts_on` | Starts on | Linaanza tarehe |
| `admin.activity.fields.target` | Target | Lengo |
