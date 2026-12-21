# ANALYTICS S11: Records and streaks: QA report

*Slice S11 of [docs/design/analytics/PLAN.md](../../design/analytics/PLAN.md) (F9) · local only · no push, no deploy*

## Summary

The Progress page has a new **Records and streaks** section under "What changed".

- **Records:** the best fully counted week and the best day for each headline measure, each named with its period ("Week of 7 Dec 2026", "Mon, 7 Dec 2026"). A **New record!** badge appears when the latest counted period beats at least 4 counted weeks (or 28 counted days) before it.
- **Streaks:** current and longest runs for four habits. Examples: weeks at or above the typical week for completed orders and for visits, days with every delivery made first time, and days with none of the top 20 sellers out of stock.
- **Honest early state:** no records and no streaks at all before 4 clean weeks. Each family (orders, website) opens on its own.
- **Untracked periods pause streaks:** they neither break nor extend them, and the card says how many periods it paused over.
- **Order staff see no money records.** They get "Orders placed" where the Owner and Managers get "Product sales".

**No database change.** Everything is computed from S2's live weekly and daily rows. All gates pass. All 24 screenshots were taken against the local Supabase, and the live database was not contacted.

The checks also found an **existing** bug in a shared date helper, which I fixed. Kiswahili date ranges across two months dropped the first month ("28 – 4 Okt 2026" for 28 Sep – 4 Oct). That affected Progress, the Overview and Website Journey.

## What the section shows

**Before 4 clean weeks** (the untouched local data, where nothing is trading yet):

> **Records and streaks**
> 🕒 **Records start after 4 clean weeks.** Before that, every early week would be a record, so none are shown. Streaks start at the same time.
> Orders ▱▱▱▱ 0 of 4 clean weeks · Website ▱▱▱▱ 0 of 4 clean weeks

**With realistic data** (Owner, local data relabelled for a few seconds, see below):

> **Records and streaks** · Your best so far, from fully counted weeks and days.
>
> | Measure | Best week | Best day |
> |---|---|---|
> | Completed orders | **21** · Week of 7 Dec 2026 | **9** · Mon, 7 Dec 2026 |
> | Product sales | **TZS 6,583,200** · Week of 7 Dec 2026 | **TZS 2,743,180** · Mon, 7 Dec 2026 |
> | Time to confirm | **27 min** · Week of 16 Nov 2026 | No day with enough data yet |
> | Delivered first time | No week with enough data yet | No day with enough data yet |
>
> Website records and streaks start after 4 clean weeks: 0 of 4 so far.
> Only fully counted weeks and days can hold a record. A rate needs at least 30 behind it, and a time at least 10 orders.
>
> **Streaks**
> ✓ Weeks at or above typical completed orders: Now **2 weeks** (since 7 Dec 2026) · Longest **3 weeks** (19 Oct – 8 Nov 2026)
> 🚚 Days with every delivery made first time: Now **None right now** · Longest **18 days** (7 – 24 Nov 2026)
> 🏬 Days with no best seller out of stock: Now **None right now** · Longest **89 days** (21 Sept – 18 Dec 2026)

**Order staff** see the same section with "Orders placed" instead of "Product sales". On this data that row carries the **New record!** badge: 47 in the week of 14 Dec, beating 12 earlier counted weeks. Their pages contain no TZS and no money word anywhere.

The figures agree with the rest of the page. The stock streak ends on 18 Dec, and "What changed" names the stock-outs of 19–20 Dec. The delivery streak's "None right now" is a real failed delivery on 19 Dec, checked in the data (see "Defects found and fixed", item 2).

## The rules, and how each was checked

Model: [records-model.ts](../../../src/components/admin/progress/records-model.ts). Tests:
[records-model.test.ts](../../../src/components/admin/progress/records-model.test.ts) (26 tests).

