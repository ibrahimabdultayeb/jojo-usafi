# ANALYTICS S10: "What changed": QA report

*Slice S10 of [docs/design/analytics/PLAN.md](../../design/analytics/PLAN.md) (F7) · local only · no push, no deploy*

## Summary

The Progress page now has a **"What changed"** section under the weekly scorecard. It explains a
week's movement against the week before:

- how product sales split into *more or fewer orders* and *bigger or smaller orders*;
- which products and categories moved;
- what else happened that week: holidays, customer-facing changes from the Activity Log, and named
  stock-outs.

Every part appears only when it has enough data by the S1 rules. The annotations are headed
**"At the same time"**. No sentence says "because", and a unit test checks every Progress sentence
in both languages for it. Order staff see no money and no Activity Log, the same as elsewhere.

**No database change was needed.** All gates pass. Screenshots were taken against the local
Supabase only.

## What the section shows

Example from the local screenshots (Owner, week of 14 Dec, against the week of 7 Dec):

> **What changed** · Compared with the week of 7 Dec 2026.
>
> 📈 Product sales −15% against the week before: completed orders −4.8%, average order −10.7%.
> *Share of the movement:* completed orders 30% ▰▱▱ · average order 70% ▰▰▱
>
> **Products that moved** (this week · week before · product sales)
> ↑ Multipurpose Detergent Lemon Fresh 12 · 0 · TZS 408,000 / ↑ Surface Sanitizer 12 · 0 /
> ↓ Handwash Apple 0 · 11 / ↓ Car Wash Shampoo 4 · 14
>
> **Categories that moved** ↓ Personal Care 56 · 80 / ↓ Washroom 16 · 30 / ↓ Vehicle Care 4 · 14
>
> **At the same time**
> Sat 19 Dec · Website changes published / Sat 19 Dec · Website announcement changed /
> Sun 20 Dec · Multipurpose Detergent Lemon Fresh put on the website / … taken off the website /
> Dishwashing Liquid Lime Fresh was out of stock for 2 days / Handwash Oud … 2 days /
> Bleach Regular … 1 day / Floor Disinfectant Eucalyptus … 1 day
>
> ⓘ These things happened in the same week. Only you can judge whether they are connected.

Order staff see the same section without money:

- no sales break-down (they see "Not enough visits yet to break this week down" when the website
  break-down lacks data);
- units but no TZS;
- no Activity Log, with a note that it is shown to the Owner and Managers;
- the same stock-outs and holidays.

When a part lacks data it says so in one plain line, for example "Too few sales per product to compare
yet", "No product moved beyond normal ups and downs" or "Nothing earlier to compare with yet". A
failed read shows "Data unavailable · Try again", never an empty "nothing changed".

## The rules, and how each was checked

Model: [changes-model.ts](../../../src/components/admin/progress/changes-model.ts). Tests:
[changes-model.test.ts](../../../src/components/admin/progress/changes-model.test.ts) (21 tests).

| Rule | How | Test |
|---|---|---|
| **Wording says "at the same time", never "because"** | The annotations are headed "At the same time" / "Wakati huo huo". The closing line says "Only you can judge whether they are connected". | "no Progress sentence says 'because'…" (EN: *because, due to, cause(d), led to, result(ed) in*) and "…'kwa sababu'…" (SW: *kwa sababu, sababu, kwa kuwa, kutokana na, -sababisha*), over **every** `adminProgress` string, not just S10's; "introduces the annotations as happening at the same time" |
| **Sales break-down only with enough data** | Product sales = completed orders × average order, an exact identity. Each part's share of the movement uses log sizes. Needs both weeks fully counted and S1's money rule (≥ 10 completed orders each week). | "splits a change into its two parts…" (also checks the identity holds exactly); "left out with fewer than 10 completed orders"; "left out when either week was not fully counted" |
| **Website break-down only with enough data** | Visits that ended in an order = visits × conversion. Needs S1's rate rule. | "splits the change into visits and conversion"; "left out when S1's rate rule lacks data"; "left out for weeks before clean counting" |
| **Movers only with enough data, and only real changes** | S1's count rule per product and per category: listed only when there is enough data **and** the change is beyond wobble. Up to 5, biggest first. | "lists only products whose change is real…"; "says when nothing moved… or too few sales"; "needs both weeks fully counted"; "groups by category with the same rule" |
| **Order staff see no money** | No sales break-down, no TZS on movers. The reader does not even request money columns for them. | "gives order staff units only: no money anywhere"; screenshots: **0 of 7** order-staff pages contain "TZS" or a money word |
| **Activity Log follows its own permission** | Read only for roles with `products.view` (Owner, Manager), the same gate as the Activity Log reader; RLS allows only them too. Customer-facing changes only, one line per thing per day. | "names customer-facing changes…"; "dates Activity Log entries in Dar es Salaam time"; "leaves the Activity Log out for roles that may not see it" |
| **Stock-outs agree with the scorecard** | Rebuilt exactly as S2 counts its stock-out row (top 20 sellers, demo removed, Dar es Salaam days). Products are named only when their days add up to S2's total; otherwise only the total is shown. | "counts a product's stock-out days exactly as S2 does…"; "names stock-outs when they add up to the scorecard's total, and otherwise shows only that total"; "shows no stock-outs for a week before trading". In the screenshots the named days (2 + 2 + 1 + 1) matched S2's total, so names were shown. |
| **Holidays** | From S1's reviewed list. | "adds holidays in the week" |

