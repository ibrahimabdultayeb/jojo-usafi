# ANALYTICS S12: Delivery by zone and reason: QA report

*Slice S12 of [docs/design/analytics/PLAN.md](../../design/analytics/PLAN.md) (F10, DQ6) · local only · no push, no deploy*

## Summary

The Progress page has a new **Service** section, "Deliveries by zone and reason", at the bottom. For
the selected week it shows how many orders were delivered first time, every failed attempt, and how
many delivery attempts there were. A **By zone / By reason** switch (the shared RubberSegment) shows:

- each zone: orders sent out, delivered first time, failed attempts (with retries and items not
  returned), median trip time, and a verdict;
- each kind of problem: failed attempts, its share, and items not returned.

It runs on a new local migration, `jojo_delivery_performance(p_from, p_to)`. The function is
staff-only, excludes demo orders, counts from the trading start exactly as the scorecard does, and
returns **no money for any role**.

The plan's three review checks are enforced **by the database itself** and tested there:

1. a retried order counts **each** failed attempt;
2. a reason the shop's list does not know counts as **Other**;
3. a zone with **fewer than 20 orders sent out** gets counts only, with no percentage and no verdict.

All gates pass, including the **full database suite** (384 passed). It ran on a disposable local
Supabase project, so the shared local database was never reset. The migration's **rollback was
rehearsed**: roll back, re-apply, same result. 46 screenshots plus 4 motion probes passed every
automatic check. The live database was never contacted.

## What the section shows

Example from the relabelled local data (Owner, week of 14 Dec 2026):

> **Deliveries by zone and reason** · Week of 14 Dec 2026. Every failed attempt counts, retries included.
>
> **83.3%** Delivered first time · 20 of 24 orders sent out · *Too early to tell*  **1** failed attempt  **24** delivery attempts
>
> [ **By zone** | By reason ]
>
> | Zone | Sent out | Delivered first time | Failed attempts | Trip time (median) | Verdict |
> |---|---|---|---|---|---|
> | Mikocheni (local) | 8 | **7** of 8 | 0 | — | Counts only |
> | Upanga (local) | 6 | **5** of 6 | 0 | — | Counts only |
> | Kariakoo (local) | 5 | **5** of 5 | 0 | — | Counts only |
> | Masaki (local) · *Nobody at the address: 1* | 5 | **3** of 5 | 1 | — | Counts only |
>
> ⓘ A zone gets a percentage and a verdict only once 20 or more orders were sent out in the week;
> until then it shows counts. Reasons the shop's list does not recognise are counted as Other.

Every local demo zone is small (at most 8 orders a week), so all of them honestly read **Counts
only**. The percentage-and-verdict path appears in the supplementary shots on test data, from a
zone with 20 orders sent:

> | LOCAL S12 big · *Nobody at the address: 1 · Customer postponed: 1* | 20 | **95%** 19 of 20 | 2 · *Sent again 2 times · Items not returned: 1* | 1 h | *Too early to tell* |
> |---|---|---|---|---|---|
> | | *Only 20 deliveries. Each week needs at least 30 to judge it.* | | | | |
> | LOCAL S12 small · *Other: 3 · Wrong or unclear address: 1* | 19 | **15** of 19 | 4 | 45 min | Counts only |

The headline "83.3%" and its verdict are **the scorecard's own "Delivered first time" row**, so the
two can never disagree. A database test also checks that the section's totals equal the
scorecard's numbers.

**Order staff** see the same section. There is no money in it for anyone: the Service section
contains no TZS or money word in **any of the 46 shots** (20 of them as order staff).

