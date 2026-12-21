# ANALYTICS S1: Verdict library: QA report

*21 December 2026 · Slice S1 of [docs/design/analytics/PLAN.md](../../design/analytics/PLAN.md)*

## Summary

S1 is the "honesty engine" behind the future Progress page. Given a week's (or a day's) numbers, it
says **Better, Same, Worse or Too early to tell**, plus a reason the screen can show in English or
Kiswahili. It never judges a gap, never shows a gap as zero, and stays quiet when the numbers are
too small to mean anything.

It is pure code, with no database and no screens. Nothing outside the new folder changed except
the two dictionaries and DEFINITIONS.md. **93 new tests**, and all four project checks pass.

## What was built

All in the new folder `src/lib/admin/progress/`:

| File | What it does |
|---|---|
| `calendar.ts` | Shop dates in Dar es Salaam time; Monday-start weeks (D9); day and week periods |
| `coverage.ts` | Coverage cells per week and per day, per family (website or trading) (§3.1); "number to show" that is null, never 0, for gaps; possible-gap check; reason for every uncovered state |
| `holidays.ts` | Reviewed Tanzanian holiday list: 11 fixed dates, Easter-based Good Friday and Easter Monday, and moon-dated Eid and Maulid (used only once confirmed); Christmas and New Year notes |
| `rules.ts` | §3.2 minimum samples and "normal wobble" tests for the 5 kinds of number; adding up 4 weeks; the median |
| `verdict.ts` | "Typical" (§3.4), verdict and reason (§3.3), comparison with the week before, widening to 4 weeks, day-against-same-weekday |
| `keys.ts` | Every verdict, reason, note and state key the library can return |
| `index.ts` | One import for S2, S3 and S4 |

