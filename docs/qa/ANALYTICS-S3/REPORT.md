# ANALYTICS S3: Progress page v1: QA report

*21 December 2026 · Slice S3 of [docs/design/analytics/PLAN.md](../../design/analytics/PLAN.md) · local only, no push, no deploy*

## Summary

The Owner can now open **Progress** (`/admin/more/analytics/progress`) and see, week by week,
whether the shop is doing better or worse. Each measure appears next to the week before and the
typical week, with a plain verdict (**Better / Same / Worse / Too early to tell**) and a
one-sentence reason from the S1 library. It is honest about gaps:

- Weeks with no data are **hatched** and named ("Not tracked", "Not trading yet"), never zero.
- Weeks recorded **before clean counting** are greyed.
- Until **Mon 11 Jan 2027** every verdict reads "Too early".
- **Order staff see no money rows at all.**

All gates pass. The screenshots were taken against the **local** Supabase only.

## What the page shows

From top to bottom (plan wireframes W1 desktop, W2 phone):

1. **Header and week navigator.** "← Reports" (Owner/Manager) or "← More" (order staff), the title,
   one sentence on what "typical" means, and ◀ *Week of 14 Dec* ▶ (14–20 Dec 2026). It opens on the
   **last finished week**, as the plan asks ("every Monday you see last week"). The arrows and any
   week in the strip move through the 13 loaded weeks. Each week has its own address (`?week=2026-12-14`).
2. **Verdict notice.** Before 11 Jan 2027 a blue note says *"Too early: verdicts start on 11 Jan 2027,
   once two clean weeks can be compared."*
3. **Weeks strip.** 13 weeks × 2 rows (Orders, Website):
   - **blue** = counted;
   - **blue stripes** = partial (the week in progress, or counting started mid-week);
   - **grey hatching** = no data (not tracked / not trading yet / older records gone);
   - **solid grey** = before clean counting;
   - **amber outline** = possible tracking gap.

   The selected week has a dark ring, and a purple dot marks holiday weeks. A legend follows, then
   two **meters** (the shared `Rail`): "Clean weeks so far: 3 of 4 for a typical week".
4. **Weekly scorecard.** Six headline rows: completed orders, product sales (or orders placed for
   order staff), visits, conversion, time to confirm, delivered first time. Below them,
   **"Show all 19 measures"** opens the rest grouped as Sales · Orders · Website · Customers ·
   Service · Stock. Order staff see "Show all 15 measures", because the 4 money rows don't exist for them.
   - Desktop columns: Verdict · Measure · This week · Week before · Typical · Why.
   - A typical value built from fewer than 4 weeks says "from 2 weeks" underneath.
   - On phones each row stacks: name and number, verdict, "Week before … Typical …", then the reason.
5. **Row panel** (tap or click any row): the verdict *against the typical week* and *against the
   week before*, each with its reason. Below them come the S1 notes (holiday weeks, typical from only
   2 weeks, test windows) and a **13-week line**.
6. **Footnote:** "Demo orders are never counted here."
7. **Nothing counted yet:** a calm "Nothing to judge yet" card explains when numbers start.
8. **Data unavailable:** "Data unavailable · Try again". A failed or inconsistent read is never shown
   as an empty or zero scorecard.

**How to reach it.** It is linked from the Analytics area: the **Reports** page header ("Progress →"
beside "Website Journey →") and the **Website Journey** header. A **Progress** tile on **More**
gives every staff role a way in, since order staff have no Reports page. On phones the top bar
reads "Progress".

## The honesty rules, and how each was checked

The rules live in one pure, unit-tested model,
[scorecard-model.ts](../../../src/components/admin/progress/scorecard-model.ts), and are proved by
[scorecard-model.test.ts](../../../src/components/admin/progress/scorecard-model.test.ts) (16 tests).