## No migration: where the data comes from

The plan lists S10 as needing no migration, and none was added. The reader,
[progress-changes.ts](../../../src/lib/admin/progress-changes.ts), runs as the signed-in staff member,
so Row Level Security still applies. It reads:

- **Sales lines:** `orders` + `order_items`, **completed, paid, non-demo**, the same rule as S2.
  One thing I checked first: the existing best-sellers reader (`jojo_dashboard_best_sellers` on
  `jojo_dashboard_lines`) **includes demo orders and unpaid completions**, so it could not be reused
  without breaking "demo orders never count". The reader applies S2's exact whole-shilling discount
  allocation for TZS.
- **Categories:** `products.category_id` → `categories`.
- **Activity Log:** `audit_events`, with names looked up from `products` (by SKU) and
  `delivery_zones` (by slug).
- **Stock:** `inventory_movements` for the top 20 sellers. That is the latest movement before the
  week plus the week's own movements, with demo orders' effect removed, as S2 does.

Order staff are allowed to read orders, items, products, categories and stock movements under the
existing policies. `audit_events` is Owner/Manager only.

## Screenshots

All taken with Playwright against a production build (`next start`) and the **local** Supabase
(`127.0.0.1:54321`), signed in through the real sign-in form as the disposable local Owner and
order-staff accounts. Script: [../ANALYTICS-S3/capture.mjs](../ANALYTICS-S3/capture.mjs), extended for
this slice.

**With realistic data**, week of 14 Dec. The local data was relabelled temporarily, as described in
the next section:

| | English | Kiswahili |
|---|---|---|
| Owner · 390 | [s10-owner-en-390](s10-owner-en-390.jpg) | [s10-owner-sw-390](s10-owner-sw-390.jpg) |
| Owner · 1440 | [s10-owner-en-1440](s10-owner-en-1440.jpg) | [s10-owner-sw-1440](s10-owner-sw-1440.jpg) |
| Owner · 2560 | [s10-owner-en-2560](s10-owner-en-2560.jpg) | [s10-owner-sw-2560](s10-owner-sw-2560.jpg) |
| Order staff · 390 | [s10-staff-en-390](s10-staff-en-390.jpg) | [s10-staff-sw-390](s10-staff-sw-390.jpg) |
| Order staff · 1440 | [s10-staff-en-1440](s10-staff-en-1440.jpg) | [s10-staff-sw-1440](s10-staff-sw-1440.jpg) |
| Order staff · 2560 | [s10-staff-en-2560](s10-staff-en-2560.jpg) | [s10-staff-sw-2560](s10-staff-sw-2560.jpg) |

**The untouched local data** (nothing changed): [s10local-owner-en-1440](s10local-owner-en-1440.jpg)
· [s10local-staff-sw-390](s10local-staff-sw-390.jpg). Nothing is trading here, so the parts say
"Nothing earlier to compare with yet", while the Owner still sees that week's real Activity Log
entries.

**Automatic checks on every shot** ([s10-results.json](s10-results.json),
[s10local-results.json](s10local-results.json)), 14 shots:

| Check | Result |
|---|---|
| **Alignment (new):** every row marked for checking. The icon must sit within 1.5 px of the centre of its text's first line, and no two pieces of a row may overlap. This covers the break-down sentences, mover rows and headings, and "At the same time" lines. | **0 issues** |
| S3's verdict-badge overlap check | 0 |
| Sideways overflow | 0 |
| Browser console errors | 0 |
| Order-staff pages containing "TZS" or a money word | **0 of 7** |
| Owner pages showing money | 7 of 7 |