**Before trading** (the untouched local data) the section says so in one line ("Not trading yet.
Order numbers count from the first real trading day."), with no empty tables. A failed read shows
"Data unavailable · Try again", never an empty "nothing failed".

## The rules, and how each was checked

| Rule | Where it is enforced | Checked by |
|---|---|---|
| **A retried order counts each failed attempt** | Database: every `delivery_failed` event is one failed attempt. Every `out_for_delivery` dispatch is an attempt; those after an order's first are retries. | DB test: an order sent 3 times that failed twice counts **2 failed attempts, 3 attempts and 2 retries**, plus **1** attempt whose items were not returned, and is not "delivered first time" |
| **Unknown reasons go to Other (DQ6)** | Database (`jojo_private.delivery_reason`): the text after "Delivery failed: ", before any further ": ", matched to the English picklist in [model.ts](../../../src/lib/admin/model.ts) ignoring letter case. Anything else becomes `other`. | DB test: "Delivery declined" (old demo wording, no prefix), "Other: gate locked" and "Rider had a flat tyre" → **Other**; "wrong or unclear ADDRESS" → **Wrong or unclear address** |
| **Zones under 20 dispatches: counts only** | Database: a zone's `rate` is returned only with 20 or more orders sent that week, otherwise `null`. The schema rejects a rate under 20, and the model gives no verdict without a rate. | DB test through the **real** reader and model: 19 sent → `rate: null, verdict: null`; 20 sent → 95% and a judgement. Model tests: no verdict under 20 "however its history looks"; schema refuses `rate` with 19 sent |
| **Verdicts follow §3.2 (S1)** | A zone with a rate is judged by S1's `judgeWeek` against its own weeks. S1's rate rule still needs 30 in each period and 5 expected failures, so 20 can still be "Too early". Held as "Too early" until 11 Jan like the scorecard. A week still running is not judged. | Model tests: 30 of 40 vs typical 39 of 40 → **Worse**; a zone with small earlier weeks → "Too early", naming deliveries; held before the first verdict day; partial week keeps counts, no verdict |
| **Demo orders never count** | Database: `channel <> 'demo'` everywhere, as in S2. | DB test: a failed demo order in the same zone changes nothing and never appears |
| **Counts start at trading** | Database: the same trading start as `jojo_progress_weeks`. Before any trading start nothing counts. | DB test: moving the trading start to this week empties last week |
| **Agrees with the scorecard** | Same rule for "delivered first time" (first sent that week, completed and paid, never failed). | DB test: the week's totals **equal** `jojo_progress_weeks`' first-time sample |
| **Order staff get no money** | Database returns no money key for any role. | DB test: staff result has no `tzs`/money/price/cost/sales/total/amount/payment key, and is **identical** to the Manager's. Screenshots: 0 money in any Service section |
| **Staff only** | `jojo_admin_role()` required; execute granted to `authenticated` only (revoked from `anon` and `service_role`), like the other progress functions. | DB test: signed out, signed-in non-staff and the service role are all refused |
| **Small trip-time samples** | A median trip time appears only from 10 timed deliveries (S1's median rule). | Model test: 9 → "—", 10 → shown |
| **Reason shares** | A percentage only from 20 failed attempts; below that "6 of 11". | Model test |
| **0, 1 and many** | Whole forms: "1 of 1 order sent out" / "18 of 20 orders sent out"; "No failed attempts" / "1 failed attempt" / "3 failed attempts"; "Sent again once" / "Sent again 2 times". Kiswahili agrees by noun class. | Model tests in both languages |

## The database function

[20261222140000_delivery_performance.sql](../../../supabase/migrations/20261222140000_delivery_performance.sql)
(first numbered 20261222110000; renumbered when merging, see "After merging Goals")
is a **new** migration; no earlier migration was edited. It adds two functions and owns no data
(no table, column, row or setting):

- `public.jojo_delivery_performance(p_from date, p_to date)` returns one row per Monday week
  touching the period (Dar es Salaam days), at most 104 weeks. Each row has the week's totals
  (`sent`, `firstTime`, `attempts`, `retries`, `failed`, `notReturned`), the five reasons in
  picklist order, and one entry per zone, which also carries its median trip time and its own
  reasons. A zone is named from its latest order snapshot; orders without a zone are kept as their
  own row.
- `jojo_private.delivery_reason(text)` maps a failure summary to `nobody`, `postponed`, `address`,
  `refused` or `other`. It is private: nobody but the function can call it.

Where each number comes from (plan F10 and §2.2):

| Number | Source |
|---|---|
| Attempts | `order_events` `state_changed → out_for_delivery`, each on its own day |
| Retries | Those attempts after an order's first (see "Decisions") |
| Failed attempts and reason | `order_events` `delivery_failed`, summary "Delivery failed: *reason*" |
| Items not returned | Failed attempts whose event says `items_returned: false` |
| Sent / delivered first time | Orders first sent that week / of those, completed and paid with no failed attempt (S2's rule) |
| Trip time | Median from the last dispatch to delivery, for orders delivered that week |

The [reader](../../../src/lib/admin/delivery-performance.ts) checks every week against a zod
contract ([delivery.ts](../../../src/lib/admin/delivery.ts)). Totals must equal the sum of the zones,
reasons must add up to the failed attempts, a rate may exist only from 20 sent, and the weeks must be
contiguous. Anything else is "unavailable", never an empty week. The local
[database types](../../../src/lib/supabase/database.types.ts) were regenerated from the disposable
project (which holds exactly this branch's migrations). The only difference was the new function,
which I added by hand so the change is visible. The offline live-schema contract test now knows the
function too.

## Tests

**Database tests** ([29-delivery-performance.test.ts](../../../tests/db/29-delivery-performance.test.ts),
6 tests). Fixtures use two zones of their own in last week: a 20-order zone with one order that
failed twice before arriving, a 19-order zone with four oddly worded failures, and a failed demo
order.

1. counts each failed attempt of a retried order, with its retries and items not returned;
2. maps picklist texts to their reason in any letter case, and every other text to Other;
3. withholds a zone's rate under 20 orders sent, so the page shows counts only and no verdict
   (through the real reader and model);
4. excludes demo orders, and agrees with the scorecard's Delivered first time;
5. counts nothing before the trading start;
6. is staff-only, gives order staff no money keys, and rejects bad periods (backwards; 105 weeks).

**Model and wording tests** ([service-model.test.ts](../../../src/components/admin/progress/service-model.test.ts),
16 tests): counts-only zones, S1 verdicts and their hold, partial weeks, retries and reasons, reason
shares, trip-time minimum, zones listed only with activity, zone-less orders, not-trading weeks, the
contract, and 0/1/many wording in English and Kiswahili. S10's existing test still checks **every**
Progress string in both languages for causal words ("because", "kwa sababu"…), so it now covers S12
too.

**Results:** the full local database suite passed **twice**, on the first build and again on the final
code: **384 passed, 4 skipped** (the usual three external Google Sheets checks and one deferred
checkout change). `npm test`: **1,517 passed**.

## Rollback

[rollback.sql](rollback.sql) drops both functions and removes the migration's history entry, so it
can be applied again later through the normal process. It refuses to commit unless both functions are
gone and the scorecard's function is still there. Nothing is lost, because the migration owns no data.
Deploy the previous app first: without the function, the new Service section shows its "Data
unavailable" card, and the rest of the page keeps working.

**Rehearsed on the disposable project** (with the test data still in place), as a signed-in Manager:

| Step | Result |
|---|---|
| Read the last two weeks | fingerprint `47dc19eb0706e53941eae85f92f22e13`: 39 sent, 6 failed attempts, reasons nobody 1 · postponed 1 · address 1 · refused 0 · other 3 |
| Run `rollback.sql` | `performance_removed t · mapper_removed t · scorecard_kept t`; history entry gone |
| Read again | `function public.jojo_delivery_performance(date, date) does not exist` |
| `supabase migration up --local` | "Applying migration 20261222110000_delivery_performance.sql… Local database is up to date." (its number at the time; rehearsed again under the new number, see "After merging Goals") |
| Read again | **the same fingerprint** `47dc19eb…2e13`, same counts |

**For the Lead:** apply the migration through the normal process before releasing this app. The
three review checks are database tests, so they can be re-run against any database the migration
reaches.

## Screenshots and automatic checks

All with Playwright against a production build (`next start`), signed in through the real sign-in
form as throwaway local Owner and order-staff accounts. Script:
[../ANALYTICS-S3/capture.mjs](../ANALYTICS-S3/capture.mjs), extended for this slice. Each build
was checked to name only its intended local database.

**1 · Relabelled demo data, shared local stack** (realistic numbers, every zone "Counts only"):

| | English | Kiswahili |
|---|---|---|
| Owner · 390 | [s12-owner-en-390](s12-owner-en-390.jpg) | [s12-owner-sw-390](s12-owner-sw-390.jpg) |
| Owner · 1440 | [s12-owner-en-1440](s12-owner-en-1440.jpg) | [s12-owner-sw-1440](s12-owner-sw-1440.jpg) |
| Owner · 2560 | [s12-owner-en-2560](s12-owner-en-2560.jpg) | [s12-owner-sw-2560](s12-owner-sw-2560.jpg) |
| Order staff · 390 | [s12-staff-en-390](s12-staff-en-390.jpg) | [s12-staff-sw-390](s12-staff-sw-390.jpg) |
| Order staff · 1440 | [s12-staff-en-1440](s12-staff-en-1440.jpg) | [s12-staff-sw-1440](s12-staff-sw-1440.jpg) |
| Order staff · 2560 | [s12-staff-en-2560](s12-staff-en-2560.jpg) | [s12-staff-sw-2560](s12-staff-sw-2560.jpg) |
| "By reason" | [Owner 1440](s12-owner-en-1440-reasons.jpg) · [Owner 390](s12-owner-en-390-reasons.jpg) | [Owner 1440](s12-owner-sw-1440-reasons.jpg) · [Owner 390](s12-owner-sw-390-reasons.jpg) · [Order staff 390](s12-staff-sw-390-reasons.jpg) |

**2 · Test data on the disposable stack** (the percentage-and-verdict path: a 20-order zone beside
a 19-order one): the same grid, named `s12fixture-…`, for example
[s12fixture-owner-en-1440](s12fixture-owner-en-1440.jpg),
[s12fixture-owner-sw-390](s12fixture-owner-sw-390.jpg) and
[s12fixture-staff-en-2560](s12fixture-staff-en-2560.jpg), plus five "By reason" shots.

**3 · Untouched local data** ("Not trading yet"): the grid named `s12local-…`, for example
[s12local-owner-en-1440](s12local-owner-en-1440.jpg) and [s12local-staff-sw-390](s12local-staff-sw-390.jpg).

**Automatic checks** ([s12-results.json](s12-results.json), [s12fixture-results.json](s12fixture-results.json),
[s12local-results.json](s12local-results.json)), **46 shots**:

| Check | Result |
|---|---|
| Alignment: icon on the centre of its text's first line (±1.5 px), and no two pieces of a row overlapping. This covers zone and reason rows and their headings. | **0 issues** |
| **New:** each Service column lines up down its table (every cell of one kind starts at the same x, ±0.5 px), in both views | **0 issues** |
| **New: nothing jumps.** The Service section's height before and after switching to "By reason" | **0 px** in all 10 "By reason" shots |
| **New:** money in the Service section | **0 of 46** |
| Order-staff pages with TZS or a money word anywhere | **0 of 20** |
| Records columns, verdict badges, sideways overflow, "0 weeks"/"Only 0" | 0 · 0 · 0 · 0 |
| Browser console errors and HTTP status | 0 |
| Page load | median 1.09 s (relabelled) · 1.17 s (untouched) · 1.28 s (test data) |

**Motion: a still image cannot prove it**, so a probe switches to "By reason" and records both views'
opacity and the section's height on **every animation frame**:

| | Opacity of the new view over time | Height change |
|---|---|---|
| Full motion | 7 ms 0 · 21 ms 0.19 · 33 ms 0.49 · 45 ms 0.71 · 61 ms 0.84 · 94 ms 0.95 · 145 ms **1.00**: an eased fade with a small move | 0 px |
| Reduced motion | 8 ms 0 · 40 ms 0.30 · 55 ms 0.44 · 70 ms 0.57 · 87 ms 0.71 · 105 ms 0.85 · 137 ms **1.00**: a linear 120 ms crossfade, no move | 0 px |

The fixture run gives the same two curves.

## Defects found and fixed

1. **Reduced motion turned the crossfade into a cut.** The first probe showed the views jumping
   from 0 to 1 under reduced motion. A site-wide rule in `globals.css` sets every CSS transition to
   0.01 ms with `!important` for visitors who prefer reduced motion, which overrode the 120 ms
   crossfade the brief asks for. Rather than override a site-wide rule, the switch now animates the
   way the shared chart `Crossfade` does: in JavaScript (Motion), with the charts' own 120 ms linear
   `fade` and `useChartMotion()`. The probe above confirms it.
2. **A meaningless "0 of 0" zone row.** A zone whose only activity that week was deliveries
   *completed* (sent out the week before) appeared with 0 sent, "0 of 0" and 0 failed. A zone is now
   listed only when something was sent out, attempted or failed. Where nothing was first sent but
   there was a retry, the cell shows "—" with a spoken explanation. A unit test covers both cases.
3. **The translation check caught two Kiswahili strings.** "Sent again once" had no number in
   English but did in Kiswahili. It is now "Imetumwa tena mara moja". The zone reason line was
   identical in both languages; Kiswahili now reads "…: mara 2".
4. **My own test was wrong once:** the "too many weeks" check used 104 weeks, which the function
   rightly allows. It now uses 105.

## Decisions

- **Retries come from the order history, not the retry audit.** The plan points at
  `audit_events 'order.delivery_retry'`, but that record only exists since 21 Dec, so older retries
  would be missed. A retry is any dispatch after an order's first, from the same `order_events` the
  attempts come from. It is complete, and it is the same source the review check is about.
- **Two thresholds, both honest.** F10 says a zone gets a percentage (and can be judged) only from 20
  orders sent. The verdict then still goes through S1's rate rule (30 in each period, 5 expected
  failures). So a 20-order zone shows **95%** but "Too early to tell: Only 20 deliveries. Each week
  needs at least 30 to judge it." The stricter rule decides, and the screen says why.
- **"Delivered first time" is the scorecard's own row**, not a second calculation, and its counting
  rule is S2's. The totals are tested to be equal.
- **No "sababu" in Kiswahili.** The plan's glossary proposes "Sababu za kushindwa". But the Progress
  page forbids "sababu" in every string, because "kwa sababu" means "because", and S10's test enforces
  that so no sentence reads as a cause. Kiswahili uses **"aina ya tatizo"** ("type of problem")
  instead. This is for the native reviewer to confirm.
- **Stable height over animated height.** Both views stay mounted in one grid cell, so switching never
  moves the page (0 px, measured). The shorter view leaves some space below it (visible in the
  Kiswahili phone "By reason" shot). Animating the height instead would move everything beneath it.
- **Where it sits:** at the bottom of Progress, after Records and streaks, as in wireframe W1
  ("SERVICE … deliveries by zone →"). Its week follows the page's week navigator, like "What changed".
- **Design rules:** new CSS sets no font family and no weight above 600. Columns use tabular figures.
  Each big number and its caption share a baseline. The switch is the admin kit's `Segment`, which
  wraps the shared RubberSegment. Figures use the shared `ProgressNumber`, the reason shares the shared
  `Rail`, rows `AnimatedList`, and verdicts S3's `Verdict` badge (exported for reuse, unchanged).
  Reason labels reuse the order screen's existing `failureReasons` in both languages.

## Local databases: what I touched and put back

**The live database was never contacted.** I also did not run `npm run db:types`, because it reads
the hosted development project.

**A disposable local project** (`jojo-s12-a108`, in the git-ignored `tmp/s12/`) carried all the
database testing, so the shared local database never had to be reset. This is the approach S5 and
FIX-H1 used.

- It has its own ports (API 59321, database 59322), Studio, analytics and edge functions switched
  off, and copies of the config, seed and all 40 migrations.
- The CLI published its ports on every network interface, so I rebound them to **127.0.0.1 only**
  (with a copy of the project's own rebind script) before any test, and again after each reset.
- The DB runner ran from a copy in `tmp/s12/run`. Only five helper files changed, to name this
  project's status command, containers and paths; the tests ran unchanged. The copy's SQL helper
  refuses to run if the database port doesn't match its container.
- It was reset (only it) twice. After the final suite I stopped it and removed its containers and
  volumes: **0 left**.

**The shared local stack:**

1. **Applied three migrations**, all of which only add functions: S5's alerts and S8's customer
   rhythm (from the merge; their workers had tested on disposable stacks), then this slice's. Before
   applying, I checked that the two others create functions only.
2. **Relabelled the demo orders twice for screenshots**, 48 and 47 seconds. As in S10 and S11, the
   262 demo orders' `channel` became a plainly named marker, `qa-s12`, with triggers paused for that
   statement only, and was set straight back in the same command.
3. **Proof:** the demo fingerprint (every id plus its `updated_at`) was
   `f834d163468f5adf5b7371dc9d11abe1` before, after the migrations, after each restore, and at the
   end: 262 demo and 7 storefront orders. Both Progress settings are still empty. I never changed the
   trading start there.
4. Both temporary app servers (ports 3017 and 3019) are stopped.

## Checks

| Gate | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npx eslint src` (+ the DB test and QA script) | 0 errors; the same 3 old warnings in files this slice did not touch (QuickAdvance, PdpAddBar, PhotoZoom) |
| `npm run i18n:check` | Pass: 2,311 keys, EN and SW in sync |
| `npm test` | Pass: **1,517** tests (16 new for S12, plus the contract overlay) |
| Local database suite (disposable project) | Pass: **384 passed, 4 skipped**, including all 6 S12 tests; run on the first build and again on the final code |
| `npm run build` | Pass, against the local stack. The Progress route is 7 kB (253 kB first load, now including the shared Segment/Motion code) |
| Migration from scratch | Applied cleanly, all 40 in order, on the disposable project (three times) |
| Rollback | Rehearsed: rolled back, re-applied, identical result |

## Kiswahili pending native review

Every new Kiswahili string is a proposal (`adminProgress.service` in
[sw.ts](../../../src/lib/i18n/dictionaries/sw.ts)), for the same native reviewer as CONTENT-08.
"Usafirishaji kwa eneo", "Majaribio", "Imeshindikana" and "Bidhaa hazikurudishwa" follow the plan's
Part 8 glossary. The five reason labels, "Imefika mara ya kwanza" and the verdicts reuse the existing
screens' words.

| Key | English | Kiswahili (proposed) |
|---|---|---|
| title | Deliveries by zone and reason | Usafirishaji kwa eneo na aina ya tatizo |
| intro | Week of {date}. Every failed attempt counts, retries included. | Wiki inayoanza {date}. Kila jaribio lililoshindikana linahesabiwa, pamoja na yaliyotumwa tena. |
| sentOne / sentMany | {count} of {sent} order sent out / orders sent out | {count} kati ya agizo {sent} lililotumwa / {count} kati ya maagizo {sent} yaliyotumwa |
| failedNone | No failed attempts | Hakuna jaribio lililoshindikana |
| failedOne / failedMany | failed attempt / failed attempts | jaribio lililoshindikana / majaribio yaliyoshindikana |
| attemptsOne / attemptsMany | delivery attempt / delivery attempts | jaribio la kufikisha / majaribio ya kufikisha |
| retriesOne / retriesMany | Sent again once / Sent again {count} times | Imetumwa tena mara moja / Imetumwa tena mara {count} |
| notReturned | Items not returned: {count} | Bidhaa hazikurudishwa: {count} |
| view | Show deliveries | Onyesha usafirishaji |
| byZone / byReason | By zone / By reason | Kwa eneo / Kwa aina ya tatizo |
| zone / sent | Zone / Sent out | Eneo / Yaliyotumwa |
| failedCol | Failed attempts | Majaribio yaliyoshindikana |
| trip | Trip time (median) | Muda wa safari (wastani wa kati) |
| verdict | Verdict | Uamuzi |
| reason | Reason | Aina ya tatizo |
| share | Share of failed attempts | Sehemu ya majaribio yaliyoshindikana |
| notReturnedCol | Items not returned | Bidhaa hazikurudishwa |
| noZone | No delivery zone | Hakuna eneo la usafirishaji |
| ofSent / shareOf | of {sent} / {count} of {total} | kati ya {sent} / {count} kati ya {total} |
| countsOnly | Counts only | Idadi tu |
| noneSent | No orders first sent out this week | Hakuna agizo lililotumwa kwa mara ya kwanza wiki hii |
| noTrip | Fewer than 10 deliveries to time | Safari chini ya 10 za kupima muda |
| zoneReason | {reason}: {count} | {reason}: mara {count} |
| noDeliveries | No orders were sent out this week. | Hakuna agizo lililotumwa wiki hii. |
| noFailures | No failed attempts this week. | Hakuna jaribio lililoshindikana wiki hii. |
| rule | A zone gets a percentage and a verdict only once 20 or more orders were sent out in the week; until then it shows counts. Reasons the shop's list does not recognise are counted as Other. | Eneo linapata asilimia na uamuzi pale tu maagizo 20 au zaidi yalipotumwa katika wiki; kabla ya hapo linaonyesha idadi tu. Matatizo ambayo orodha ya duka haiyatambui yanahesabiwa kama Nyingine. |
| showAll / showFewer | Show all {count} zones / Show fewer zones | Onyesha maeneo yote {count} / Onyesha maeneo machache |

Points for the reviewer:

- **"Aina ya tatizo" instead of the glossary's "Sababu za kushindwa"** (see Decisions). Is it natural
  for "reason" here, and for "By reason" on the switch?
- **Agreement:** agizo/maagizo and jaribio/majaribio are ji-ma ("lililotumwa / yaliyotumwa",
  "lililoshindikana / yaliyoshindikana"). "Yaliyotumwa" stands alone as a column label ("those sent").
- **"Imetumwa tena mara {count}"** counts trips, not orders (one order sent again twice is "mara 2").
- **"Muda wa safari (wastani wa kati)"** for "trip time (median)", and **"Idadi tu"** for "counts only".

## Limits and next steps

- **Seen versus tested.** Seen on screen: counts-only zones (real demo data), a zone with a
  percentage and S1's "Too early" verdict (test data), the reason view in both languages, failed
  attempts with retries and items not returned, and "Not trading yet". **Not seen**, proven by tests
  only: a zone verdict of Better, Same or Worse (no local zone has 30 or more orders in two weeks),
  the "Show all zones" list (no week here has more than 8 zones), orders without a zone, and an
  unavailable read.
- **Reason wording:** only the picklist's English texts map to reasons. The old demo wording
  ("Delivery declined", "Address inaccessible", "Recipient unavailable") counts as **Other**, as DQ6
  says. Demo orders never reach the page anyway. The plan's optional later step (DQ6) is to store a
  reason code in the event itself.
- **"Delivered first time" follows S2**: completed **and paid** with no failed attempt, counted on the
  week the order was first sent. An order still on the road counts as not yet delivered first time
  until it arrives, on the scorecard too.
- **Trip time** is from the last dispatch to delivery, so it measures the trip that worked. The
  plan's other speed measures belong to S13.
- **Not checked:** widths other than 390/1440/2560, real phones, screen readers, and the Overview
  alert "deliveries failing in one zone" (S5's), which this slice does not change.
- **Next useful steps:** native review of the Kiswahili above; the Lead applies the migration through
  the normal process. Once real zones are switched on, the "Show all zones" list will get its first
  real use.

## After merging Goals

S12 was reconciled with main, which now has Backend's S9 Goals (live) and a polish pass that stops a
badge's words being repeated in the explanation under it.

**What the merge changed:**

1. **`page.tsx` (the only conflict): both kept.** S9's Goals section and its own data loading stay as
   main has them. My delivery read and Service section stay too. The order follows the plan's
   wireframe W1 and is recorded from the rendered page in every shot below: **Goals › Weeks ›
   Weekly scorecard › What changed › Records and streaks › Deliveries by zone and reason** (Kiswahili:
   Malengo › Wiki › Kadi ya matokeo ya wiki › Nini kimebadilika › Rekodi na mifululizo › Usafirishaji
   kwa eneo na aina ya tatizo).
2. **Main's badge style applied to Service.** Main removed "Not trading yet." from the start of the
   matching explanations, because the badge already says it. Service showed that explanation on its
   own, so with main's wording it would have lost the state. It now shows the **"Not trading yet"
   badge with the explanation under it**, like the scorecard. While checking, I fixed a latent bug:
   a zone's verdict badge was always told the week was "covered", so on a week still in progress it
   would have shown the wrong label instead of "Partial week". No other Service badge repeats its
   words underneath. For example, "Too early to tell" is followed by "Only 20 deliveries. Each week
   needs at least 30 to judge it."
3. **A migration number clash, found after the merge.** S15's `20261222110000_web_funnel_split.sql`
   (already on main) has the same version number as my original `20261222110000_delivery_performance.sql`.
   Supabase tracks migrations by that number, so on any database where one has run, the other would be
   silently skipped. On the shared local database the funnel split was in fact pending behind mine.
   Mine was never on main, so it moved to the next free number, **`20261222140000`**. The rollback
   script and the contract test follow it. No other migration was changed.

**Shared local database:**

- I undid S12 under its old number, but only after checking that history entry was S12's. Then
  `supabase migration up` applied S15's funnel split, **S9's `20261222130000_progress_goals`** and S12
  in order. All three are applied and in step.
- I wrote **no goals** there: S9's goals table is append-only, so a test goal could never be removed.
- One relabel window for the shots (29 s). The demo fingerprint is still
  `f834d163468f5adf5b7371dc9d11abe1` (262 demo orders), and both Progress settings are empty.

**Gates on the merged code:**

| Gate | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm run i18n:check` | Pass: 2,389 keys (now including S9's), EN and SW in sync |
| `npm test` | Pass: **1,545** tests in 148 files |
| ESLint on the changed files | 0 problems |
| `npm run build` (against the local stack) | Pass |
| Local database suite (fresh disposable project, all **42** migrations from scratch in the new order) | Pass: **395 passed, 4 skipped**: S12's 6, S15's 7 and S9's 4 included |
| Rollback under the new number | Rehearsed again: fingerprint `2dd3631d…` before, function gone after rollback, `20261222140000` re-applied, **same** fingerprint |

**Screenshots, Owner, Goals and Service together** (each also switched to "By reason" for the
no-jump check):

| Data | 390 | 1440 | 2560 | "By reason" |
|---|---|---|---|---|
| Shared stack, relabelled demo (Goals' honest empty state, Service counts only), EN | [390](s12goals-owner-en-390.jpg) | [1440](s12goals-owner-en-1440.jpg) | [2560](s12goals-owner-en-2560.jpg) | [390](s12goals-owner-en-390-reasons.jpg) · [1440](s12goals-owner-en-1440-reasons.jpg) |
| same, SW | [390](s12goals-owner-sw-390.jpg) | [1440](s12goals-owner-sw-1440.jpg) | [2560](s12goals-owner-sw-2560.jpg) | [390](s12goals-owner-sw-390-reasons.jpg) · [1440](s12goals-owner-sw-1440-reasons.jpg) |
| Disposable stack (S9's test goals with bars; a 95% zone), EN | [390](s12goalsfixture-owner-en-390.jpg) | [1440](s12goalsfixture-owner-en-1440.jpg) | [2560](s12goalsfixture-owner-en-2560.jpg) | [390](s12goalsfixture-owner-en-390-reasons.jpg) · [1440](s12goalsfixture-owner-en-1440-reasons.jpg) |
| same, SW | [390](s12goalsfixture-owner-sw-390.jpg) | [1440](s12goalsfixture-owner-sw-1440.jpg) | [2560](s12goalsfixture-owner-sw-2560.jpg) | [390](s12goalsfixture-owner-sw-390-reasons.jpg) · [1440](s12goalsfixture-owner-sw-1440-reasons.jpg) |

Checks on all **20** shots ([s12goals-results.json](s12goals-results.json),
[s12goalsfixture-results.json](s12goalsfixture-results.json)):

| Check | Result |
|---|---|
| Alignment and overlap (icons on their first line ±1.5 px; no two pieces of a row overlapping) | **0 issues** |
| Service and Records columns line up down their tables (±0.5 px) | **0 issues** |
| No jump: Service height before and after switching to "By reason" | **0 px** in all 8 |
| Verdict-badge overlaps, sideways overflow, browser errors | 0 · 0 · 0 |
| Section order, as rendered | Goals first, Service last, in every shot |

The disposable stack was removed afterwards (0 containers, 0 volumes); the app servers are stopped.