| Rule | How it works | Unit test | Seen in screenshots |
|---|---|---|---|
| **Untracked weeks are hatched and labelled, never zero** | A week with no data has no number at all. The cell, the strip and the 13-week line show a hatched swatch or band with its name. No point is ever drawn for it, so nothing sits on the zero line | "an untracked week has no number in the row or the trend line"; "weeks before trading say 'not trading yet', with no number" | `*-not-tracked`, `*-rows-open` (Visits line) |
| **A counted zero stays a zero** | Only covered weeks show 0 | "a counted zero stays a zero" | Completed orders = 0 on covered weeks |
| **Weeks before clean counting are greyed** | S2 withholds website numbers until clean counting starts, so staff and test visits can't leak in. When tracking *was* running, the page names the week **"Before clean counting"** in grey instead of "not tracked" | "greys weeks before clean counting, and keeps weeks before tracking as not tracked"; "the clean-counting week itself is partial, not greyed" | 14 Dec website cell, Visits/Conversion rows |
| **The reason names the real tracking start** | S2 dates website weeks from clean counting. For weeks before tracking, the page says "Website tracking began on 19 Dec 2026" | asserted in the untracked-week test | `*-not-tracked` |
| **"Too early" before Mon 11 Jan 2027** | While the shop's date is before 11 Jan 2027, any Better/Same/Worse is held back as "Too early" with the reason "verdicts start on 11 Jan 2027". Its "against typical" and "against the week before" comparisons are held back too. Genuine "too few" reasons are kept | "holds back a real verdict until the first verdict day"; "no verdict anywhere on the page reads Better, Same or Worse before then"; "shows the real verdict from Mon 11 Jan"; "keeps a genuine 'too few' reason" | the notice and every badge |
| **Order staff see no money rows** | Two locks. The database sends money only to Owner/Manager (S2), **and** the model drops money rows unless the role may see money, even if a payload carried it | "order staff get no money rows at all…"; "never shows money to order staff even if a payload carried it"; "the Owner and Manager see every money row" | All 12 order-staff shots: **0 contain "TZS" or any money word**, including the fully expanded list (checked by script, see below) |
| **Gross profit with too few cost prices is withheld** | Shows "Add cost prices to see profit", never TZS 0 | "gross profit with too few cost prices is withheld, never zero" | — |
| **Partial weeks get no verdict** | The week in progress shows its number with "Not finished yet" | S1 tests | 21 Dec (striped) |
| **The page opens on the last finished week** | Any date in a loaded week works. Anything else falls back safely | "choosing the week" (3 tests) | the default shots |

**Two small fixes to my own S1 library**, both found while building this page:

- **`isShopDate("2026-13-45")` crashed** instead of returning false. A bad `?week=` value could have
  broken the page. It is fixed, with a test.
- **The "too few" reason quoted the smaller of the two weeks**, so "Time to confirm 13.6 h" read
  "Only **0** orders" (the week before had 0). It now quotes this week's own count when this week is
  the short one ("Only 3 orders"), and otherwise the comparison week's. There is a new test, and the
  existing §3.2 tests are unchanged.

## Screenshots

All taken with Playwright, **signed in through the real sign-in form** as the disposable local
Owner (`proof.owner@example.test`) and a new disposable local **order-staff** account
(`proof.staff@example.test`, created by [seed-order-staff.mjs](seed-order-staff.mjs)). The server was
a production build (`next start`) against `127.0.0.1:54321`, with motion reduced so nothing was
caught mid-animation. Script: [capture.mjs](capture.mjs).

**"Too early" state.** I temporarily set trading from 30 Nov and clean counting from 21 Dec, so real
covered weeks exist (see the next section). The 7 real storefront test orders appear. Demo orders
never do.

