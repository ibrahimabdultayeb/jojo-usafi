# Website analytics definitions

These measures describe observed storefront activity and paid sales. A session is a browser tab, not a unique shopper. People who decline measurement can still buy. The orders table is the source of truth for purchases.

## Coverage and privacy

- The tracker creates a random UUID in sessionStorage on the first eligible event. A reload reuses the session. There is no persistent visitor ID, tracking cookie, localStorage identifier, cross-site script or idle timeout. Browsers may copy sessionStorage when duplicating tabs. Staff browsers hold one localStorage yes/no (`jojo.staff-device`, below). It is not an identifier and is never sent.
- Do Not Track, Global Privacy Control and reduced-data signals suppress tracking. Blocked storage, network failures, throttling, closing a tab and disabled scripts can leave gaps. These counts are estimates.

## Who is not counted

From the release that includes analytics slice S0a ([plan](../design/analytics/PLAN.md), Part 6), these visits are not counted. The tracker checks them before it stores anything and again before it sends a batch.

- **Automated browsers.** If `navigator.webdriver` is true (Playwright, Puppeteer, Selenium), the tracker stores and sends nothing. The events route also drops any request whose User-Agent names `HeadlessChrome`, `PhantomJS`, `Chrome-Lighthouse`, `Googlebot`, `bingbot` or `AdsBot-Google`. It reads that header only to decide, and never stores or forwards it. There is deliberately no bare "bot" rule, because real phones such as Cubot carry those letters.
- **Staff devices.** Submitting the admin sign-in, or opening the admin while signed in, sets `jojo.staff-device` to `"1"` in that browser's localStorage, unless a choice is already stored. A failed sign-in removes a mark it added. **Store Settings → This Device** switches the browser between *Not Counted* (`"1"`) and *Counted* (`"0"`). A deliberate *Counted* choice is never overwritten. Each browser and private window is separate, so it counts until somebody signs in to the admin there.