| Rule | How | Tests |
|---|---|---|
| **No records before 4 covered weeks** | A family (orders or website) opens only once it has 4 **fully counted** weeks. Partial, untracked, possible-gap and before-clean-counting weeks count toward neither the 4 nor any record. Before then: the "records start after 4 clean weeks" state with an "n of 4" meter. If only one family is ready, the other gets one plain line ("Website records and streaks start after 4 clean weeks: 0 of 4 so far."). | "shows no records and no streaks at all with 3 counted weeks, however big the numbers"; "opens records at exactly 4 counted weeks"; "counts neither partial nor untracked weeks toward the 4, and never makes them a record"; "opens each family on its own" |
| **Untracked periods pause streaks** | A period that was not counted neither extends nor breaks a run. The run carries on over it, and the card says "Paused over 1 week that was not counted. A gap never breaks or extends a streak." A period **still running** (this week, today) is not judged yet. It is not a pause, so the note never appears just because it is Monday. | "keeps a run going over a pause without counting the paused period"; "a pause neither ends a run nor starts one; only a miss breaks it"; "weeks at or above typical visits: an untracked test week pauses the streak; the week still running is not a pause" |
| **Typical, as on the scorecard** | "At or above typical" uses S1's `pickTypical` (median of the 4 most recent counted weeks before, holiday weeks left out). Judged only once 4 counted weeks precede the week. | "weeks at or above typical completed orders: a week below typical breaks it" |
| **Order staff see no money records** | The headline list is S3's own (`headlineIds`): order staff get "Orders placed" instead of "Product sales". Money needs both the `analytics.view` permission and money actually returned by the database, so a role that receives money by mistake still sees none. | "gives order staff orders placed instead of product sales, even if money were returned"; "gives the Owner and a Manager product sales…"; "drops money records when the database returned no money, whatever the role"; screenshots: **0 of 12** order-staff pages contain TZS or a money word |
| **A lucky small period is no record** | S1's minimum samples: a rate needs 30 behind it, a median time 10 orders. A zero is never a "best". The section states the rule in one line. | "needs S1's minimum sample for rates (30) and times (10 orders)…"; "never calls a zero the best"; "treats faster as better for time to confirm" |
| **A record names its period, and a tie stays with whoever set it first** | "Week of 7 Dec 2026" / "Mon, 7 Dec 2026". | "names the best week and the best day; a tie stays with the period that set it first" |
| **"New record!" is earned** | Only when the latest counted period holds the record **and** beat at least 4 counted weeks (or 28 counted days) before it. | "marks a new record only when the latest counted week beats at least 4 counted weeks before it" |
| **0, 1 and many** | Whole forms: "None right now" / "None yet", "1 week", "3 weeks"; "Hakuna kwa sasa" / "Bado hakuna", "Wiki 1", "Wiki 3". Pause notes agree in number: "wiki 1 ambayo haikuhesabiwa" / "wiki 2 ambazo hazikuhesabiwa". | "names a streak's length"; "agrees a pause note in number"; "never prints 'Only 0' or '0 weeks' for a streak"; screenshots: **0 of 24** contain "0 weeks", "wiki 0" or "Only 0" |
| **No "because"** | S10's test already checks **every** `adminProgress` string in both languages for causal words, so it covers all the new S11 strings. | `changes-model.test.ts` (unchanged, passing) |

## No migration: where the data comes from

The plan lists S11 without a migration, and none was added. The section reads only S2's existing
`jojo_progress_weeks` and `jojo_progress_days` through the existing reader
([progress.ts](../../../src/lib/admin/progress.ts)), as the signed-in staff member. Row Level
Security and S2's own money rule still apply.

**How much history is read** (`recordSpan` and `loadRecords` in
[page.tsx](../../../src/app/(admin)/admin/more/analytics/progress/page.tsx)): records cover everything
counted so far. So the page reads back exactly to when counting began, which is the earlier of the
trading start and the real start of clean website counting:

- When that span fits in the scorecard's 13 weeks, the scorecard's rows are **reused**, with no second read.
- The daily read happens **only once some family has its 4 clean weeks**. Before that there is nothing to show, so nothing is read.
- Reads stay within S2's limits (104 weeks, 730 days).
- A failed read shows "Data unavailable · Try again", never an empty "no records".

On the realistic local data that is 14 weeks plus 92 days. The page loaded in a median of
**1.25 s** with that history, against **1.20 s** without it (12 shots each, production build), so
the extra read costs nothing noticeable here.

## Decisions against the plan

F9 is the plan's feature description. Where the brief and F9 differ, I followed the brief and kept F9's honesty rules.