| | English | Kiswahili |
|---|---|---|
| Owner · 390 | [early-owner-en-390](early-owner-en-390.jpg) | [early-owner-sw-390](early-owner-sw-390.jpg) |
| Owner · 1440 | [early-owner-en-1440](early-owner-en-1440.jpg) | [early-owner-sw-1440](early-owner-sw-1440.jpg) |
| Owner · 2560 | [early-owner-en-2560](early-owner-en-2560.jpg) | [early-owner-sw-2560](early-owner-sw-2560.jpg) |
| Order staff · 390 | [early-staff-en-390](early-staff-en-390.jpg) | [early-staff-sw-390](early-staff-sw-390.jpg) |
| Order staff · 1440 | [early-staff-en-1440](early-staff-en-1440.jpg) | [early-staff-sw-1440](early-staff-sw-1440.jpg) |
| Order staff · 2560 | [early-staff-en-2560](early-staff-en-2560.jpg) | [early-staff-sw-2560](early-staff-sw-2560.jpg) |
| Rows opened, with 13-week lines · Owner 1440 | [early-owner-en-1440-rows-open](early-owner-en-1440-rows-open.jpg) | [early-owner-sw-1440-rows-open](early-owner-sw-1440-rows-open.jpg) |
| Rows opened · Owner 390 | [early-owner-en-390-rows-open](early-owner-en-390-rows-open.jpg) | [early-owner-sw-390-rows-open](early-owner-sw-390-rows-open.jpg) |
| All 19 measures · Owner 1440 | [early-owner-en-1440-all](early-owner-en-1440-all.jpg) | [early-owner-sw-1440-all](early-owner-sw-1440-all.jpg) |
| All 15 measures (no money) · order staff 390 | [early-staff-en-390-all](early-staff-en-390-all.jpg) | [early-staff-sw-390-all](early-staff-sw-390-all.jpg) |
| **Not-tracked week** (23 Nov) · Owner 1440 | [early-owner-en-1440-not-tracked](early-owner-en-1440-not-tracked.jpg) | [early-owner-sw-1440-not-tracked](early-owner-sw-1440-not-tracked.jpg) |
| **Not-tracked week** · order staff 390 | [early-staff-en-390-not-tracked](early-staff-en-390-not-tracked.jpg) | [early-staff-sw-390-not-tracked](early-staff-sw-390-not-tracked.jpg) |

**Untouched local data** (both dates empty, as they really are). Nothing is counted yet: hatched
and greyed weeks, plus the "Nothing to judge yet" card.
[empty-owner-en-1440](empty-owner-en-1440.jpg) · [empty-staff-sw-390](empty-staff-sw-390.jpg)

**What the script checked on every shot** ([early-results.json](early-results.json),
[empty-results.json](empty-results.json)):

- 26 shots in total.
- **0** with sideways overflow.
- **0** browser console errors.
- **0** order-staff pages containing "TZS" or a money word (product sales, revenue, gross profit,
  average order; EN or SW).
- Every Owner page shows its money rows.

**What I checked by eye:**

- Badges keep the icon and text vertically centred.
- Numbers are right-aligned in tabular figures, and the desktop columns line up under their headings.
- Row panels align with the Measure column.
- In the strip, the "Orders"/"Website" labels are centred on their rows. On phones the dates shorten
  to day numbers so nothing is cut off.
- At 2560 the content stays at its centred maximum width.
- In the 13-week lines, points sit on the shared chart scale. Real zeros sit on the zero line, and
  untracked weeks are hatched bands with no point.

## Checks

Run on the final code, after merging `setup/granular-workspace-2026-12-09`.

| Gate | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass: 0 errors. 12 warnings, all in older files this slice did not touch (QA scripts, `QuickAdvance.tsx`, `PdpAddBar.tsx`, `PhotoZoom.tsx`) |
| `npm run i18n:check` | Pass: 1,931 keys, EN and SW in sync |
| `npm test` | Pass: 132 files, 1,294 tests (16 new for the scorecard model, 1 new S1 test, 1 extra S1 assertion) |
| `npm run build` | Pass, built against the local stack. The route `/admin/more/analytics/progress` is 7.5 kB |

**Reuse.**

