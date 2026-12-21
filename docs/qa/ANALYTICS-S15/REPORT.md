# S15 Funnel split, where visitors leave, abandoned checkouts

**Built and checked locally. Every gate passed: the browser check passed 122 of 122 and the rollback rehearsal 10 of 10.** I first merged `setup/granular-workspace-2026-12-09` as asked; it merged cleanly (`2110feed`). S15 is commits `ddb4d807` to `5271ef1a`, plus this report. The migration ran **only on a throwaway local Supabase copy** (details under [Checks](#checks)). The live database, and the shared local one other workers use, were not touched. Nothing was pushed or deployed.

| Commit | What |
| --- | --- |
| `ddb4d807` | [Migration](../../../supabase/migrations/20261222110000_web_funnel_split.sql) `20261222110000_web_funnel_split.sql` |
| `877f80af` | [Database types](../../../src/lib/supabase/database.types.ts) regenerated from the local database (13 added lines: the new report only) |
| `e6ff0c6b` | [Reader](../../../src/lib/admin/analytics.ts), [rules](../../../src/lib/admin/funnel-split.ts), `?split=` in [journey.ts](../../../src/lib/admin/journey.ts), [unit tests](../../../src/lib/admin/funnel-split.test.ts) |
| `d7ebd854` | [Local database tests](../../../tests/db/28-web-funnel-split.test.ts) |
| `b18e64ac`, `21e6c6bd` | [Website Journey](../../../src/app/%28admin%29/admin/more/analytics/website-journey/page.tsx), [Split by control](../../../src/components/admin/overview/JourneyControls.tsx), [styles](../../../src/components/admin/overview/journey.module.css), EN/SW text, [browser check](check.mjs) and screenshots |
| `853e4ef8` | [Rollback rehearsal](rollback.sql) and [live rollback check](rollback-check.mjs) |
| `5271ef1a` | [DEFINITIONS.md](../../analytics/DEFINITIONS.md): the three new measures |

## What staff get

All on **Website Journey**, in and just below the **Purchase funnel** panel.

- **Split by.** A new section under the four funnel cards: *Buying steps by language* (the default), with a **Split by** dropdown for Source, Device, Language or Tagged link. Each group gets one row with its sessions and the four steps: product view, added to cart, checkout started, order placed. Each step shows its count and, when there is enough data, the percentage that got there from the step before. The rows always **add up exactly to the funnel cards above**. Groups with fewer than 30 sessions are combined in a dashed **Other** row, which says what it holds (for example *Includes Tablet*). Choosing a split takes effect at once, with no Apply button. The address records it (`?split=device`). Applying filters and *Clear filters* keep it (checked in the browser), and the date-range picker passes it on through the same link builder (unit-tested; not clicked in the browser check). [English, desktop](split-language-en-1440.jpg) · [by device, with Other](split-device-en-1440.jpg) · [Kiswahili, phone](sw-390-split.jpg)
- **Weakest step.** When one group does clearly worse at a step than all other sessions, that step is marked **▼ Weakest step** in amber. "Clearly" means beyond normal ups and downs, by the same rule the Progress page uses. This is the plan's own example: in the check, Kiswahili visitors added to cart about as often as English ones (31% vs 35%) but fewer went on to checkout (50% vs 73%), so only Kiswahili's checkout step is marked.
- **Where visitors leave.** A new panel listing the last page of each session that ended without an order: Home, Shop, Product pages (all as one), Cart, Checkout, Contact, Track order. Each has a count and, with enough data, its share. [English](en-1440-leave.jpg) · [Kiswahili, phone](sw-390-leave.jpg)
- **Started checkout but did not send.** A new panel counting sessions that put something in the cart, opened checkout and sent no order. It shows a first *All sessions* row, then one row per group of the same split, with how many opened checkout and the share that did not send. It notes that nobody can be contacted, because nothing personal is kept until an order is sent. **The reasons why checkout was refused are left out, because S0e (checkout-blocked reasons) was not built.** DEFINITIONS.md says so too.

## Small numbers, shown honestly

Counts are always shown. A **percentage** appears only under the plan's rule for a rate (§3.2), the same one as the S14 tagged-link rows and the Progress library (`RULES.rate`):

- at least **30** at the step before (for product views, 30 sessions), and
- at least **5** that went on **and** 5 that did not.

Otherwise the plan's grey outline circle appears, meaning **Too early to tell** (*Bado ni mapema kusema*). Screen readers hear those words, and a legend under the rows explains the circle. Each panel's short introduction states the rule in plain words.

| From the browser check (today's synthetic visits) | Shown |
| --- | --- |
| English, order placed: 49 of 68 checkouts | **72.1%** |
| Kiswahili, order placed: 14 of 22 checkouts (under 30) | 14 ○ (no percentage) |
| Kiswahili, checkout: 22 of 44 adds, clearly below English's 68 of 93 | **50%** and **▼ Weakest step** |
| Other (tablets, 16 sessions) | counts only, ○ on every step |
| Where visitors leave: Contact, 3 of 524 | 3 ○ *Too early to tell* (fewer than 5) |
| Where visitors leave: Cart, 7 of 524 | 7 · **1.3%** |
| Did not send, all sessions: 32 of 99 | **32.3%** |
| Did not send, Kiswahili: 8 of 22 | 8 ○ *Too early to tell* |

Two more guards: a step is never called weakest unless its own percentage is shown, and the mixed *Other* row is never marked.

## Database change

The [migration](../../../supabase/migrations/20261222110000_web_funnel_split.sql) is **additive and read-only**. It changes no table, event, ingestion or existing report. Its timestamp, `20261222110000`, comes after the two other workers' `20261222090000+` and `20261222100000+`.

- **`jojo_private.web_funnel_sessions(...)`** (private, no one can call it directly): one row per session with its first-touch source, device, language and tagged link, which funnel steps it reached, whether it opened checkout with a cart and ordered, and its last page. The four funnel steps use **the existing funnel's strict-order rule, copied word for word**. The existing `jojo_analytics_funnel` is left untouched.
- **`public.jojo_analytics_funnel_by(p_from, p_to, p_dimension, …same filters)`**: `p_dimension` is `source`, `device`, `locale` or `campaign`, as named in plan F13. It returns `groups` (30 or more sessions, largest first), `other` (the rest, with `members`, or null), `exits`, and for every group `checkout_with_cart` and `abandoned` (plan F15). Untagged sessions form the `untagged` group in the campaign split. Any other dimension is refused with a clear error.
- **S0a, S0b and S0c are respected.** Both functions read the shared `jojo_private.web_cohort`, so excluded test windows (S0b) drop out and the tagged-link filter (S0c) applies exactly as in every other report. Staff devices and automated browsers (S0a) are refused by the tracker and never reach the database. Access is the same as the other reports: active staff only, checked inside the database (`web_context`). Order staff get the same counts, since nothing here involves money.
- **The app's reader** rejects any reply whose shape it does not expect, including a group value the chosen split cannot produce. In that case, or if the database lacks this migration, the three new parts show *Data unavailable · Try again* and never zeros.

## Checks

**Where the database work ran.** I ran `scripts/dev/Use-LocalSupabase.ps1` first, so this terminal held no live (hosted) keys. The shared local database (port 54321) is used by other workers, and the database suite refuses to run without a fresh reset, which would have wiped their data. So, as S0b and S7 did, I ran the reset, the database suite, type generation, the build and the browser checks on a **throwaway local copy named `jojo-s15`** (loopback ports 63320–63329 only). Only the temporary runner's project name, ports, network and paths differed. It lives in the git-ignored `tmp/s15run/`. The committed tests, migrations and app ran unchanged. Afterwards the shared database still had no S15 function (checked), and the throwaway stack and its network were stopped and removed from Docker's running containers.

| Gate | Result |
| --- | --- |
| Fresh reset, every migration in order | **Done twice** (first start, then `db reset`). **38 of 38** applied in filename order, `20260909090000` → `20261222110000`. History lists all 38. |
| Types from the **local** database | `supabase gen types typescript --local --schema public` against `jojo-s15`, kept in the file's existing format. Only the new report was added. A final re-check after the rollback rehearsal matched. (`npm run db:types` reads the hosted project, so it was not used.) |
| `npm run typecheck` | Passed |
| `npm run lint` | 0 errors. The 12 warnings are the same older files as in S7 and S14. The S15 files lint clean. |
| `npm run i18n:check` | Passed, 2,201 keys, English and Kiswahili in sync |
| `npm test` | **1,460 passed** in 142 files, including 11 new S15 tests |
| Local database tests (`test:db:local`, on `jojo-s15`) | **381 passed**, 4 skipped (the usual three external Sheets checks and the deferred checkout check). Includes all **7 new S15 tests**. |
| `npm run schema:check` | Passed, 38 migrations, 721 statements |
| `npm run build` | Passed, 227 static pages, built against the local database |

**The new database tests** ([28-web-funnel-split.test.ts](../../../tests/db/28-web-funnel-split.test.ts)) use 108 synthetic sessions on a day of their own, through the real API, staff check and app reader:

- **Split totals equal the existing funnel**, for all 4 splits × 7 filter settings (none, device, two sources, tagged link, category, zone): 28 comparisons. Group sessions also equal the overview's sessions. The fixture includes awkward cases: adds without a product page, an add before the view, and a second checkout after an order.
- **Small groups → Other**: a group of exactly **30** stays its own row; **29** goes to Other and is named. Source splits two small groups into Other in the right order, and tagged links put *untagged* first.
- **Exits** are each session without an order, once, by last page. **F15** counts shop-grid adds and ignores a re-opened checkout after an order.
- **Exclusion window (S0b)**: two visits inside a test window count nowhere, and they return when the window is removed (rehearsed in a rolled-back transaction).
- **Access**: anonymous and non-staff callers are refused. An unknown split (`landing`, `category`, `Device`, empty) or an empty range is rejected. The private helper is closed to every API role. The existing funnel's numbers and its old call are unchanged.

## Browser check and screenshots

[check.mjs](check.mjs) ran in Chromium against the built app and the throwaway local database. Signed in as the throwaway local Owner, it read the page as a screen reader would. Every claim is an assertion, and [results.json](results.json) keeps the numbers. Final run: **122 passed, 0 failed, no page errors.**

1. **Today's data.** The script added **591 synthetic visits** (1,318 events, 67 orders on one zone) across languages, devices, sources and two tagged links. It also included shop-grid adds, visitors who left from the cart and Track-order visits. Every expected number was worked out **inside the script from the visit list**, independently of the SQL. At the end it deleted every one: **0 test visits, orders or zones remained**. A fresh database has never tracked a visit, so the script also marked tracking as started three days earlier and removed that mark again.
2. **Language split (default).** English 391 and Kiswahili 200 sessions. Each row's four steps match. **Both rows add up exactly to the funnel cards** (405 · 137 · 90 · 63). Only Kiswahili's checkout step is marked weakest, Kiswahili's order step shows ○ with no percentage, and English's shows 72.1%.
3. **Where visitors leave and did not send.** Every page's count and share (or *Too early to tell*) match. *All sessions*: 32 of 99 did not send, 32.3%. The panel shows *Split by: Language*.
4. **Device split.** Choosing *Device* wrote `?split=device` without moving the page. Mobile 489 and desktop 86 get rows. **Tablet (16 sessions) appears under Other**, with *Includes Tablet* and only circles. The rows again add up to the funnel cards, and the checkout panel followed the split.
5. **Address and filters.** *Device = Mobile* + Apply kept `?split=device` and left only the mobile row. *Clear filters* kept the split. `?split=Asha 0712` fell back to language.
6. **Layout**, at 390, 1440 and 2560 px in English and Kiswahili:

| Measured at all six sizes | Worst result |
| --- | --- |
| No sideways scrolling | 0 px |
| Every dropdown's longest option fits when chosen (8 dropdowns, including Split by) | Yes, every size |
| **Open** Split by list: all 4 choices on screen, on top, words not clipped | Yes, every size |
| Split heading level with the Split by box (wide screens; on phones they stack) | 0.5 px |
| Each count level with its percentage or ○ | 1.2 px |
| Header columns over the step columns (wide screens; phones label each step instead) | 0 px |
| Row name level with its number (exits, checkouts) | 0.5 px |
| ○ level with *Too early to tell*; legend marks level with the first line of their words | 0.4 px |
| Text cut off; rows hidden behind an inner scroll | None; none |
| Smallest text / lowest contrast | 12 px / 5.6 : 1 |

On a phone each group becomes a card: its name and sessions on top, then the four steps two by two, each with its own label. I checked every picture by eye as well. That is how I found a flaw no number caught: in the legend, when the weakest-step note wrapped onto two lines, the ▼ sat between the lines. It now sits level with the first line, and the check now measures this (0.4 px).

| | 390 px | 1440 px | 2560 px |
| --- | --- | --- | --- |
| English | [Split](en-390-split.jpg) · [Leave + checkout](en-390-leave.jpg) | [Split](en-1440-split.jpg) · [Leave + checkout](en-1440-leave.jpg) | [Split](en-2560-split.jpg) · [Leave + checkout](en-2560-leave.jpg) |
| Kiswahili | [Split](sw-390-split.jpg) · [Leave + checkout](sw-390-leave.jpg) | [Split](sw-1440-split.jpg) · [Leave + checkout](sw-1440-leave.jpg) | [Split](sw-2560-split.jpg) · [Leave + checkout](sw-2560-leave.jpg) |

Also: [by language, English 1440](split-language-en-1440.jpg) · [by device with Other](split-device-en-1440.jpg).

## Rollback

S15 adds two read-only functions and nothing else, so undoing it is two `drop function` statements. **No data is lost and nothing needs restoring.** I rehearsed it two ways on the throwaway stack:

1. **[rollback.sql](rollback.sql)**, inside a transaction that always rolls back: both functions disappeared. The existing funnel, the sources report, the shared cohort and context pieces and the exclusions table all remained. Rolling back restored both functions, and all 38 migrations stayed recorded.
2. **A real drop with the app running** ([rollback-check.mjs](rollback-check.mjs), [results](rollback-results.json), 10 of 10). With the functions gone, Website Journey still loaded, with its funnel cards, the Split by control and every other panel. **Only the three S15 parts said *Data unavailable · Try again*, never zeros** ([picture](rollback-en-1440.jpg)). Re-running the migration file brought them back, and the test visits were removed.

**For a real rollback:** restore the previous app first (it never calls these functions). Then the database owner runs the two drops from the top of [rollback.sql](rollback.sql) in a new migration, with `notify pgrst, 'reload schema'`, and regenerates the types.

## New Kiswahili strings (need native review)

There are 30 new strings, all in `journey` in [sw.ts](../../../src/lib/i18n/dictionaries/sw.ts), with the English beside them in [en.ts](../../../src/lib/i18n/dictionaries/en.ts). **G** = the plan's Part 8 glossary. **S** = matches the storefront's own word. **P** = my proposal. Like all analytics Kiswahili, they need the native reviewer (the CONTENT-08 reviewer) before release. The split's option names reuse existing words (*Chanzo, Kifaa, Lugha, Kiungo maalum*), as do the step names and *Bado ni mapema kusema*.

| Key | English | Kiswahili | |
| --- | --- | --- | --- |
| `splitBy` | Split by | Gawanya kwa | G |
| `splitTitles.source` | Buying steps by source | Hatua za ununuzi kwa chanzo | P |
| `splitTitles.device` | Buying steps by device | Hatua za ununuzi kwa kifaa | P |
| `splitTitles.locale` | Buying steps by language | Hatua za ununuzi kwa lugha | P |
| `splitTitles.campaign` | Buying steps by tagged link | Hatua za ununuzi kwa kiungo maalum | P |
| `splitHint` | The rows add up to the funnel above. Groups with fewer than {sessions} sessions are combined under Other. Each percentage is out of the step before … | Safu zinajumlika kuwa hatua za ununuzi zilizo juu. Makundi yenye vipindi chini ya {sessions} yanaunganishwa chini ya Mengineyo. Kila asilimia ni ya hatua iliyotangulia (kwa kuangalia bidhaa, ni ya vipindi vyote) na inahitaji angalau {sessions} hapo, na angalau {orders} vilivyoendelea na {orders} visivyoendelea. | P |
| `splitNone` | No group has {sessions} sessions yet, so they are all combined under Other. | Bado hakuna kundi lenye vipindi {sessions}, kwa hiyo yote yameunganishwa chini ya Mengineyo. | P |
| `otherGroups` | Other | Mengineyo | P |
| `includes` | Includes {groups} | Yanajumuisha {groups} | P |
| `sessionsOne` / `sessionsMany` | {count} session / sessions | Kipindi {count} / Vipindi {count} | P |
| `weakest` | Weakest step | Hatua dhaifu zaidi | G |
| `weakestHint` | Weakest step: lower than all other sessions, by more than normal ups and downs. | Hatua dhaifu zaidi: iko chini kuliko vipindi vingine vyote, zaidi ya mabadiliko ya kawaida. | P |
| `exits` | Where visitors leave | Mahali wageni wanapoondoka | G |
| `exitsHint` | The last page of each session that ended without an order. A share appears once … | Ukurasa wa mwisho wa kila kipindi kilichoisha bila agizo. Asilimia huonekana angalau vipindi {sessions} vikiwa vimeisha hivyo, na angalau {orders} kwenye ukurasa huo na {orders} kwingineko. | P |
| `noExits` | No session ended without an order in this period. | Hakuna kipindi kilichoisha bila agizo kwa muda huu. | P |
| `exitPages` | Home · Shop · Product pages · Cart · Checkout · Contact · Track order | Mwanzo · Duka · Kurasa za bidhaa · Kikapu · Malipo · Wasiliana · Fuatilia agizo | S (Mwanzo, Duka, Kikapu, Wasiliana, Fuatilia agizo); P (Kurasa za bidhaa, Malipo) |
| `abandoned` | Started checkout but did not send | Walianza malipo lakini hawakutuma agizo | G |
| `abandonedHint` | Sessions that added to the cart, then opened checkout, and sent no order … No name or phone number is kept until an order is sent, so these visitors cannot be contacted. | Vipindi vilivyoweka bidhaa kikapuni, kisha vikafungua malipo, bila kutuma agizo. … Hakuna jina wala namba ya simu inayohifadhiwa hadi agizo litumwe, kwa hiyo hatuwezi kuwasiliana na wageni hawa. | P |
| `allSessions` | All sessions | Vipindi vyote | P |
| `reachedCheckout` | Opened checkout with a cart | Walianza malipo wakiwa na bidhaa kikapuni | P |
| `notSent` | Did not send | Hawakutuma agizo | P |
| `noAbandoned` | No session opened checkout with a cart in this period. | Hakuna kipindi kilichoanza malipo kikiwa na bidhaa kikapuni kwa muda huu. | P |

The two long hints are shortened above; the full text is in the dictionaries.

## Decisions and limits

- **Not built: checkout-blocked reasons.** S0e was not built, so the checkout detail says how many did not send but not why. Once S0e records a reason, it could be shown in this panel. That would be a later slice.
- **The four splits in the brief.** Source, device, language and tagged link. The plan's F13 also lists *first page* and *category*. They are not in this slice, and the database refuses them for now, so adding them later is a small follow-up.
- **Language means the language the visit began in.** A visitor who switches language mid-visit counts under the first one. Language is the default split because the plan's W6 sketch uses it.
- **Checkout detail follows the plan's F15 rule, not the funnel's stricter one.** It counts every visit that added to the cart and then opened checkout, including adds from the shop grid without opening a product page. So it can be **higher** than *Checkout started* in the funnel, never lower. The panel says this in one sentence, and a database test checks it.
- **"Weakest" compares a group with all other sessions,** not with the overall figure, which includes the group itself. That is the fair two-group test, using the Progress page's rule.
- **Where visitors leave is not split by group.** The page's filters already narrow it (for example *Device = Mobile*).
- **Small shared changes:**
  - The date-range picker's `filters` now also carries the split, so changing the range keeps it. Overview, which passes no filters, is unchanged.
  - `journeyHref` writes `?split=` only for a non-default choice.
  - I added `data-step`, `data-group` and `data-path` labels to the funnel markup, which give checks a stable hook; they change nothing visible.
  - While building, I noticed the shared `CountLabel` prints 1,000 as "1000". I did not use it here and did not change it for other screens.
- **Release order.** The migration must reach the live database (a Lead step, with the Owner's approval) before or with this app version. Until then the three new parts show *Data unavailable · Try again*, and the rest of the page works (rehearsed above).
- **Not in this slice:** week-on-week ▲/▼ markers on the split rows. Those need a period comparison under the Progress rules.
- **Housekeeping.** The throwaway `jojo-s15` stack and its network were stopped. `supabase stop` keeps the stack's data in a Docker volume named for `jojo-s15`; it holds no test visits. The temporary runner stays in git-ignored `tmp/` for the next slice to reuse. No live database, push or deployment was involved.