| Plan F9 says | Built | Why |
|---|---|---|
| Records: best day, week and month for completed orders, product sales (O/M) and visits; fastest median-confirm week; best first-time-delivery week | **Best week and best day for each headline measure** (S3's six, role-aware). Rates and times hold a day record only with S1's minimum sample | The brief asked for "best week and best day per headline measure". The minimum sample stops a lucky small day (2 visits, 1 order) from becoming a record, so in practice day records for rates and times appear only on busy days |
| Best **month** | Not built | Months belong to S18 (monthly scorecard). There is no monthly reader yet |
| Streak: weeks at or above typical completed orders | Built | |
| — | **Added:** weeks at or above typical **visits** | Trading weeks are never "untracked" once trading starts. Website weeks are: test windows, possible gaps, retention. This is where the pause rule matters in real life |
| Streak: days without a failed delivery | Built as **days with every delivery made first time**, with a settling day | S2's daily rows carry "sent out" and "delivered first time", not a failure count. An order still on the road therefore looks like a miss, so the last finished day is judged only once the next day is over. An exact "failed" count would need SQL (S12 adds delivery failures) |
| Streak: days with no top-**10** seller out of stock | Built with S2's top **20** | It matches the scorecard's "Stock-out days, top 20 sellers" and "What changed", so the three agree |
| Streak: days with every order confirmed within 60 minutes (opening hours) | **Not built** | Daily rows carry the median time to confirm, not each order's. The streak needs per-order times (SQL) and the opening-hours setting from S13. I did not add SQL for it |
| A new record becomes a Monday briefing sentence | Not built | That is the briefing's (S6) job. The model exposes `fresh` for it |
| History beyond 13 months via `analytics_weekly_snapshots` | Not built | That is S22. Until then website records cover the 13 months kept |

## Screenshots and automatic checks

All taken with Playwright against a production build (`next start`) and the **local** Supabase
(`127.0.0.1:54321`), signed in through the real sign-in form as the disposable local Owner and
order-staff accounts. Script: [../ANALYTICS-S3/capture.mjs](../ANALYTICS-S3/capture.mjs), extended for
this slice. Before any sign-in I confirmed the built app carried the local address, not the hosted one.

**Realistic data** (records and streaks showing; local demo orders relabelled for about 30 seconds, see below):

| | English | Kiswahili |
|---|---|---|
| Owner · 390 | [s11-owner-en-390](s11-owner-en-390.jpg) | [s11-owner-sw-390](s11-owner-sw-390.jpg) |
| Owner · 1440 | [s11-owner-en-1440](s11-owner-en-1440.jpg) | [s11-owner-sw-1440](s11-owner-sw-1440.jpg) |
| Owner · 2560 | [s11-owner-en-2560](s11-owner-en-2560.jpg) | [s11-owner-sw-2560](s11-owner-sw-2560.jpg) |
| Order staff · 390 | [s11-staff-en-390](s11-staff-en-390.jpg) | [s11-staff-sw-390](s11-staff-sw-390.jpg) |
| Order staff · 1440 | [s11-staff-en-1440](s11-staff-en-1440.jpg) | [s11-staff-sw-1440](s11-staff-sw-1440.jpg) |
| Order staff · 2560 | [s11-staff-en-2560](s11-staff-en-2560.jpg) | [s11-staff-sw-2560](s11-staff-sw-2560.jpg) |

**Untouched local data** ("Records start after 4 clean weeks"):

| | English | Kiswahili |
|---|---|---|
| Owner · 390 / 1440 / 2560 | [390](s11local-owner-en-390.jpg) · [1440](s11local-owner-en-1440.jpg) · [2560](s11local-owner-en-2560.jpg) | [390](s11local-owner-sw-390.jpg) · [1440](s11local-owner-sw-1440.jpg) · [2560](s11local-owner-sw-2560.jpg) |
| Order staff · 390 / 1440 / 2560 | [390](s11local-staff-en-390.jpg) · [1440](s11local-staff-en-1440.jpg) · [2560](s11local-staff-en-2560.jpg) | [390](s11local-staff-sw-390.jpg) · [1440](s11local-staff-sw-1440.jpg) · [2560](s11local-staff-sw-2560.jpg) |

**Automatic checks on every shot** ([s11-results.json](s11-results.json),
[s11local-results.json](s11local-results.json)), 24 shots:

| Check | Result |
|---|---|
| S10's alignment check (icon on the centre of its text's first line, ±1.5 px; no two pieces of a row overlapping). Now also covers record rows and their heading, streak titles and pause notes | **0 issues** |
| **New:** records columns line up. Rows are separate grids, so "Best week" and "Best day" must start at the same x in every row and in the heading (±0.5 px) | **0 issues** |
| **New:** no streak reads "0 weeks" / "wiki 0" / "siku 0"; no "Only 0" anywhere | **0 of 24** |
| **New:** money inside the records section | Owner **6 of 6** · Order staff **0 of 6** |
| Order-staff pages containing TZS or a money word anywhere | **0 of 12** |
| S3's verdict-badge overlap check | 0 |
| Sideways overflow | 0 (after the fix in "Defects", item 3) |
| Browser console errors, and HTTP status (**new**) | 0 |
| Page load time (**new**) | median 1.25 s (realistic) / 1.20 s (untouched) |