- The shared `RollingNumber` (every figure), `Rail` meters (clean-week history), chart scale and point
  geometry (`charts/geometry`), chart motion and reduced-motion handling (`charts/motion`) and the
  chart date format (`charts/period`).
- `AnimatedList` for the rows, and `AdminIcon` / Hugeicons, with one new glyph: `progress`, a line
  chart. The kit's "every glyph is distinct" test still passes.
- Money goes through `formatTsh`, which uses the shared `CURRENCY_LABEL` ("TZS").
- The page frame and container sizes come from the Overview.

**Why not `DailyBars` or `KpiMiniLine` as they stand.** Both are wired to the Overview's daily
orders/revenue/profit series. They draw a missing value as a "×" **on the zero line** labelled
"Cost missing". For this page that would make an untracked week look like zero, which breaks the
rule. Changing them would have meant reworking a shared component that other screens rely on. So
the 13-week line is a small component built **from the same shared scale, geometry and motion**:
its markers land where the Overview's would, and only the gap drawing differs (a hatched band).

## Local database: what I touched

Local stack only (`127.0.0.1:54321`). **The live database was not contacted.**

1. **The local database was missing the four 21 Dec migrations**, including S2's
   `progress_scorecard`, so the page could not read anything. I applied exactly those four files to
   the local container, in order, stopping on any error: delivery and audit, stock-receipt attempts,
   S0b test-window exclusions, S2 progress.

   The local history was also out of step: the two 20 Dec migrations had been applied earlier by hand
   but not recorded. I recorded all six with `supabase migration repair --local`. The history now
   matches what is really in the database, so the next `migration up` won't fail.
2. **I created one disposable order-staff login** (`proof.staff@example.test`) with
   [seed-order-staff.mjs](seed-order-staff.mjs). It refuses to run against anything but the loopback
   address.
3. **I temporarily set the two Progress dates** (trading from 30 Nov, clean counting from 21 Dec) for
   the "Too early" screenshots. **Both are restored to empty**, as I found them (checked after the update).
4. The background server on port 3017 was stopped at the end.

## Kiswahili pending native review