**Two defects found by eye and fixed before the final shots:**

1. On the Kiswahili phone, the movers' column headings "Wiki hii" and "Wiki ya kabla yake" ran into
   each other. The headings now wrap and stay right-aligned, and the heading row is now covered by the
   overlap check (it wasn't at first, which is why the check didn't catch it).
2. Order staff were told "Not enough orders **or visits**…" when, for them, only visits can be
   missing (the sales break-down is withheld by role, not missing). They now see "Not enough visits
   yet to break this week down."

I also capped the break-down block's width so a single break-down's meters sit close to their labels
on wide screens.

## Checks

| Gate | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npx eslint src` (+ the QA script) | 0 errors; the same 3 old warnings in files this slice did not touch |
| `npm run i18n:check` | Pass: 2,036 keys, EN and SW in sync |
| `npm test` | Pass: 137 files, 1,348 tests (21 new for S10, including the "because" checks) |
| `npm run build` | Pass, against the local stack. The route is 7.9 kB |

**Reuse:**

- `AnimatedList` for the mover and "At the same time" rows.
- The shared `Rail` meters for each part's share of the movement.
- `RollingNumber` (through `ProgressNumber`) for the figures, with TZS from `formatTsh` and the shared
  `CURRENCY_LABEL`.
- `AdminIcon` throughout. Existing glyphs only: calendar, publish, tag, eye, eye-off, zones, website,
  out-of-stock and the S3 progress line.
- Category names through `categoryLabel` (translated), and "Nothing earlier to compare with yet"
  reuses S1's `noHistory` reason.

## Local database: what I touched and put back

**The live database was not contacted.** Everything was on the local container.

1. **Applied the one new migration from the merge** (`20261221180000_web_campaigns`, another
   worker's S0c tagged links) with `supabase migration up --local`. It is additive (a nullable column
   plus functions with an extra optional argument), and the local history was already in step.
   S10 itself adds no migration.
2. **Temporarily relabelled the local demo orders** for the realistic screenshots. The local shop has
   no real completed orders; its 210 completed orders are all demo orders, which Progress never
   counts. So for about 10 minutes, twice:
   - I changed the 262 demo orders' `channel` from `demo` to a clearly named marker, `qa-s10`, and
     set the trading start to 21 Sep;
   - triggers were paused for those statements, so nothing else was written (not even `updated_at`);
   - afterwards I set them back.
3. **Proof it was put back exactly.** A fingerprint of the demo orders (every id plus its
   `updated_at`) was `f834d163468f5adf5b7371dc9d11abe1` before, and the **same** after each restore:
   262 demo orders and 7 storefront orders, as before. The two Progress settings are **empty again**,
   as I found them.
4. The background server on port 3017 is stopped.

If another worker used the shared local database during those minutes, they would briefly have seen
the demo orders counted as real. I kept each window short and named the marker plainly for that reason.

## Kiswahili pending native review

Every new Kiswahili sentence below is a proposal (`adminProgress.changes` in
[sw.ts](../../../src/lib/i18n/dictionaries/sw.ts)), for the same native reviewer as CONTENT-08.
"Nini kimebadilika" and "Wakati huo huo" come from the plan's Part 8 glossary. Measure names reuse
the existing screens' words.

| Key | English | Kiswahili (proposed) |
|---|---|---|
| title | What changed | Nini kimebadilika |
| against | Compared with the week of {date}. | Ukilinganisha na wiki inayoanza {date}. |
| noAgainst | There is no earlier week to compare with yet. | Bado hakuna wiki ya awali ya kulinganisha. |
| sales | Product sales {change} against the week before: completed orders {orders}, average order {average}. | Mauzo ya bidhaa {change} ukilinganisha na wiki ya kabla yake: maagizo yaliyokamilika {orders}, wastani wa agizo {average}. |
| website | Visits that ended in an order {change} against the week before: visits {visits}, conversion {conversion}. | Vipindi vilivyoishia kwa agizo {change} ukilinganisha na wiki ya kabla yake: vipindi vya kutembelea {visits}, asilimia ya walioagiza {conversion}. |
| share | Share of the movement | Sehemu ya mabadiliko |
| parts | Completed orders · Average order · Visits · Conversion | Maagizo yaliyokamilika · Wastani wa agizo · Vipindi vya kutembelea · Asilimia ya walioagiza |
| noSplit | Not enough orders or visits yet to break this week down. | Bado hakuna maagizo au ziara za kutosha kuchambua wiki hii. |
| noSplitVisits | Not enough visits yet to break this week down. | Bado hakuna ziara za kutosha kuchambua wiki hii. |
| products / categories | Products that moved / Categories that moved | Bidhaa zilizobadilika / Aina za bidhaa zilizobadilika |
| steadyProducts | No product moved beyond normal ups and downs. | Hakuna bidhaa iliyobadilika zaidi ya mabadiliko ya kawaida. |
| steadyCategories | No category moved beyond normal ups and downs. | Hakuna aina ya bidhaa iliyobadilika zaidi ya mabadiliko ya kawaida. |
| tooFewProducts | Too few sales per product to compare yet. | Mauzo kwa kila bidhaa bado ni machache mno kulinganisha. |
| tooFewCategories | Too few sales per category to compare yet. | Mauzo kwa kila aina ya bidhaa bado ni machache mno kulinganisha. |
| sameTime | At the same time | Wakati huo huo |
| sameTimeNone | Nothing else was recorded this week. | Hakuna jambo jingine lililorekodiwa wiki hii. |
| activityLimited | Changes from the Activity Log are shown to the Owner and Managers. | Mabadiliko kutoka Kumbukumbu ya Shughuli yanaonyeshwa kwa Mmiliki na Mameneja. |
| footnote | These things happened in the same week. Only you can judge whether they are connected. | Mambo haya yalitokea katika wiki hiyo hiyo. Wewe ndiye unayeweza kuamua kama yanahusiana. |
| items.holiday | {holiday} (public holiday) | {holiday} (sikukuu ya umma) |
| items.published | Website changes published | Mabadiliko ya tovuti yalichapishwa |
| items.price | Price of {product} changed | Bei ya {product} ilibadilishwa |
| items.shown | {product} put on the website | {product} iliwekwa kwenye tovuti |
| items.hidden | {product} taken off the website | {product} iliondolewa kwenye tovuti |
| items.zoneFee | Delivery fee for {zone} changed | Ada ya usafirishaji ya {zone} ilibadilishwa |
| items.announcement | Website announcement changed | Tangazo la tovuti lilibadilishwa |
| items.promo | Promotion banner changed | Bango la ofa lilibadilishwa |
| items.stockOutOne / Many | {product} was out of stock for {count} day / days | {product} ilikosekana kwa siku {count} (same sentence for both) |
| items.stockOutTotalOne | {count} stock-out day across the top 20 sellers | Siku {count} ya kukosekana kwa bidhaa 20 zinazouzwa zaidi |
| items.stockOutTotalMany | {count} stock-out days across the top 20 sellers | Siku {count} za kukosekana kwa bidhaa 20 zinazouzwa zaidi |

Points for the reviewer:

- Verb agreement with product names: "{product} ilikosekana / iliwekwa" assumes the n-class
  ("bidhaa"), which suits product names.
- Whether "Sehemu ya mabadiliko" reads naturally as "share of the movement".
- That no sentence implies cause. The test forbids "kwa sababu", "sababu", "kwa kuwa", "kutokana na"
  and "-sababisha".

## Limits and next steps

- **Compared with the week before only.** The scorecard's headline uses the typical week. "What
  changed" deliberately compares neighbouring weeks, since that is what a product or a price change
  relates to. The section header says so.
- **Movers are not held until 11 Jan.** The S3 hold applies to Better/Same/Worse verdicts. Movers make
  no Better/Worse claim, only "beyond normal ups and downs" with the numbers. They also need enough
  sales in both counted weeks, which the live shop will not have for a while anyway.
- **Not built from the plan's F7, on purpose:** the order-side split (placed − cancelled − failed) and
  mix shifts (source, device, language). The brief asked for the sales break-down, movers and
  annotations; both left-out parts need more data than the shop has. The Monday briefing's use of
  the first sentence belongs to S6.
- **Seen versus tested.** The website break-down did not appear in any screenshot, because no local
  week has clean website counting. It is proved by unit tests only. Movers, the sales break-down,
  Activity Log entries and named stock-outs were all seen on screen.
- **Not checked:** widths other than 390/1440/2560, real phones, screen readers, and motion with
  reduced motion switched off.
- **Next useful step:** a native Kiswahili review of the table above. S11 (records and streaks) can
  sit beside this section as in the W1 wireframe.