## Defects found and fixed

1. **Kiswahili date ranges lost a month (existing, shared).** By eye, the longest-streak ranges read
   "19 – 8 Nov 2026" and "21 – 18 Des 2026". The cause is in the date library itself. Node's
   Kiswahili range format marks the month as "shared" when it is not, so any range across two months
   of one year dropped the first month. That includes week labels such as "28 – 4 Okt 2026" in my
   own S3 header, the Overview's "This week" card and Website Journey. I fixed the shared
   `formatPeriod` for exactly that case, keeping ICU's own separator. English, same-month and
   cross-year ranges are unchanged. A new test pins it: "19 Okt – 8 Nov 2026", "28 Sep – 4 Okt 2026".
2. **An order still on the road broke the delivery streak.** I checked the data: on 19 Dec three
   orders were still out for delivery, and S2 counts them as not delivered first time. On that day
   there was also a real failure, so "None right now" was correct. Without that failure, the streak
   would still have read as broken. The last finished day is now judged once the next day is over,
   and the card says so. Tests: "yesterday waits until today is over…", "a day later it is judged".
3. **Phone overflow after capping the width (caught by the overflow check).** To keep figures near
   their names at 2560 (as S10 did for its break-down), I capped the table and the streak cards at
   64rem. The streak block's auto-sized grid column then grew to the cap's full 1,024 px on a 390 px
   phone. Found with a small probe that lists the innermost elements past the screen edge. Fixed by
   pinning the column to the card (`minmax(0, 1fr)`), the same pattern the page uses elsewhere.
4. **Polish:** standalone Kiswahili lengths now start with a capital ("Wiki 2", "Siku 18"), like
   "Hakuna kwa sasa" beside them.

## Checks