Everything below is a proposal from the plan's Part 8 glossary, for the same native reviewer as
CONTENT-08. It is flagged in [sw.ts](../../../src/lib/i18n/dictionaries/sw.ts) and in
[DEFINITIONS.md](../../analytics/DEFINITIONS.md#progress-verdicts).

**1. S1 verdict reasons, kept in their existing keys** (`adminProgress.*`, unchanged by this slice):

- `verdicts`: better, same, worse, tooEarly ("Imeimarika · Kama kawaida · Imedorora · Bado ni mapema kusema").
- `states`: covered, partial, partialDay, untracked, notTrading, beforeClean, expired, possibleGap.
- `reasons` (31): aboveTypical, belowTypical, withinTypical, abovePrevious, belowPrevious,
  withinPrevious, aboveSameDay, belowSameDay, withinSameDay, aboveFourWeeks, belowFourWeeks,
  withinFourWeeks, tooFewCount, tooFewBase, tooFewEvents, tooFewOrdersOne, tooFewOrdersMany,
  noHistory, notTracked, notTrackedYet, excludedWindow, notStarted, expired, notTrading,
  notTradingYet, beforeClean, partialStart, partialRetention, inProgress, partialExcluded, possibleGap.
- `notes` (10) and `holidays` (16).

The reasons visible in today's screenshots, which deserve the first look:

| Key | Kiswahili on screen |
|---|---|
| `reasons.tooFewCount` | Idadi ni {count} tu. Inahitajika angalau {needed} ili kuamua. |
| `reasons.tooFewOrdersMany` | Maagizo {count} tu. Yanahitajika angalau {needed} ili kuamua. |
| `reasons.tooFewBase` | Kiwango hiki kinatokana na {count} tu. Kila wiki inahitaji angalau {needed} ili kuamua. |
| `reasons.beforeClean` | Kabla ya hesabu safi: ziara za wafanyakazi na majaribio huenda zimechanganyika, kwa hiyo haitolewi uamuzi. |
| `reasons.notTracked` | Haikufuatiliwa. Ufuatiliaji wa tovuti ulianza {date}. |
| `reasons.notTrading` / `notTradingYet` | Biashara bado haijaanza. Maagizo yanahesabiwa kuanzia {date}. / …yatahesabiwa kuanzia siku ya kwanza ya biashara halisi. |
| `reasons.inProgress` | Bado haijaisha, kwa hiyo haitolewi uamuzi. |
| `notes.typicalShortWeeks` | Wiki ya kawaida inatokana na wiki {count} tu hadi sasa, kwa hiyo isome kwa tahadhari. |
| `notes.holidayBefore` | Kipindi cha kulinganisha kina sikukuu ya umma: {holiday}. |

**2. New in S3** (`adminProgress.page`, `.groups`, `.metrics`, and `admin.more.items.progress`):

| Key | Kiswahili |
|---|---|
| page.title / scorecard | Maendeleo / Kadi ya matokeo ya wiki |
| page.intro | Kila wiki inalinganishwa na wiki ya kabla yake na wiki yako ya kawaida (kiwango cha kati cha wiki 4 zilizopita zilizohesabiwa). |
| page.weekOf / previousWeek / nextWeek | Wiki inayoanza {date} / Wiki iliyotangulia / Wiki inayofuata |
| page.verdict / measure / thisWeek / weekBefore / typical / why | Uamuzi / Kipimo / Wiki hii / Wiki ya kabla yake / Kawaida / Kwa nini |
| page.noTypical / typicalFrom | Bado hakuna wiki ya kawaida / kutoka wiki {count} |
| page.showAll / showFewer | Onyesha vipimo vyote {count} / Onyesha vipimo vichache |
| page.againstTypical / againstPrevious | Ukilinganisha na wiki ya kawaida / Ukilinganisha na wiki ya kabla yake |
| page.trend / weeks / orders / website | Wiki {count} zilizopita / Wiki / Maagizo / Tovuti |
| page.counted / partial / noData / beforeClean / holiday | Imehesabiwa / Sehemu tu / Hakuna data: haikufuatiliwa au biashara bado haijaanza / Kabla ya hesabu safi / Wiki ya sikukuu |
| page.history / historyCount | Wiki safi hadi sasa / {count} kati ya 4 kwa wiki ya kawaida |
| page.firstVerdicts | Bado ni mapema: maamuzi yanaanza {date}, wiki mbili safi zikiweza kulinganishwa. |
| page.emptyTitle / emptyBody | Bado hakuna cha kuamua / Maagizo yanahesabiwa kuanzia tarehe ya kuanza biashara, na takwimu za tovuti baada ya hesabu safi kuwashwa. Hadi hapo kila wiki inaeleza kwa nini haihesabiwi. |
| page.demo | Maagizo ya majaribio hayahesabiwi hapa kamwe. |
| groups | Mauzo · Maagizo · Tovuti · Wateja · Huduma · Bidhaa |
| metrics | Mauzo ya bidhaa · Mapato yaliyokusanywa · Wastani wa agizo · Faida ghafi · Maagizo yaliyowekwa · Maagizo yaliyokamilika · Kiwango cha kughairi · Vipindi vya kutembelea · Asilimia ya walioagiza · Kiwango cha kuweka kikapuni · Waliokamilisha malipo · Utafutaji usio na matokeo · Wanunuzi wapya · Sehemu ya wanunuzi waliorejea · Muda wa kuthibitisha · Muda wa kufikisha · Imefika mara ya kwanza · Malalamiko kwa kila maagizo 100 · Siku za kuisha bidhaa, 20 bora |
| admin.more.items.progress | Maendeleo · "Je, duka linafanya vizuri zaidi au vibaya kuliko kawaida?" |

Where possible I reused words already in the shop: "Vipindi vya kutembelea", "Asilimia ya
walioagiza", "Utafutaji usio na matokeo", "Maagizo yaliyokamilika" and "Haikufuatiliwa" match the
existing screens. Durations reuse the Overview's "dk" / "saa".

**3. Added by the zero-count wording fix** (see the follow-up section below).

In the existing S1 keys (`adminProgress.reasons`):

| Key | Kiswahili |
|---|---|
| `tooFewCountNone` | Bado hakuna hata moja. Inahitajika angalau {needed} ili kuamua. |
| `tooFewBaseNone` | Bado hakuna cha kukokotoa kiwango hiki. Kila wiki inahitaji angalau {needed} ili kuamua. |
| `tooFewOrdersNone` | Bado hakuna agizo. Yanahitajika angalau {needed} ili kuamua. |

New per-measure sentences (`adminProgress.samples.<noun>.none / one / many`). Every rate sentence
ends "Kila wiki inahitaji angalau {needed} ili kuamua."; payments end "Yanahitajika angalau
{needed} ili kuamua.":

| Noun (used by) | none | one | many |
|---|---|---|---|
| `orders` (cancellation rate) | Bado hakuna agizo. | Agizo {count} tu. | Maagizo {count} tu. |
| `completedOrders` (returning buyers' share, issues per 100) | Bado hakuna agizo lililokamilika. | Agizo {count} tu lililokamilika. | Maagizo {count} tu yaliyokamilika. |
| `visits` (conversion) | Bado hakuna kipindi cha kutembelea. | Kipindi {count} tu cha kutembelea. | Vipindi {count} tu vya kutembelea. |
| `productVisits` (add-to-cart rate) | Bado hakuna kipindi kilichotazama bidhaa. | Kipindi {count} tu kilichotazama bidhaa. | Vipindi {count} tu vilivyotazama bidhaa. |
| `checkouts` (checkout completion) | Bado hakuna kipindi kilichoanza malipo. | Kipindi {count} tu kilichoanza malipo. | Vipindi {count} tu vilivyoanza malipo. |
| `searches` (searches with no results) | Bado hakuna utafutaji. | Utafutaji mara {count} tu. | Utafutaji mara {count} tu. |
| `deliveries` (delivered first time) | Bado hakuna agizo lililotumwa. | Agizo {count} tu lililotumwa. | Maagizo {count} tu yaliyotumwa. |
| `payments` (revenue collected) | Bado hakuna malipo. | Malipo {count} tu. | Malipo {count} tu. |

The reviewer should check the noun-class agreement in particular: agizo/maagizo (ji-ma),
kipindi/vipindi (ki-vi) and malipo (ma). "Utafutaji" is counted with "mara" because it has no plural.

## Follow-up: zero and one read as words

**The problem (on the live page).** A "too few" reason with a count of 0 read awkwardly:
"Only 0 orders…", "Only 0 so far…", "This rate rests on only 0…".

**The fix.**

- **S1 library** (any screen, no knowledge of the measure): a count of 0 now picks its own sentence.
  "None so far.", "No orders yet." and "Nothing to base this rate on yet." each keep their original
  second sentence. 1 already read correctly: "Only 1 order." used the existing singular key, and
  "Only 1 so far." has no noun to agree with.
- **Progress page** (knows the measure): when a week is short of what a measure is built on, the
  reason names it, as a whole sentence with none / one / many forms in both languages:
  - "No deliveries yet. / Only 1 delivery. / Only 5 deliveries. Each week needs at least 30 to judge it."
  - The same for visits, product views, checkouts, searches, orders and completed orders.
  - **Revenue** now says "payments": its sample is payments, so it used to say "orders" wrongly.
- **Audit of every other count in the Progress strings.** "typical from {count} weeks" and the
  "typical week" notes are never below 2. "{count} of 4 for a typical week" reads naturally at 0 on a
  meter. "Show all {count} measures" and "Last {count} weeks" are never small. The test-window
  duration is formatted as minutes. The "too few events" reason shows no count. None of these needed
  a change.

**Tests** (12 new or changed):

- S1 picks None / One / Many correctly for counts, rates and orders.
- The exact EN and SW sentences at 0, 1 and many.
- Every per-measure sentence fills completely at 0, 1 and 7 in both languages, never shows "0" at
  zero, and agrees in number.
- On an all-zero week no row or comparison says "only 0", in either language.

**Checks:**

| Gate | Result |
|---|---|
| Typecheck | Pass |
| ESLint | 0 errors; the same 3 old warnings in files this fix did not touch |
| Translation-key check | 1,981 keys in sync |
| Unit tests | 133 files, 1,306 tests pass |
| Build | Pass, against the local stack |

**Screenshots** (local Supabase only, the Owner signed in through the sign-in form, 1440 px). The
week of 7 Dec, a counted trading week with no orders, payments or deliveries, with "Show all" open:
[zero-owner-en-1440](zero-owner-en-1440.jpg) · [zero-owner-sw-1440](zero-owner-sw-1440.jpg).
The script found no "Only 0" (or Kiswahili "… 0 tu") anywhere on either page, no sideways overflow
and no browser errors ([zero-results.json](zero-results.json)).

As before, I set the two local Progress dates temporarily (trading from 30 Nov) and **restored both
to empty** afterwards. The live database was not touched.

**An alignment fault found in the Kiswahili screenshot, and fixed.** At 1440 px the Kiswahili badge
"Bado ni mapema kusema" was wider than the Verdict column, so it ran into the measure name. The
English badge is shorter, which is why S3's checks missed it.

- **The fix:** the Verdict column now has a width per language (Kiswahili wider), and the row panels
  follow it. The "Why" column's minimum shrank a little so everything still fits at 1440. This is a
  CSS-only change in [progress.module.css](../../../src/components/admin/progress/progress.module.css).
- **A new automatic check:** the capture script now measures every row for a badge touching the
  measure name. I re-shot the whole S3 set (24 images, Owner and order staff, EN/SW, 390/1440/2560)
  plus the two zero-state images, so all screenshots show the fix.
- **Result across all 26:** **0 badge overlaps**, 0 sideways overflow, 0 browser errors,
  0 "only 0" sentences, and 0 order-staff pages with money.

## Decisions, limits and next steps

- **No separate sidebar item.** The sidebar marks every link whose path matches the current address
  as active, so a "Progress" item under the existing "Reports" item would have lit both up. Progress
  is reached through the Analytics area (Reports and Website Journey headers) and the **More** tile,
  and the Reports item stays highlighted for Owner/Manager, which is correct. A sidebar entry needs a
  small change to the shared menu's matching logic first; that is a separate decision.
- **The 11 Jan 2027 date is fixed in code** (`FIRST_VERDICT_DAY`), as you asked. If clean counting
  slips, the plan says every date moves back. S1 already keeps verdicts at "Too early" until there
  is enough clean history, so a later start stays honest. The date itself would need editing if the
  Owner wants the notice to name a later day.
- **Seen in screenshots versus tested only.** On the local data every verdict is "Too early" for its
  own reason (too few orders). A real Better/Same/Worse being *held back* by the 11 Jan rule, and
  shown from 11 Jan, is proved by unit tests, not screenshots. The local shop has no real completed
  orders to produce one.
- **Not checked:** widths other than 390/1440/2560 (the brief's set; AGENTS.md also lists
  430/768/1024/1920/3440), real touch devices, screen readers, and motion with reduced motion
  switched off. The 13-week lines come with a hidden table for screen readers, and the rows use
  native disclosure (keyboard: Tab, then Enter or Space), but neither was tested with real assistive
  technology.
- **Out of scope here:** goals (S9) and "What changed" (S10) are simply absent, with no placeholders.
  The Overview "This week" card is S4.
- **Next useful step:** a native Kiswahili review of the strings above, then S4 (the Overview card)
  can reuse `buildScorecard` and the verdict badge as they are.
