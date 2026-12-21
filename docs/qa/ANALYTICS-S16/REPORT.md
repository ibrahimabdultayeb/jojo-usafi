# S16 Product opportunities

**Built and checked locally. Every gate passed: the browser check passed 167 of 167 for the Owner and order staff, and the live rollback rehearsal 8 of 8.** I first merged `setup/granular-workspace-2026-12-09`. It was a clean fast-forward (`36b33f2b`) with no conflicts and nothing needing a product decision. S16 is commits `5f34edb3` to `7cd1054d`, plus this report. Everything ran on a throwaway local Supabase copy (see [Checks](#checks)). The live database and the shared local one were not touched, and nothing was pushed or deployed.

| Commit | What |
| --- | --- |
| `5f34edb3` | [Migration](../../../supabase/migrations/20261222150000_product_opportunities.sql) `20261222150000_product_opportunities.sql` (first committed as `20261222121600`; renumbered before release, see [Renumbered](#renumbered-before-release)) |
| `f9756ee7` | [Database types](../../../src/lib/supabase/database.types.ts) regenerated from the local database (12 added lines: the new report only) |
| `c07e1ad1` | [Reader](../../../src/lib/admin/analytics.ts), [the three rules](../../../src/lib/admin/product-opportunities.ts), [unit tests](../../../src/lib/admin/product-opportunities.test.ts) |
| `ed7cbecb` | [Local database tests](../../../tests/db/29-product-opportunities.test.ts) |
| `1605fc44`, `33b2d06c`, `8f4d5b99` | [Website Journey](../../../src/app/%28admin%29/admin/more/analytics/website-journey/page.tsx), [tabs](../../../src/components/admin/overview/ProductTabs.tsx), [styles](../../../src/components/admin/overview/journey.module.css), EN/SW text, [browser check](check.mjs) and screenshots |
| `418a1408` | [Rollback rehearsal](rollback.sql) and [live rollback check](rollback-check.mjs) |
| `7cd1054d` | [DEFINITIONS.md](../../analytics/DEFINITIONS.md) |

## What staff get

The **Products** panel on Website Journey now has two tabs, switched with the admin's rubber segment:

- **Top products** is the existing three rankings, unchanged and still the default.
- **Opportunities** shows a small count of flagged products. Under one short sentence ("Products that draw interest but don't sell.") it lists only the products that need a look. Each row shows:
  - the product name, linking to the product's admin page;
  - its flags;
  - at most two quiet lines of evidence: "Added in 1 of 40 viewing sessions", "Viewed 12 times in the last 7 days" and, for the Owner and Manager, "Price changed 21 Dec";
  - five aligned figures: Viewed, Added, Removed, Bought, In stock.

  [Owner, desktop](owner-en-1440.jpg) · [Kiswahili, phone](owner-sw-390.jpg) · [Order staff](staff-en-1440.jpg)

The plan's longer rules and checklists sit in a closed **How this is counted** disclosure at the bottom ([opened](owner-en-1440-how.jpg)). For each flag it gives the rule and what to check: the photo, the price against similar items, the description in both languages and the pack size. For an empty shelf, it says to receive stock. When nothing reaches a threshold, the tab says only "Nothing needs a look in this period."

**Calm by design:**
- Switching tabs: the card follows the open tab's height, gliding together with the crossfade; the heading, tab control and card top never move. *(Updated by the [Polish](#polish-before-release) below; S16 first kept one shared height.)*
- When filters change, the tab stays open and rows fade in where they sit (the admin's list motion), with no sliding.
- Numbers use tabular figures in aligned columns.
- The new CSS sets no `font-family` and no weight above 600, so the coming calmer font carries straight through.

**Who sees what:**

| | Owner, Manager | Order staff |
| --- | --- | --- |
| The same flags and figures, stock included (plan §3.7: stock levels are for all staff) | ✓ | ✓ |
| Name links to the product admin page. An out-of-stock product goes straight to **Receive stock**, exactly as the Overview alert does, when the person may edit stock | ✓ | No link: they cannot open product admin |
| "Price changed …", from the Activity Log | ✓ | Never sent by the database |

## The three flags and their thresholds

These are exactly as the plan states. They live in one place, [product-opportunities.ts](../../../src/lib/admin/product-opportunities.ts), and are compared in whole numbers, so a boundary such as "exactly 30%" or "exactly half" can't be tipped by rounding.

| Flag (plan F12) | Rule | Too small, says nothing |
| --- | --- | --- |
| **Viewed often, rarely added** | Viewed in **≥ 30** sessions, and the share of those sessions that added it is **below half** the shop's add rate | Under 30 viewing sessions, however few adds |
| **Out of stock while viewed** (as F3) | **None available** now, and **≥ 10** product views in the last 7 days **or ≥ 3** today | 1 left in stock; or 9 views this week and 2 today |
| **Often removed from cart** | Removed **≥ 5** times, and removals at least **30%** of adds | 4 removals, however few adds |

These are tested at every edge, in unit tests and again on the database:

| Unit tests (14) | Database tests (6) |
| --- | --- |
| 29 vs 30 viewing sessions · exactly half the shop's rate vs just below · 1 vs 0 in stock · 9 vs 10 weekly views · 2 vs 3 today · 4 vs 5 removals · exactly 30% vs 28.6% · no stock record · the plan's own Car Wash Shampoo (167 views, 0 adds) | The same edges on real rows (29 vs 30, 12.5% vs 10% against a 25% shop rate, 30% vs 28.6%, 4 vs 5, 9+2 vs 10, 3 today, 1 left) |

## Database change

The [migration](../../../supabase/migrations/20261222150000_product_opportunities.sql) is **additive and read-only**. It changes no table, event or existing report, and the Products rankings are untouched. The plan allows either extending `jojo_analytics_products` or adding a function, so I extended the report as a new function. Its timestamp, `20261222150000`, comes after the latest live migration, `20261222130000_progress_goals`, so the live release script accepts it.

- **`public.jojo_analytics_product_opportunities(p_from, p_to, …usual filters)`**, staff only like every analytics report (`web_context`). Per product it returns:
  - **viewed:** sessions that viewed the product;
  - **viewed_added:** of those, sessions that also added it;
  - **adds** and **removals**;
  - **units:** units bought on completed, paid orders, **never demo orders**;
  - **available:** stock at the main location now;
  - **views_7d** and **views_today:** for the out-of-stock rule;
  - **price_changed_at:** Owner and Manager only.
- **Same counting as every other report.** Visits come from the shared cohort, so test windows (S0b) and the tagged-link filter (S0c) apply exactly as elsewhere. Staff devices and automated browsers (S0a) never reach the database.
- **Matches the Overview alert.** Two private helpers, `web_clean_from()` and `web_stock_views()`, reproduce the alerts slice's rule exactly. A database test proves both screens name the same products. The rule's parts:
  - only views after **clean counting** began (the Lead's `web_counts_from`);
  - views outside test windows;
  - stock with **demo orders' holds taken back out**.
- **The app's reader** checks the reply's exact shape. A failed or unexpected reply shows *Data unavailable · Try again* on the Opportunities tab only.

## Checks

**Where the database work ran.** I ran `scripts/dev/Use-LocalSupabase.ps1` first, so this terminal held no live keys. The database suite needs a freshly reset database, which would wipe the shared local one other workers use. So, as in S15, I ran the reset, the suite, type generation, the build and the browser checks on the **throwaway local copy `jojo-s15`** (ports 63320–63329, this computer only). It is driven by the git-ignored runner in `tmp/s15run/`, and the committed tests, migrations and app ran unchanged. Afterwards the shared database still had no S16 function (checked). The throwaway stack and its network were stopped.

| Gate | Result |
| --- | --- |
| Fresh reset, every migration in order | **41 of 41** applied in filename order when first built. After the renumber, **44 of 44** applied in filename order, `20260909090000` → `20261222153000`, with S16 as `20261222150000` (see [Renumbered](#renumbered-before-release)) |
| Types from the **local** database | `supabase gen types typescript --local --schema public`: only the new report was added. It re-checked as matching after the rollback rehearsal. |
| `npm run typecheck` | Passed |
| `npm run lint` | 0 errors. The 12 warnings are in older files, as in S14 and S15. |
| `npm run i18n:check` | Passed, 2,330 keys, English and Kiswahili in sync |
| `npm test` | **1,526 passed** in 146 files, including 14 new S16 tests |
| Local database tests (on `jojo-s15`) | **391 passed**, 4 skipped (the usual external Sheets and deferred checkout checks). Includes the **6 new S16 tests** and the other workers' new ones. |
| `npm run schema:check` | Passed, 41 migrations, 746 statements |
| `npm run build` | Passed, 227 static pages, built against the local database |

**The new database tests** ([29-product-opportunities.test.ts](../../../tests/db/29-product-opportunities.test.ts)) use their own 16 products and their own day, through the real API, staff check and app reader:

- **Every threshold, on both sides** (table above).
- **Test windows leave nothing behind.** Five extra viewing sessions inside a window would have tipped a 29-session product to 30; they don't count. A product whose only views fell inside a window is not listed.
- **Demo orders count nowhere.** A demo sale of 5 units leaves "Bought" at the real 2. A demo order holding the last 2 units doesn't make a product look out of stock.
- **Clean counting gates the stock flag.** Before `web_counts_from` is set the flag stays silent, like the Overview alert. Afterwards it names **exactly the same products as `jojo_alerts()`**.
- **Price changes:** only price fields in the period count (a name change does not). The Owner gets them; order staff never receive the field, but see the same products and flags.
- **Access:** anonymous and non-staff callers are refused, an empty range is rejected, and the private helpers are closed to every API role.

## Browser check and screenshots

[check.mjs](check.mjs) ran in Chromium against the built app and the throwaway local database. It signed in as the throwaway Owner and a new throwaway **order-staff** login. Every claim is an assertion, and [results.json](results.json) keeps the numbers. Final run: **167 passed, 0 failed, no page errors.**

1. **Today's data.** The script added 154 synthetic visits to five catalogue products and one completed sale. It set one product's stock to 0, changed one price and switched clean counting on. Every expected figure is worked out in the script, and the shop's add rate is 37 of 142 = 26.1%. At the end **every visit and the sale were deleted**, and the stock, price and setting were put back.
2. **The Owner (English, 1440).**
   - **Default and count:** the panel opens on Top products; Opportunities shows **3**.
   - **The list:**
     - *Pink Breeze 1500ML*: out of stock, viewed 12 times this week. Its link goes to Receive stock.
     - *Ocean Breeze 1500ML*: added in 1 of 40 viewing sessions, price changed today.
     - *Orange Fresh 750ML*: added 12 times, removed 6.
   - **Not flagged:** the 10-session product (too few) and the healthy one (45% added).
   - **Links and disclosure:** following a link opened the product admin page. The disclosure states 30, 5, 30%, 10, 3 and 26.1%.
3. **Calm motion.**
   - **Crossfade:** switching crossfaded both views over 200 ms, part-way at 60 ms.
   - **Nothing moved:** the panel stayed 568 px tall, and the next panel didn't move.
   - **Reduced motion:** the crossfade still runs, in 120 ms.
   - **Filter change:** after *Device = Mobile*, Opportunities was still the open tab.
   - **Address:** switching tabs doesn't change it.
4. **Order staff:** the same three products and figures, with **no links and no price line**.
5. **Layout**, for both roles in English and Kiswahili at 390, 1440 and 2560 px (12 combinations):

| Measured at all twelve | Worst result |
| --- | --- |
| No sideways scrolling | 0 px |
| Both tab choices fit; words centred in each | Yes; within 0 px across, 0.5 px down |
| Header labels over their figure columns (wide screens; phones label each figure) | 0 px |
| Product name's first line level with the figures | 0.5 px |
| Each flag's dot level with its words | 0.9 px |
| Figures in tabular numbers | Yes |
| Overlaps between a row's parts; text cut off; rows behind an inner scroll | None |
| New text in the admin's own font, no weight above 600 | Yes, at every size |
| Smallest text / lowest contrast | 12 px / 5.1 : 1 |

| | 390 px | 1440 px | 2560 px |
| --- | --- | --- | --- |
| Owner · English | [Phone](owner-en-390.jpg) | [Desktop](owner-en-1440.jpg) | [Wide](owner-en-2560.jpg) |
| Owner · Kiswahili | [Phone](owner-sw-390.jpg) | [Desktop](owner-sw-1440.jpg) | [Wide](owner-sw-2560.jpg) |
| Order staff · English | [Phone](staff-en-390.jpg) | [Desktop](staff-en-1440.jpg) | [Wide](staff-en-2560.jpg) |
| Order staff · Kiswahili | [Phone](staff-sw-390.jpg) | [Desktop](staff-sw-1440.jpg) | [Wide](staff-sw-2560.jpg) |

Also: [Top products tab](owner-en-1440-rankings.jpg) · [How this is counted, opened](owner-en-1440-how.jpg).

I looked at every picture as well. That led to two changes, both now covered by the check:
- **Names wrapped needlessly on desktop.** Figure columns now have a modest fixed width and the name takes the rest.
- **"Added 0, Removed 6" on the often-removed product.** That was misleading, because Added had counted only sessions that also viewed the product. Added and Removed now both count times, and the rarely-added row states its exact evidence line.

## Rollback

S16 adds three read-only functions and nothing else, so undoing it is three `drop function` statements. **No data is lost and nothing needs restoring.** I rehearsed it two ways on the throwaway stack:

1. **[rollback.sql](rollback.sql)**, inside a transaction that always rolls back: the three functions disappeared. The products report, S15's split, the Overview alerts, the shared cohort and sales pieces, the settings and the exclusions all remained. Rolling back restored them, and all 41 migrations stayed recorded.
2. **A real drop with the app running** ([rollback-check.mjs](rollback-check.mjs), [results](rollback-results.json), 8 of 8). Website Journey still loaded. Top products still showed its lists and the funnel split still answered. **Only the Opportunities tab said *Data unavailable · Try again*, never an empty list or zeros** ([picture](rollback-en-1440.jpg)). Re-running the migration file brought it back.

**For a real rollback:** restore the previous app first (it never calls these functions). Then the database owner runs the three drops from the top of [rollback.sql](rollback.sql) in a new migration, with `notify pgrst, 'reload schema'`, and regenerates the types.

## New Kiswahili strings (need native review)

There are 25 new strings, all in `journey.opportunities` in [sw.ts](../../../src/lib/i18n/dictionaries/sw.ts), with the English beside them in [en.ts](../../../src/lib/i18n/dictionaries/en.ts). **G** = from the plan's Part 8 glossary. **G*** = the glossary's term made singular, because each row is one product (the glossary gives *Zinatazamwa sana, haziwekwi kikapuni* and *Zinaondolewa kikapuni mara nyingi*). **P** = my proposal. The column header *Bidhaa* and the panel name reuse existing words.

| Key | English | Kiswahili | |
| --- | --- | --- | --- |
| `rankings` | Top products | Bidhaa zinazoongoza | P |
| `tab` | Opportunities | Fursa | G (*Fursa za bidhaa*) |
| `intro` | Products that draw interest but don't sell. | Bidhaa zinazovutia wateja lakini haziuzwi. | P |
| `none` | Nothing needs a look in this period. | Hakuna kinachohitaji kuangaliwa kwa muda huu. | P |
| `viewed` · `added` · `removed` · `bought` · `inStock` | Viewed · Added · Removed · Bought · In stock | Walitazama · Waliweka · Waliondoa · Walinunua · Zilizopo | P |
| `flags.outOfStock` | Out of stock while viewed | Imeisha lakini inatazamwa | G |
| `flags.rarelyAdded` | Viewed often, rarely added | Inatazamwa sana, haiwekwi kikapuni | G* |
| `flags.removed` | Often removed from cart | Inaondolewa kikapuni mara nyingi | G* |
| `addedIn` | Added in {added} of {viewed} viewing sessions | Iliwekwa kikapuni katika vipindi {added} kati ya {viewed} vilivyoitazama | P |
| `viewsWeek` | Viewed {count} times in the last 7 days | Imetazamwa mara {count} katika siku 7 zilizopita | P |
| `viewsToday` | Viewed {count} times today | Imetazamwa mara {count} leo | P |
| `priceChanged` | Price changed {date} | Bei ilibadilishwa {date} | P |
| `how` | How this is counted | Jinsi inavyohesabiwa | P |
| `rules.rarelyAdded` | Viewed often, rarely added: viewed in at least {sessions} sessions, and added … fewer than half as many … as across the shop. | Inatazamwa sana, haiwekwi kikapuni: imetazamwa katika angalau vipindi {sessions}, na kuwekwa kikapuni katika chini ya nusu ya kiwango cha duka zima. | P |
| `rules.shopRate` | Across the shop, {rate} of viewing sessions added the product in this period. | Kwa duka zima, {rate} ya vipindi vilivyotazama bidhaa viliiweka kikapuni kwa muda huu. | P |
| `rules.removed` | Often removed from cart: removed at least {removals} times, and at least {share} as often as it was added. | Inaondolewa kikapuni mara nyingi: imeondolewa angalau mara {removals}, na angalau {share} ya mara ilipowekwa. | P |
| `rules.outOfStock` | Out of stock while viewed: none available now, and viewed at least {week} times … or {today} times today, the same rule as the Overview alert. | Imeisha lakini inatazamwa: hakuna iliyopo sasa, na imetazamwa angalau mara {week} … au mara {today} leo, kanuni ileile ya tahadhari ya Muhtasari. | P |
| `rules.cleanPending` | Those views count once clean counting has started. | Mitazamo hiyo huhesabiwa baada ya uhesabuji safi kuanza. | P |
| `rules.check` | For the first two, check the photo, the price against similar items, the description in both languages and the pack size. For the third, receive stock. | Kwa mbili za kwanza, angalia picha, bei ukilinganisha na bidhaa zinazofanana, maelezo kwa lugha zote mbili na ukubwa wa kifurushi. Kwa ya tatu, pokea mzigo. | G (*Angalia picha, bei, maelezo na ukubwa*), extended |
| `rules.columns` | Viewed counts sessions, Added and Removed count times, Bought counts units … (never demo orders), and In stock is what is available now. | Walitazama huhesabu vipindi, Waliweka na Waliondoa huhesabu mara, Walinunua huhesabu idadi … (si maagizo ya majaribio), na Zilizopo ni zinazopatikana sasa. | P |
| `rules.quiet` | Staff devices, automated browsers and test windows are never counted, and below these numbers nothing is flagged. | Vifaa vya wafanyakazi, vivinjari vya kiotomatiki na vipindi vya majaribio havihesabiwi kamwe, na chini ya idadi hizi hakuna kinachowekewa alama. | P |

The longer rule sentences are shortened above; the full text is in the dictionaries.

## Decisions and limits

- **For you to confirm: "the shop's typical add rate".** The plan doesn't define it precisely. I read it as the **shop's own add rate for the same period and filters**: all products' viewing sessions that added the product, divided by all products' viewing sessions. It is always available and never compares a product with itself. A "4-week typical" would need history the shop doesn't have yet. The disclosure shows the rate (26.1% in the check) once it has enough data.
- **"Out of stock while viewed" follows the Overview alert exactly.**
  - **Its own windows:** it uses the alert's last-7-days and today counts, whole shop, regardless of the page's dates and filters. Stock is a "now" question, and the two screens never disagree.
  - **Clean counting:** it waits for the Lead's clean-counting date (`web_counts_from`), as the alert does. Until then it stays silent and the disclosure says so. **If that date isn't set on the live database yet, the Lead needs to set it** before this flag (or the Overview alert) can appear.
- **Never demo orders.** Opportunities never counts demo orders, in units bought or in stock. The older Top products rankings keep their existing rules.
- **~~Why the panel keeps one height.~~ Superseded by the [Polish](#polish-before-release):** the card now follows the open tab, so Top products no longer has empty space below its lists.
- **The crossfade runs in script.** The site-wide reduced-motion rule turns every CSS transition off. Like the admin's list fades, the crossfade runs as a short script animation, using the admin's own durations (200 ms, or 120 ms reduced).
- **~~The open tab isn't in the address.~~ Superseded by the [Polish](#polish-before-release):** it is now `?products=opportunities`, written without a reload.
- **Price change shows only the date** of the last change in the period, not the old and new price. The plan asks only for "any price change".
- **Font heads-up for the coming font change.** The S16 CSS has no `font-family` and nothing above 600. Some older Website Journey rules, from S14 and S15 and the shared panel headings, still use weight 700. Whoever makes the font change may want to sweep those; I didn't change them in this slice.
- **Release order.** The migration must reach the live database (your step, with the Owner's approval) before or with this app version. Until then only the Opportunities tab shows *Try again*, as rehearsed.
- **Housekeeping.** The throwaway `jojo-s15` stack and its network were stopped. Its data stays in a Docker volume named for `jojo-s15` and holds no test visits. The temporary runner stays in git-ignored `tmp/s15run/`. No live database, push or deployment was involved.

## Polish before release

I merged `setup/granular-workspace-2026-12-09` first (a clean fast-forward to `f339305f`). The polish is commits `bd76118f` and `af1b5ff5`. It has no database change. Everything ran locally on the throwaway `jojo-s15` stack, which was then stopped; nothing was pushed or deployed.

**The problem.** On Top products the card stayed as tall as Opportunities, leaving about 250 px of empty white under the three lists at 1440. The "before" picture is `owner-en-1440-rankings.jpg` as of commit `8f4d5b99`. Re-running the S16 check regenerated that file, so it now shows the fixed card. The cause was my own S16 layout: both tabs were stacked in one grid cell, so the card took the taller one's height. No shared min-height was involved, so no other card is affected.

**The fix** ([ProductTabs.tsx](../../../src/components/admin/overview/ProductTabs.tsx), [journey.module.css](../../../src/components/admin/overview/journey.module.css)):

- **The card follows the open tab.** The hidden tab leaves the page flow, so the card is exactly as tall as the open one: on Top products at 1440, about 345 px instead of 570.
- **Switching glides; nothing is ever cut off or drawn over the card below.** The card's height glides over 200 ms with the admin's in-out easing, together with the crossfade, interleaved so only the view that fits is visible while the edge moves:
  - **Growing:** the short view fades as the card grows, then the tall view fades in.
  - **Shrinking:** the tall view fades first, then the card shrinks as the short view fades in.

  The whole switch takes 320 ms, and content below the card glides with its edge.
- **Still in place.** The heading, the tab control and the card's top edge never move.
- **Reduced motion.** One quick crossfade (120 ms). The height changes in a single step at its midpoint, while nothing is visible: no slow motion and no sudden pop of content.
- **Changing your mind mid-switch** starts each fade from where it stands, so nothing blinks.
- **A hitch found and removed.** The first version also hid the inactive tab with `visibility` and `pointer-events`. Both are inherited, so every element inside the tab changed. Under the site-wide reduced-motion rule, each of those changes starts its own tiny transition, and switching froze for **80–130 ms**. The inactive tab is now hidden with opacity alone plus `inert`, which still keeps it out of reach of clicks, the keyboard and screen readers. The freeze is gone (0 ms of late frames under reduced motion).
- **Fonts.** The new CSS sets no `font-family` and no weight at all.

**The tab is in the address**, as asked, because it fits how `?split=` and `?campaign=` work. Opportunities is `?products=opportunities`, and anything else (or nothing) is Top products ([journey.ts](../../../src/lib/admin/journey.ts), unit-tested). Switching updates the address quietly with no reload or refetch, so it stays instant. A refresh and a shared link open the same tab, and applying a filter keeps it (all three checked in the browser). The date-range picker and *Clear filters* carry it through the same link builder (unit-tested, not clicked).

**Frame by frame** ([polish-check.mjs](polish-check.mjs), all frames and results in [polish-frames.json](polish-frames.json)): **404 of 404 checks passed**, with no page errors, and every test visit was removed afterwards. The browser recorded every animation frame of every switch: 48 normal switches (four back-and-forth at each of 12 combinations: Owner and order staff, English and Kiswahili, 390, 1440 and 2560 px) plus 8 under reduced motion, about 3,300 frames in all.

| Measured on every frame | Worst result |
| --- | --- |
| Heading, tab control, card top edge | **0 px** movement |
| Card below the Products card | Follows its edge exactly (0 px drift): it glides, never overlaps |
| A visible view reaching past the moving edge (clipped) or out of the card | **0** frames |
| Two views readable at once (the lower of the two opacities) | 0 |
| Final height | Exactly the open tab's height, every time |
| Height glide (normal motion) | 8 to 11 in-between frames, never backwards. At most 22% of the way per 1/60 s. 320 ms as scheduled (294–342 ms seen). |
| Reduced motion | 120 ms as scheduled (≤ 159 ms seen). The height changes in one step, when both views are at most 0.17 opacity. The new view still fades in over several frames. |
| Changing your mind mid-switch | Same results; settles on the chosen tab at exactly its height |
| Refresh, shared link (order staff, Kiswahili, phone), unknown value, filter change | Behave as described above |

The original S16 check ([check.mjs](check.mjs)) was updated for the new behaviour: the card is as tall as the open tab, the address records it, and reduced motion is all done within 120 ms. It passed **166 of 166** across both roles, both languages and all three widths. Both checks now share their test data ([fixture.mjs](fixture.mjs)).

| After | 1440 px | 390 px |
| --- | --- | --- |
| English | [Top products](polish-en-1440-rankings.jpg) · [Opportunities](polish-en-1440-opportunities.jpg) | [Top products](polish-en-390-rankings.jpg) · [Opportunities](polish-en-390-opportunities.jpg) |
| Kiswahili | [Top products](polish-sw-1440-rankings.jpg) · [Opportunities](polish-sw-1440-opportunities.jpg) | [Top products](polish-sw-390-rankings.jpg) · [Opportunities](polish-sw-390-opportunities.jpg) |

**Gates:** typecheck passed. i18n check passed (2,379 keys, English and Kiswahili in sync). Unit tests: **1,545 passed** in 148 files, 2 of them new for the address. The build passed (227 static pages). Lint: 0 errors, and the same 12 old warnings.

## Renumbered before release

The live release script refuses an unapplied migration older than the latest live one, and `20261222130000_progress_goals` is live. So I renamed S16's migration from `20261222121600` to **`20261222150000_product_opportunities.sql`** with `git mv`. The content is unchanged; it only creates read-only functions. I updated [rollback-check.mjs](rollback-check.mjs) and this report. A search for `20261222121600` (outside `node_modules`) now finds only the history notes above.

**Proof, on the throwaway local stack:**
- **Fresh reset:** **all 44 migrations applied in filename order**, `20260909090000` → `20261222153000`. S16 sits between `20261222140000_delivery_performance` and `20261222153000_order_speed`, and the old version is not recorded.
- **Local database suite:** **401 passed**, 4 skipped (the usual ones), including all 6 S16 tests. The S16 tests use the suite's Owner login, which an earlier file creates, so they run as part of the full suite.
- **Rollback check:** **8 of 8**, re-applying from the new filename.
- **Code:** typecheck passed. Unit tests: **1,566 passed**. Schema check passed (44 migrations).

**Heads-up:** `20261222153000_order_speed` is also on main and sorts after S16. If it goes live first, S16 would again be "older than the latest live" and need another renumber. Releasing S16 before or with it avoids that.