| Gate | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npx eslint src` (+ the QA script) | 0 errors; the same 3 old warnings in files this slice did not touch (QuickAdvance, PdpAddBar, PhotoZoom) |
| `npm run i18n:check` | Pass: 2,170 keys, EN and SW in sync |
| `npm test` | Pass: 1,402 tests. 26 new for S11 (the 4-week rule, pausing, role filtering, minimum samples, read size, 0/1/many) plus 1 for the date fix |
| `npm run build` | Pass, against the local stack. The route is 8.19 kB (7.9 kB before S11) |

**Reuse:**

- `ProgressNumber`/`RollingNumber` for every record figure, with TZS from `formatTsh`.
- The shared `Rail` meter for the "n of 4" waiting meters.
- `AnimatedList` for record rows and streak cards.
- `AdminIcon`, existing glyphs only: success badge, completed, website, delivery truck, warehouse, clock.
- `Retry` for a failed read.
- S1's `pickTypical`, `judgeable` and `RULES`.
- S3's `SPECS` and `headlineIds`, so the measures and their money rule are the scorecard's own.

## Local database: what I touched and put back

**The live database was not contacted.** Every command ran against the local container
(`supabase_db_jojo-usafi`). The app ran with the local settings from `scripts/dev/Use-LocalSupabase.ps1`,
which change only that terminal session.

1. **No migration applied.** The local migration history was already in step with the merged branch,
   including another worker's `20261221190000_stock_forecast`. S11 adds none.
2. **Progress settings not touched.** Unlike S10, I did not set a trading start. With the relabel
   below, S2 works out the trading start itself (21 Sep), so there was one thing fewer to put back.
   Both settings were empty before and are empty after.
3. **Demo orders relabelled briefly, five times.** The local shop's only completed orders are 210
   demo orders, which Progress never counts. For the realistic shots I changed the 262 demo orders'
   `channel` from `demo` to a plainly named marker, `qa-s11`, and set it straight back in the same
   command. Triggers were paused for those statements only, so nothing else was written (not even
   `updated_at`). Windows: 28, 29, 30, 3 (overflow probe) and 29 seconds.
4. **Proof it was put back exactly.** A fingerprint of the demo orders (every id plus its `updated_at`)
   was `f834d163468f5adf5b7371dc9d11abe1` before, the same value S10 left. It was the **same** after
   every restore: 262 demo and 7 storefront orders, no `qa-s11` left.
5. The background server on port 3017 is stopped. Scratch files (SQL, probe, saved local sign-ins)
   are in the git-ignored `tmp/analytics-s11/`.

If another worker used the shared local database during those seconds, they would briefly have
seen the demo orders counted as real. I kept each window short and named the marker plainly for that reason.

## Kiswahili pending native review

Every new Kiswahili string below is a proposal (`adminProgress.records` in
[sw.ts](../../../src/lib/i18n/dictionaries/sw.ts)), for the same native reviewer as CONTENT-08.
"Rekodi", "Rekodi mpya!", "Mfululizo", "Wiki bora kuliko zote" and "Mfululizo umesimama" come from
the plan's Part 8 glossary. Measure names, "Wiki inayoanza {date}" and "Kipimo" reuse the existing
screens' words.

| Key | English | Kiswahili (proposed) |
|---|---|---|
| title | Records and streaks | Rekodi na mifululizo |
| intro | Your best so far, from fully counted weeks and days. | Matokeo yako bora hadi sasa, kutoka wiki na siku zilizohesabiwa kikamilifu. |
| waitingTitle | Records start after 4 clean weeks. | Rekodi zinaanza baada ya wiki 4 safi. |
| waitingBody | Before that, every early week would be a record, so none are shown. Streaks start at the same time. | Kabla ya hapo kila wiki ya mwanzo ingekuwa rekodi, kwa hiyo hakuna inayoonyeshwa. Mifululizo inaanza wakati huo huo. |
| progress | {count} of 4 clean weeks | {count} kati ya wiki 4 safi |
| waitingTrading | Order records and streaks start after 4 clean weeks: {count} of 4 so far. | Rekodi na mifululizo ya maagizo zinaanza baada ya wiki 4 safi: {count} kati ya 4 hadi sasa. |
| waitingWeb | Website records and streaks start after 4 clean weeks: {count} of 4 so far. | Rekodi na mifululizo ya tovuti zinaanza baada ya wiki 4 safi: {count} kati ya 4 hadi sasa. |
| bestWeek / bestDay | Best week / Best day | Wiki bora kuliko zote / Siku bora kuliko zote |
| newRecord | New record! | Rekodi mpya! |
| noWeek / noDay | No week / No day with enough data yet | Bado hakuna wiki / siku yenye data ya kutosha |
| rule | Only fully counted weeks and days can hold a record. A rate needs at least {rate} behind it, and a time at least {orders} orders. | Wiki na siku zilizohesabiwa kikamilifu tu ndizo zinaweza kuwa rekodi. Kiwango kinahitaji angalau {rate}, na muda unahitaji angalau maagizo {orders}. |
| streaks | Streaks | Mifululizo |
| now / longest | Now / Longest | Sasa / Mrefu zaidi |
| since | since {date} | tangu {date} |
| longestNow | Your longest so far | Mfululizo wako mrefu zaidi hadi sasa |
| noneNow / noneYet | None right now / None yet | Hakuna kwa sasa / Bado hakuna |
| weeks.one / many | {count} week / {count} weeks | Wiki {count} (same for both) |
| days.one / many | {count} day / {count} days | Siku {count} (same for both) |
| paused.weekOne | Paused over {count} week that was not counted. A gap never breaks or extends a streak. | Mfululizo umesimama kwa wiki {count} ambayo haikuhesabiwa. Pengo halivunji wala haliongezi mfululizo. |
| paused.weekMany | Paused over {count} weeks that were not counted. … | Mfululizo umesimama kwa wiki {count} ambazo hazikuhesabiwa. Pengo halivunji wala haliongezi mfululizo. |
| paused.dayOne | Paused over {count} day that was not counted. … | Mfululizo umesimama kwa siku {count} ambayo haikuhesabiwa. Pengo halivunji wala haliongezi mfululizo. |
| paused.dayMany | Paused over {count} days that were not counted. … | Mfululizo umesimama kwa siku {count} ambazo hazikuhesabiwa. Pengo halivunji wala haliongezi mfululizo. |
| kinds.ordersTypical.name | Weeks at or above typical completed orders | Wiki zenye maagizo yaliyokamilika ya kawaida au zaidi |
| kinds.ordersTypical.help | A counted week adds to the streak when completed orders reach your typical week (the middle of the 4 counted weeks before it). | Wiki iliyohesabiwa inaongeza mfululizo pale maagizo yaliyokamilika yanapofikia wiki yako ya kawaida (kiwango cha kati cha wiki 4 zilizohesabiwa kabla yake). |
| kinds.visitsTypical.name | Weeks at or above typical visits | Wiki zenye vipindi vya kutembelea vya kawaida au zaidi |
| kinds.visitsTypical.help | A counted week adds to the streak when visits reach your typical week (…). | Wiki iliyohesabiwa inaongeza mfululizo pale vipindi vya kutembelea vinapofikia wiki yako ya kawaida (…). |
| kinds.deliveries.name | Days with every delivery made first time | Siku ambazo kila agizo lilifika mara ya kwanza |
| kinds.deliveries.help | Every order sent out that day was delivered on the first try. A day is judged once the next day is over, so orders still on the road can arrive. Days with no deliveries are skipped. | Kila agizo lililotumwa siku hiyo lilifika mara ya kwanza. Siku inaamuliwa baada ya siku inayofuata kuisha, ili maagizo yaliyo njiani yafike. Siku zisizo na usafirishaji zinarukwa. |
| kinds.stock.name | Days with no best seller out of stock | Siku bila bidhaa bora kuisha |
| kinds.stock.help | None of your 20 best sellers ran out that day. | Hakuna kati ya bidhaa zako 20 zinazouzwa zaidi iliyoisha siku hiyo. |

Points for the reviewer:

- **Number agreement:** wiki and siku are n-class. Singular "ambayo haikuhesabiwa", plural "ambazo
  hazikuhesabiwa". The number follows the noun ("Wiki 3", "Siku 18"), with one form for 1 and many.
  Zero is always a sentence ("Hakuna kwa sasa", "Bado hakuna"), never "Wiki 0".
- **"Mrefu zaidi"** for "Longest" agrees with the implied "mfululizo" (u-class: "mfululizo mrefu").
  Please check that it reads naturally as a column label on its own.
- **"Siku bila bidhaa bora kuisha"**: whether "bidhaa bora" reads as "best sellers" here, or whether
  "bidhaa zinazouzwa zaidi" (used in the help line) is better in the title too.
- **Day names** ("Jumatatu, 7 Des 2026") and month abbreviations come from the browser's Kiswahili
  calendar, not from our strings.

## Limits and next steps

- **Seen versus tested.** Seen on screen: the waiting state, per-family gating (website 0 of 4),
  records with money (Owner) and without (order staff), "No week/day with enough data yet", the
  **New record!** badge, and three streak cards with real runs. **Not seen**, proven by unit tests
  only: the pause note (local trading has no gaps and the website family is still gated), the
  website records and visits streak, and the "Your longest so far" badge (no current run equalled
  its longest on this data).
- **The delivery streak follows S2's definition** of "delivered first time" (completed, paid, never
  failed). An order completed but marked paid later, or stuck "out for delivery" for days, still
  counts as a miss once its day is judged. S12's delivery failures would let this become the
  plan's exact "days without a failed delivery".
- **History is capped** at S2's limits (104 weeks / 730 days), and website records cover only the
  13 months kept. S22's weekly snapshots are the long-term answer.
- **Not checked:** widths other than 390/1440/2560, real phones, screen readers, and motion with
  reduced motion switched off.
- **Next useful steps:** a native Kiswahili review of the table above. Then S6 can turn a fresh
  record (`fresh` in the model) into the Monday briefing sentence the plan describes.