Settings come in as parameters: `now`, `trackingSince`, `retainedFrom`, `webCountsFrom` ("before
clean counting"), `tradingSince` ("not trading yet"), test windows, flagged gap days and confirmed days.

Also changed:
- `src/lib/i18n/dictionaries/en.ts` and `sw.ts`: a new `adminProgress` block (4 verdicts, 8 states,
  31 reasons, 10 notes, 16 holiday names), with Kiswahili from the plan's Part 8 glossary.
- `docs/analytics/DEFINITIONS.md`: a new "Progress verdicts" section, which marks the Kiswahili as
  **pending native review**.

## Every rule and its test

Test files are in `src/lib/admin/progress/`: **R** = `rules.test.ts` (30 tests), **C** =
`coverage.test.ts` (24), **V** = `verdict.test.ts` (32), **I** = `i18n.test.ts` (7).

### §3.2 worked examples

| Plan example | Result | Test |
|---|---|---|
| 20 orders then 26 | **Same** | R "20 orders then 26 is Same…"; V "20 → 26 is Same, 20 → 36 is Better…" |
| 20 orders then 36 | **Better** | same two tests |
| 4 orders to 6 (+50%) is not news | **Too early** (needs 10) | R "4 orders to 6 is +50% but not news" |
| ~300 visits: conversion must go from 2% to about 5% | 2→4% Same, 2→5% Same (z 1.999), 2→5.3% Better | R "with about 300 visits a week…" |
| One week too small, so widen: "Over the last 4 weeks: Same as the 4 weeks before" | **Same**, reason `withinFourWeeks` | V "'Too early to judge one week. Over the last 4 weeks…'" |
| Headline compares with typical, not just last week | Both comparisons returned | V "§3.3: 46 against a typical 28 is Better; both comparisons…" |

### §3.3 example reasons, and S4's check

| Example | Result | Test |
|---|---|---|
| 46 completed orders against a typical 28 | **Better** | R "§3.3: 46 against a typical 28…"; V same |
| 31 against a typical 28 | **Same** | R and V "31 against a typical 28 is Same" |
| Median time to confirm 74 min against a typical 35 | **Worse** | R "§3.3: median time to confirm 74 min…" |
| Only 6 completed orders, at least 10 needed | **Too early** | R "4 orders to 6…", values `{count: 6, needed: 10}` |
| 2 → 5 orders (S4 review check) | **Too early**, never ▲150% | R "F1/S4: a move from 2 to 5 orders…" |

### §3.2 rules, one per row

| Rule | Test |
|---|---|
| Count: enough when the larger value ≥ 10 | R "4 orders to 6…"; V "small numbers are Too early…" |
| Count: gap ≥ 2 × √(a + b), exactly at the line (20→34 Same, 20→35 Better) | R "the wobble line is exactly 2 × √(a + b)" |
| Count: also ≥ 10% (10,000→10,500 Same; →11,000 Better) | R "a real change must also be at least 10%" |
| Rate: ≥ 30 in each denominator | R "each period needs at least 30 in the denominator" |
| Rate: ≥ 5 expected of the rarer outcome (orders, for conversion) | R "…orders, for conversion" |
| Rate: ≥ 5 expected of the rarer outcome (failures, for delivery success) | R "…failures, for delivery success" |
| Rate: z ≥ 2 **and** ≥ 10% relative | R "the relative change must be at least 10%, even when z ≥ 2" |
| Median time: ≥ 10 orders each; singular/plural reason | R "needs at least 10 orders in each period…" |
| Median time: ≥ 10 minutes | R "must move at least 10 minutes" |
| Median time: ≥ 20% | R "must move at least 20%" |
| Average money: ≥ 10% and ≥ TSh 1,000; ≥ 10 orders | R "average money" block (4 tests) |
| Money total: ≥ 15%; ≥ 10 orders | R "money totals" block (3 tests) |

### Lower is better

| Rule | Test |
|---|---|
| Time to confirm: up is Worse, down is Better | R "§3.3: … 74 min …", R "W1: 22 min against 34…"; V "time to confirm: 74 min against a typical 34 is Worse; 22 min is Better" |
| Failed deliveries (count) | R "a real fall is Worse when higher is better, and Better when lower is better"; V "failed deliveries: 10 → 30 is Worse…" |
| Cancellation rate | R "lower is better: cancellation rate 5% → 20% is Worse…" |
| The arrow follows the number, the colour follows the verdict | `direction` checked in each of the tests above |

### §3.1 coverage: a gap is never zero

| Rule | Test |
|---|---|
| **Untracked shows no number (null), never 0** | C "shows no number (a gap, not 0)…"; V "an untracked week shows no number and no verdict…" |
| A real zero in a covered week stays 0 | C "keeps a real zero in a covered week…" |
| The first tracked week is not compared with the untracked zero before it | V "the first tracked week is not compared with the untracked zero before it" |
| "Typical" ignores untracked zeros (29, not 14) | V "typical ignores untracked zeros" |
| A test window over a whole week is not tracked, not zero | C "a week wholly inside a window is not tracked…"; V "a week wholly inside a test window…" |
| A week before trading shows "not trading yet", not zero | V "a week before trading shows 'not trading yet', not zero" |
| Widening never crosses a gap (all 8 weeks covered) | V "never widens across a gap" |
| Plan timeline, website: not tracked → before clean counting → covered → partial | C "follows the plan's timeline for website weeks" |
| Plan timeline, orders: not trading yet → covered → partial | C "follows the plan's timeline for order weeks" |
| "Not trading yet" and "before clean counting" come from the settings | C "takes 'not trading yet' and 'before clean counting' from the settings passed in" |
| Trading start mid-week, in EAT (23:30 Sunday is still Sunday) | C "marks a week partial when trading starts mid-week, in EAT" |
| Future periods are never data | C "never reports a week that has not started…" |
| 13-month retention: expired, boundary week partial | C "marks weeks older than the 13-month retention as expired…" |
| Test windows: ≤ 3 h only a footnote; > 3 h partial; overlaps counted once; days too; website only | C "test windows (DQ3)" block (5 tests); V "a covered week with a short test window carries a footnote" |
| Possible tracking gap: detection, and withheld until confirmed | C "possible tracking gaps" block (2 tests); V "a possible tracking gap is withheld until confirmed" |
| Day cells in EAT; partial day label | C "covers finished days and marks today in progress, in EAT" |
| Every uncovered state gives a reason, not a verdict | C "gives every uncovered state a reason instead of a verdict" |

### Partial weeks get no verdict

| Rule | Test |
|---|---|
| The week in progress shows its number, with no verdict | V "the week in progress shows its number but is not judged" |
| Trading started mid-week: no verdict, and never used for typical or as "the week before" | V "a week where trading started mid-week is not judged, and is never used to judge others" |
| Before-clean-counting weeks are greyed and never judge you | V "weeks before clean counting stay visible but never judge you" |

### "Too early to tell" before there is enough history

| Rule | Test |
|---|---|
| First trading week: nothing to compare with (`noHistory`) | V "the first trading week has nothing to compare with" |
| Mon 11 Jan: 4–10 Jan judged against 28 Dec–3 Jan, with a New Year note | V "Mon 11 Jan: 4–10 Jan is judged…" |
| Weeks before trading carry no verdict | V "weeks before trading carry no verdict" |
| Small numbers: Too early, with the shortfall | V "small numbers are Too early with the shortfall" |

### §3.4 typical, and widening

| Rule | Test |
|---|---|
| Median of the 4 most recent covered weeks | V "§3.3: 46 against a typical 28…", "uses only the 4 most recent covered weeks" |
| 2–3 weeks: "typical (2 weeks)" note; 0–1: none, falls back to the week before | V "with 2 or 3 covered weeks…", "with 0 or 1 covered weeks…"; V "pickTypical needs at least 2 covered weeks" |
| Holiday weeks left out when ≥ 2 non-holiday weeks exist; kept otherwise | V "leaves holiday weeks out…", "keeps holiday weeks when fewer than 2…" |
| Typical day = same weekday (Saturdays against Saturdays) | V "compares a Saturday with Saturdays only", "is Too early on the first Saturday…" |
| Auto-widening to 4 weeks (counts) | V "one week too small to judge: the last 4 weeks against the 4 before" |
| Medians widen only with 4-week medians from the database | V "median times widen only with 4-week medians from the database"; R "adds periods… but never adds medians" |

### Calendar (D9) and holidays

| Rule | Test |
|---|---|
| Weeks start Monday; Sunday belongs to the week before | C "weeks start on Monday" |
| Day and week boundaries at midnight EAT, not UTC | C "days and weeks turn over at midnight EAT, not UTC" |
| Weeks across the new year | C "lists every week touching a range, across the new year" |
| Easter calculated exactly (2024–2027) | C "calculates Easter exactly…" |
| 11 fixed national holidays + Good Friday + Easter Monday | C "lists the 11 fixed-date holidays…" |
| Christmas and New Year notes; Zanzibar Revolution Day generic note | C "gives Christmas week a Christmas note…" |
| Eid and Maulid count only once confirmed | C "uses an Eid or Maulid date only once it is confirmed" |

### Dictionary entries (EN + SW)

| Rule | Test |
|---|---|
| Both dictionaries have exactly the library's verdicts, states, reasons, notes and holidays | I "en: has exactly…", "sw: has exactly…" |
| Glossary words used for the verdicts; "Not tracked" matches the existing word | I "uses the Part 8 glossary words for the verdicts" |
| Every one of the 31 reasons and 10 notes is produced by real library output | I "covers every reason key…", "covers every note key…" |
| No sentence leaves a `{placeholder}` unfilled; holiday names translated | I "en: no reason or note leaves a placeholder unfilled", "sw: …" |

## Checks run

All checks were run in this worktree on 21 Dec 2026, after merging `setup/granular-workspace-2026-12-09`.

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npx eslint src` | Pass: 0 errors. 3 older warnings in files this slice did not touch (`QuickAdvance.tsx`, `PdpAddBar.tsx`, `PhotoZoom.tsx`) |
| `npm test` | Pass: 123 files, 1,225 tests (93 of them new) |
| `npm run i18n:check` | Pass: 1,805 keys, EN and SW in sync |

Setup note: the merge brought in `@hugeicons` packages that were not installed in this copy, so
typecheck first failed in `AdminIcon.tsx`. Running `npm install` from the existing lock file added
the 2 packages. No tracked file changed.

No database, migration, screen, tracker, events route, Overview, chart or order page was touched. No push, no deploy.

## Decisions and points for review

1. **Kiswahili is pending native review.** All `adminProgress` Kiswahili is a proposal (flagged in
   `sw.ts` and in DEFINITIONS.md). The new terms not in the glossary need the closest look:
   "Kabla ya hesabu safi" (before clean counting), "Imehesabiwa" (counted), and the holiday names.
2. **Eid and Maulid dates.** The 2027 dates in `holidays.ts` are *expected* dates and stay unused
   until someone sets `confirmed: true` after the official announcement. The Eid al-Adha 2027 estimate
   (Sun 16 May) sits right on a week boundary, so it must be confirmed before use.
3. **Holiday rule in the first typical week.** On Mon 1 Feb 2027, 2 of the 4 clean weeks are holiday
   weeks (New Year; Zanzibar Revolution Day, 12 Jan). By the §3.4 rule the first typical week will read
   "typical (2 weeks)", not 4. This follows the plan as written. Change it only if the Owner prefers
   otherwise.
4. **Choices where the plan was silent** (all in DEFINITIONS.md):
   - **Test windows on days** use the same 3-hour limit as weeks.
   - **Holiday days** are left out of the typical day by the same rule as weeks.
   - **Precedence:** a week that is both "before clean counting" and partial shows **before clean
     counting**.
   - **Typical for a rate** is the median rate with the median denominator, so it counts as one
     representative week in the significance test.
   - **Widening** happens only when the single-week headline is "Too early" for lack of data, not when
     there is simply no history.
5. **For S2.** S2 must return, for each week and metric, the sample size the rules need: the
   denominator for rates and the order count for times and money. For median times it must also
   return 4-week medians, if those should widen. A covered week with no sample is treated as a bug and
   throws, rather than silently counting as zero.