Events recorded before that release (tracking began on 19 December 2026) can include staff and automated visits. The analytics plan treats those weeks as "before clean counting" and never uses them as a baseline.
- Events carry a storefront route and EN or SW locale. Product URLs and categories are resolved from public SKUs. The tracker sends no URL query strings, referrer URLs, contact details, payment data, raw user agents or IP fields. A tagged link's `src` is reduced to a label from a fixed list before anything is stored or sent ([Tagged links](#tagged-links)). An order link is a UUID, so treat the data as pseudonymous. No staff report exposes individual identifiers.
- Shop searches count rendered results, including zero. Only queries composed entirely of known shop words and pack sizes get a label ([Search labels](#search-labels)). Other terms are discarded on the server before anything is stored and counted under `unlabelled`. This deliberately limits discovery of novel search terms.
- Retain events for 13 months. The Lead must arrange daily execution of `public.jojo_cleanup_web_events()`. It removes expired events and old rate counters while keeping orders and the original coverage timestamp.

## Search labels

From the release that includes analytics slice S0d ([report](../qa/ANALYTICS-S0d/REPORT.md)), a search keeps its words only when every word is a known shop word. Anything else is stored as `null` and counted as unlabelled, so a name, phone number or email typed into the search box is never kept. The rule lives in [search.ts](../../src/lib/analytics/search.ts) and runs on the server, both when the shop page renders a search and again in the events route.

- **Known words.** (a) The reviewed English and Kiswahili list in [search-words.txt](../../src/lib/analytics/search-words.txt): household-cleaning and personal-care words, pests, rooms, scents, packs, brands Tanzanian shoppers search for, and common spellings. (b) Words from the product catalogue (brands, also written as one word; categories; product names and scents; pack types), added automatically by `scripts/build-search-words.mjs` before every build and after `npm run catalogue:build`. Product descriptions, SKUs and anything with a digit are not taken. (c) Pack units (ml, l, lt, ltr, litre, lita, kg, kilo, g, gm, gram, gramu and plurals). A plain English plural of a known word ("mops") also counts.
- **Never kept.** Given names that are also ordinary words (for example *neema*, *baraka*, *grace*) are marked `!` in the list and refused even if a product uses them.
- **Numbers.** Only as pack sizes: 1 to 4 digits, not starting with 0, written with a unit ("5lt") or next to one ("750 ml", "lita 5"). At most two per search and 8 digits in all, fewer than any Tanzanian phone number. Decimals stay unlabelled.
- **Clean-up.** Accents removed, lower case, apostrophes dropped, "&" read as "and", hyphens and underscores read as spaces, spaces squeezed. A query with any other character (`@`, `+`, `.`, `/`) is unlabelled. A label holds only letters, digits and spaces (the database check) and at most 100 characters, cut on a whole word.
- **Coverage.** A catalogue product added only through the Sheet or the admin is covered once `catalogue.json` is next rebuilt; until then its searches are unlabelled, never stored as text. Labels stored before S0d are not rewritten. Reports that list search terms should show the unlabelled share next to them (plan slice S17).

## Tagged links

From the release that includes analytics slice S0c, a shared link can say where it was posted, for example `/sw/shop?src=wa-status`. This shows WhatsApp and other promotions as their own traffic instead of "direct".

- **Fixed list.** The label is always one of `wa-status`, `wa-broadcast`, `wa-chat`, `wa-order` (links in order messages), `instagram-bio`, `instagram-post`, `tiktok`, `facebook`, `flyer-qr`, `bag-qr` or `other`. The list lives in [campaign.ts](../../src/lib/analytics/campaign.ts) and in the database check, and a unit test keeps the two equal.
- **Never free text.** Letter case, spaces and underscores are forgiven (`WA_Status` is `wa-status`). Any other value is recorded as `other`. A blank `src` means an untagged visit. The tracker and the events route apply this rule. The database accepts only exact labels, stores anything else as `other`, and its check refuses every other value, so the column can hold nothing else.
- **Which value.** `src` is read first. Without it, a `utm_source` is matched against the same list, and anything else becomes `other`.
- **First touch only, like source.** The label is decided on the tab's first eligible event and kept with the visit in sessionStorage. Later pages, including ones with a different tag, keep the landing's label. A tagged visit always has source `campaign`, whatever the referrer said.
- **Stored.** Every event of a tagged visit has `source = campaign` and `campaign = <label>`. Untagged visits, and all events before S0c, have no label. Before S0c a `utm_source` visit counted as campaign without a label; those rows stay as they are.
- **Release order.** If the app reaches a database that does not yet have the S0c migration, the events route keeps the visit as source `campaign` and drops only its label. Reports work as before until a campaign filter is used.

## Excluding a known test window

The Lead can mark a confirmed test run with `public.jojo_add_web_exclusion(p_starts_at, p_ends_at, p_reason)` as the database owner, service role or an active shop Owner. Supply exact times with an offset and a short reason without personal details. For example, a window from 11:00 to 12:00 in Tanzania includes 11:00 and ends just before noon. Use `+03:00` for both timestamps. Only the times are returned to staff. No window is added automatically.

Reports ignore each event received in that window, including placement links used by category, zone, source, device and campaign filters. A session can still count through activity outside the window. Its first retained, eligible page view determines its landing. The first tracking timestamp, raw events and 13-month retention schedule stay unchanged. Paid orders, units and buyers still count by completion time without a traffic filter. A source, device or campaign filter needs a non-excluded placement link.

## Reading a report

Use `parseOverviewRange(...).query` with the server readers in [analytics.ts](../../src/lib/admin/analytics.ts). Pass the inclusive start and exclusive end as timestamps at midnight in Africa/Dar_es_Salaam (UTC+03). For a single day, end at the next day's midnight. The overview compares the immediately preceding period of equal duration with the same filters. The database accepts exact instants and rejects empty or reversed ranges.

`getAnalyticsProductOpportunities(range)` (S16) takes the usual filters; a database without the S16 migration returns null, so only the Opportunities view shows "Data unavailable · Try again".

`getAnalyticsFunnelBy(range, dimension)` (S15) also takes one of `source`, `device`, `locale` or `campaign`, which Website Journey reads from `?split=` (default `locale`; any other value falls back to it). A database without the S15 migration returns null, so the screen shows "Data unavailable · Try again" for those parts only.

Every reader takes optional `category`, `zone`, `source`, `device` and `campaign` filters. `campaign` (S0c) keeps the events of visits tagged with that label. Sales follow the order's placement event, as they do for source and device. A label not on the list matches nothing. The reader sends `campaign` only when it is set, so unfiltered reports also work on a database without the S0c migration.

Every report includes `from`, `to`, `time_zone`, `refreshed_at`, `tracking_since`, `retained_from` and `exclusions`. Each exclusion has `starts_at` and `ends_at` and overlaps the selection or its equal-length comparison period. Check each period separately with `coverage()`. Display the refresh time in Tanzania time.

| Condition | Display |
| --- | --- |
| Reader returned null | Unavailable. Offer retry and preserve the selected range. |
| No first accepted event yet, or the range ends before tracking began | Not yet tracked. |
| Range predates the 13-month retention window | Historical events unavailable. |
| Range straddles tracking start or retention boundary | Partial coverage, with the applicable start date. Check the comparison period separately. |
| All otherwise observable time falls inside one or more test windows | **Not tracked**. Hide activity counts and rates, even when the aggregate contains a numeric zero. |
| Only part of the range falls inside test windows | Count the remaining time and flag partial coverage. For a week, up to three excluded hours only add a missing-time note. Longer gaps make the week partial. Overlaps count once. |
| Covered range with zero observed sessions | Zero recorded activity. This alone cannot prove collection was uninterrupted. |
| Rate or average has no denominator | Show a dash. A missing money field means the role has no access. |

Order-based metrics can exist before tracking began. Do not suppress those figures solely because there are no events. Source, device and campaign filters require a retained order link.

## Measures

| Report | Counting rule |
| --- | --- |
| Overview | Count distinct tab IDs with any event in the period. Count each session with at least one accepted `order_placed` once. Conversion is sessions with orders divided by sessions. Two orders in one session still give one conversion. Placement counts even if later cancelled. |
| Sources and devices | Count sessions by the first recorded source and device, reported separately. A tagged link (`src`, else a non-empty `utm_source`) wins as campaign. Recognised search and social hosts form their own groups, other external hosts are referral, internal or absent referrers are direct. Store only the group. First viewport width below 768 CSS pixels is mobile, 768–1023 is tablet, and 1024 or more is desktop. `campaigns` (S0c) lists tagged sessions by their first-touch label, with how many of them placed an order. Untagged sessions, including campaign visits from before S0c, are not listed there. Older databases omit the field. |
| Top pages | Rank the top 20 first retained page views by path and locale. Count a landing only if that view occurred in the selected period. Crossing midnight does not create a second landing. |
| Searches | Count search events, including repeated queries. Show total, zero-result and unlabelled counts. Rank the 20 most frequent labelled terms and 20 most frequent labelled misses separately. |
| Funnel | Count a session once at each successive step reached in order within the period. Product view → cart add → checkout start → order placed. Other events may intervene. Drop-off is the number reaching one step but missing the next. A direct cart add may convert without completing this funnel. `checkout_start` is sent once per arrival at `/checkout`, after the saved cart has loaded, and only when the cart holds at least one item for a product on the shelf. That is the checkout page's own rule for "not empty". Before slice S0a every view of `/checkout` sent it, even with an empty cart. Raw checkout counts from those days are inflated, but this funnel was barely affected because it already required an earlier cart add. |
| Funnel split (S15) | `jojo_analytics_funnel_by(p_dimension)` gives the funnel's four steps for each group of `source`, `device`, `locale` (the language of the session's first retained event in the period) or `campaign` (first-touch tagged link; sessions without one form the group `untagged`). Each session belongs to exactly one group, by its first retained event, and the steps use the funnel's own strict-order rule, so the groups plus `other` add up exactly to the funnel and to the overview's sessions for the same filters. A group with fewer than 30 sessions is merged into `other`, which lists the merged values in `members`. The screen shows a step's percentage (out of the step before; product views out of sessions) only with at least 30 at the step before and at least 5 that went on and 5 that did not; otherwise "Too early to tell". A group's **weakest step** is marked only when its rate is shown and is lower than that of all other sessions by the rate rule under [Progress verdicts](#progress-verdicts) (z ≥ 2 and at least 10% relative). `other` is never marked. |
| Where visitors leave (S15) | Sessions with no `order_placed` in the period, counted by the page of their last retained event. Every product page is one group (`/product`). A share is out of all those sessions, under the same 30-and-5 rule. Also returned by `jojo_analytics_funnel_by`. |
| Abandoned checkouts (S15, plan F15) | A session **opened checkout with a cart** when a `checkout_start` follows a `cart_add` in the period, whether or not a product page was opened first, so this can be higher than the funnel's checkout step. It is **abandoned** when the session has no `order_placed` at all. Rate = abandoned ÷ opened checkout with a cart, under the 30-and-5 rule, overall and per group of the chosen split. The order is saved before WhatsApp opens, so this measures the checkout form itself. **No reason is recorded:** the optional `checkout_blocked` event (plan S0e) has not been built. These visitors cannot be contacted: nothing personal is kept until an order is sent. |
| Products | For each SKU and category, count product views and add actions, sum units added and sum completed units purchased. Additions are gross, before removals. Rows arrive by views and can be sorted by adds or purchased units. Event categories reflect the catalogue at capture. Purchased categories use the current catalogue. |
| Product opportunities (S16, plan F12) | `jojo_analytics_product_opportunities` extends the products report. Per product, for the period and filters: **viewed** = sessions with a product view of it; **viewed_added** = of those, sessions that also added it; **adds** and **removals** = cart add and remove actions; **units** = units on completed, paid orders by completion time, **never demo orders** (unlike the Products rankings); **available** = stock at the main location now, with demo orders' stock movements taken back out; **views_7d** and **views_today** = product views in the last 168 hours and since midnight in Dar es Salaam, whole shop, no page filters, outside test windows and only after clean counting began (`clean_from`: the later of `progress_settings.web_counts_from` and the first tracked event, null until both are known). The Owner and Manager also get **price_changed_at**: the last Activity Log price change (`price_tzs` or `offer_price_tzs`) in the period; order staff never receive it. The flags are decided once, in [product-opportunities.ts](../../src/lib/admin/product-opportunities.ts), with the plan's thresholds. **Viewed often, rarely added**: viewed ≥ 30 and viewed_added ÷ viewed below half the shop's add rate, where the shop's add rate is all products' viewed_added ÷ all products' viewed for the same period and filters (the plan's "typical add rate", read as the shop's pooled rate). **Out of stock while viewed**: available ≤ 0 and views_7d ≥ 10 or views_today ≥ 3, exactly the Overview alert's rule (F3), so both screens always name the same products. **Often removed from cart**: removals ≥ 5 and removals ≥ 30% of adds. Below a threshold nothing is said. Shares are compared in whole numbers, so "exactly 30%" or "exactly half" cannot be tipped by rounding. On screen, Viewed counts sessions, Added and Removed count times. |
| Customers | Count distinct normalised E.164 order phones internally. A returning purchaser has an earlier eligible completion before the range, across all filters. Other purchasers are new. Repeat purchase rate is purchasers with at least two qualifying orders **inside** the range divided by all qualifying purchasers. A new purchaser can repeat. Shared numbers and number changes affect this estimate. |

Rates are fractions from 0 to 1. Multiply by 100 for display. Event order uses server receipt time and the row ID to break ties, preserving order within each batch. Network delays can reorder separate batches.

## Sales and permissions

Eligible orders are completed and paid, using `completed_at`. Exclude cancellations, failures, unpaid orders and refunds. The current schema has no separate partial-refund ledger. If one is introduced, update the shared sales calculation before reporting refunded sales. AOV is the sum of eligible merchandise subtotals less discounts divided by the number of eligible completed orders, rounded to whole TZS. **Delivery fees are excluded.** Owner and Manager receive `aov_tzs`. Order staff receive counts and rates only.

The unfiltered sales figures include orders without analytics, including any loaded demo sales. Remove demo data before interpreting real performance. The ingestion function only links existing storefront orders and accepts each order ID once. A link is client-reported attribution, not proof of payment.

## Optional filters

- Category and zone take slugs. Source and device take the groups above. Omit unused filters. The same filters apply to both comparison periods.
- Category qualifies a session through a matching event or a linked basket containing that category. Zone requires a linked placement in that zone. With both filters, the same order must satisfy both. Keep the qualifying session's earlier events, including landing and checkout. A zone-filtered conversion rate describes buyers with a known zone and generally reaches 100%. It cannot measure demand among visitors who never ordered.
- Sales use the order's delivery zone and whole matching basket for order counts and AOV. Product breakdowns count only matching lines. Source or device filters include only orders with matching placement attribution, even if placement preceded the completion period.

## Progress verdicts

Every progress number is judged by one library, [src/lib/admin/progress](../../src/lib/admin/progress/index.ts) (analytics plan Part 3, slice S1). It is pure code: S2 supplies the weekly and daily figures and settings, and the screens translate its keys.

**Periods (decision D9).** A day runs midnight to midnight in Dar es Salaam (UTC+03). A week runs Monday 00:00 to Sunday 24:00. Periods are shop dates with an exclusive end.

**Coverage, per family.** Website metrics depend on tracking; order and stock metrics depend on trading. Only a **covered** period is judged or used in "typical". A period with no data shows no number at all, never zero.

| State | When | Number shown | Verdict |
| --- | --- | --- | --- |
| Covered | The whole period was tracked (website) or trading (orders) and has ended | Yes | Yes |
| Partial | Tracking or trading started mid-period, the period is still running, the 13-month retention boundary falls inside it, or website test windows add up to **more than 3 hours** (3 hours or less only adds a footnote) | Yes, marked partial | No |
| Not tracked | Before tracking began, not started yet, or wholly inside a test window | No (gap) | No |
| Not trading yet | Before the Owner's trading start date (`trading_since`), or no date yet | No (gap) | No |
| Before clean counting | Progress treats a period before `web_counts_from`, or with no clean date yet, as untracked | No (gap) | No |
| Expired | Website period wholly before the 13-month retention boundary | No | No |
| Possible gap | A covered website day with zero visits while storefront orders arrived, or zero visits when the typical same weekday has 20 or more, until the Lead confirms it | Yes, with a note | No |

The 3-hour test-window limit applies to days as well as weeks.

**Enough data, and a real change.** A verdict needs enough data and a change bigger than normal week-to-week wobble.

| Kind | Enough data when | Real change when |
| --- | --- | --- |
| Count | The larger value is at least 10 | Gap ≥ 2 × √(a + b) **and** ≥ 10% |
| Rate | Each period has ≥ 30 in the denominator and ≥ 5 expected of the rarer outcome (pooled rate × denominator) | Two-proportion z ≥ 2 **and** relative change ≥ 10% |
| Median time | ≥ 10 orders in each period | ≥ 20% **and** ≥ 10 minutes |
| Average money | ≥ 10 completed orders in each period | ≥ 10% **and** ≥ TSh 1,000 |
| Money total | ≥ 10 completed orders in each period | ≥ 15% |

**Typical.** The typical week is the median of the 4 most recent covered weeks before the one judged (typical day: the 4 most recent covered same weekdays). For a rate, it is the median rate with the median denominator; for times and money, the median value with the median order count. Holiday periods are left out whenever at least 2 non-holiday covered periods remain. With 2 or 3 periods the screen says "typical (n weeks)". With fewer than 2 there is no typical value.

**Verdict.** Better, Same, Worse or Too early to tell. Each metric declares whether higher or lower is better. The headline compares with typical when it exists, otherwise with the week before (a day: the same weekday a week earlier). Both comparisons are always returned. A week before that is not covered is never compared, so a gap can never produce "Better than 0". When one week is too small to judge, the headline widens to the last 4 weeks against the 4 weeks before. All 8 weeks must be covered. Counts, rates and money are added up; medians cannot be added, so a median time widens only with 4-week medians supplied by the database.

**Holidays.** The reviewed list is [holidays.ts](../../src/lib/admin/progress/holidays.ts): the 11 fixed-date national holidays, Good Friday and Easter Monday (calculated), and the moon-dated Eid al-Fitr (2 days), Eid al-Adha and Maulid. A moon-dated holiday counts **only once marked confirmed**; the 2027 entries are expected dates awaiting the official announcement. Christmas and Boxing Day add a Christmas note, New Year's Day a New Year note, and any other holiday a generic holiday note.

**Wording.** Reasons and notes are whole-sentence templates in `adminProgress` in both dictionaries, with singular and plural forms where the noun needs them (`tooFewOrdersOne` / `tooFewOrdersMany`). Values arrive raw: the screen formats numbers in the metric's unit (rates as 0–1 fractions), dates, durations in minutes, and translates the holiday name.

When a period is too small to judge, the reason quotes that period's own count if it is the short one, otherwise the comparison's. A count of 0 or 1 has its own whole sentence ("No orders yet", "Only 1 order"), never "Only 0". Where the Progress page knows what a measure is built on, it names it: deliveries, visits, checkouts, searches, orders, completed orders, or payments for revenue collected.

**Kiswahili: pending native review.** All `adminProgress` Kiswahili (verdicts, states, reasons, notes, holiday names, and the Progress page's labels, groups and measure names) is a proposal from the analytics plan's Part 8 glossary. It must be reviewed by the native reviewer (the same reviewer as CONTENT-08) before the Progress page ships.

**The Progress page (slice S3).** `/admin/more/analytics/progress` shows one week at a time, by default the last finished week, against the week before and the typical week. Until Monday 11 January 2027 (the plan's first verdict day) every Better, Same or Worse is shown as "Too early to tell", with the reason that verdicts start that day. A website week recorded before clean counting is shown greyed as "before clean counting", with no number. A week before tracking began is hatched as "not tracked". Neither is ever zero. Money rows (product sales, revenue, average order, gross profit) appear only for the Owner and Manager: the database omits them for order staff, and the page also drops them for any role without money access.

**What changed (slice S10).** Under the scorecard, the selected week is compared with the week before. Every part appears only when it has enough data by the S1 rules, and nothing is ever said to cause anything: the annotations are headed "At the same time".

| Part | How it is counted | Who sees it |
| --- | --- | --- |
| Sales break-down | Product sales = completed orders × average order, an exact identity. Each part's change is shown, and its share of the movement is its size on a log scale over both parts. Shown only when both weeks are fully counted and each has at least 10 completed orders (the S1 money rule). | Owner and Manager |
| Website break-down | Visits that ended in an order = visits × conversion, also exact. Shown only when both weeks are fully counted and conversion passes the S1 rate rule. | All staff |
| Products and categories that moved | Units on completed, paid, non-demo orders, by completion time, against the week before (the same rule as the scorecard). Listed only when the S1 count rule has enough data **and** says the change is beyond normal ups and downs; at most 5, biggest change first. Product sales in TZS use the scorecard's discount allocation. | Units: all staff. TZS: Owner and Manager |
| Activity Log | Changes a customer would see, dated in Dar es Salaam time: the website published, a product's price or website visibility, a delivery zone's fee, the announcement or promotion banner. One line per thing per day. | Owner and Manager (the Activity Log's own permission) |
| Stock-outs | The top 20 sellers' days with nothing available, rebuilt from stock movements exactly as the scorecard's stock-out row is (demo orders removed). Products are named only when their days add up to the scorecard's total; otherwise only that total is shown. | All staff |
| Holidays | The reviewed holiday list. | All staff |

It reads existing tables as the signed-in staff member; no database change was needed. A failed read shows "Data unavailable · Try again", never an empty "nothing changed".

## Progress data

The [weekly and daily reader](../../src/lib/admin/progress.ts) returns consecutive Dar es Salaam periods, oldest first, including the current unfinished period. The defaults are 13 weeks and 35 days. Maximum requests are 104 weeks and 730 days. A failed request or inconsistent history returns `null`. The reader passes each metric's coverage and sample to the S1 verdict library. A completed period with a known zero can be a baseline. A missing period cannot.

**Start dates.** Only the Owner can edit `trading_since` in the shop. An empty date uses the local date of the first paid, completed non-demo order. Without either, trading measures are unavailable. The Lead sets `web_counts_from` after clean counting is verified. Until set, website measures are unavailable. Progress starts website observation at the later of that date and the first accepted event, subject to retention. A period spanning that start is partial. Fully excluded periods return null. Overlapping windows count once, and their reasons stay private. Paid sales remain independent of website tracking.

**Demo activity.** All Progress measures exclude demo orders, including their placement links, cost lines, delivery attempts and issue reports. A flag records whether the database contains any demo orders. The separate Website Journey reports retain their existing rules.

| Progress measure | How to read it |
| --- | --- |
| Orders placed and cancellation rate | Count placements that have not been cancelled. Divide cancellations in the placement cohort by all placements in that cohort. |
| Completed orders and product sales | Use paid completions by completion time. Sales are merchandise subtotals less discounts. Divide by completions and round to whole TZS for average order value. |
| Revenue collected | Sum payments by payment time, including delivery and excluding cancellations. The sample is the number of payments. |
| Gross profit | Use the dashboard's whole-shilling allocation of discounts across lines. Subtract captured costs from discounted sales of lines with known costs. Show profit only when those lines cover at least 80% of discounted sales. Missing costs never become zero costs. |
| Visits and conversion | Count distinct sessions with an eligible event. Divide sessions with a placement by visits. A session spanning several days counts once in a week. |
| Add to cart and checkout completion | Among sessions viewing a product, count those also adding an item. Among sessions reaching checkout, count those also placing an order. Each ratio counts each eligible session once per period. |
| Search misses | Divide searches returning zero results by all searches. |
| Buyers | Count the first paid completion for each phone across its non-demo history as a new buyer. Returning share is the fraction of completions that are subsequent orders. No phone leaves the function. |
| Service times | Progress and Goals count elapsed minutes from placement to confirmation only for orders placed while open. The current schedule applies to all dates. The default is Monday through Saturday, 08:00 inclusive to 18:00 exclusive in Dar es Salaam. Four-week medians pool individual orders. Total time runs from placement to paid completion by completion date. |
| Order speed | Weekly median and 80th percentile interpolate between individual elapsed times. Confirmation, preparation and dispatch use the week of placement, confirmation and preparation respectively. Delivery runs from dispatch to paid completion. Delivery and total use the completion week. Missing or reversed timestamps and demo orders are excluded. |
| Outside opening hours | By placement week, count confirmations by the end of the first 60 open minutes after placement. Skip closed days. Only deadlines already reached enter the fraction. Show counts alone below 30 due orders. For a Monday 23:00 order under the default schedule the deadline is Tuesday 09:00. Waiting alerts use the same open minutes. |
| First-time delivery | Group each order by its first recorded dispatch. Count completed orders without a failed attempt over all dispatched orders. A retry does not create a new first dispatch. |
| Issues per 100 completions | Divide reports filed in the period by paid completions and multiply by 100 for display. Several issues may concern one order. |
| Stock-out days | Rank the top 20 products by units sold in the trailing 28 days at each period end. Count each product once per local day with a recorded interval of zero or negative available stock at the main location. Sum these product-days. |

Only the Owner and Manager receive the money group, including cost coverage. A rate with no denominator, a median with no timed orders and an average with no completions have no value. The reader checks full days for potential gaps using eligible storefront orders and prior covered same weekdays in the requested history. It withholds verdicts on affected periods.
