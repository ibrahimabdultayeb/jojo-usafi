# Analytics plan: deeper insight and progress tracking

*Research and plan only · 20 December 2026 · Status: proposed for Owner approval.
No app code was changed and no migration was run. Local database queries were read-only.*

## Part 1. Summary for the Owner (one page)

You asked: *"I want to be able to track my progress, make sure I'm doing better and not worse."*
Today the admin tells you **what happened** in a period. It does not yet tell you **whether that is
good**. Last week you might have had 31 orders: is that better than usual, or just normal ups
and downs? The plan below answers that honestly, and adds the views that help you run the shop
day to day.

### My top 5 recommendations

1. **A new Progress page with a weekly scorecard.** Every Monday you see last week next to the
   week before and next to your **typical week** (the middle value of your last 4 weeks). Each
   number gets a clear verdict, **Better, Same, Worse or Too early to tell**, with one plain
   sentence saying why. It also explains what changed, for example *"Visits up 20% but fewer
   visitors ordered, so the extra traffic did not turn into sales."* You can set goals
   ("60 completed orders in January") and see records and streaks.
   *Why first:* this is exactly what you asked for, and it uses data the shop already records.
2. **A morning briefing at the top of the Overview.** 3 to 5 short sentences on what matters
   today: orders waiting and for how long, yesterday compared with a normal day, what is about to
   run out, deliveries and cash to collect. Each sentence links to the right screen.
   *Why:* it is the first thing you and your staff see on your phones, and it takes seconds to read.
3. **Never run out of what sells.** A reorder list that says *"Multix 5L will run out in about 5
   days. Order 24 more by Wednesday."* It also gives an alert when a product is **out of stock but
   people are still looking at it**, and a list of slow movers tying up cash.
   *Why:* an empty shelf loses sales you never see. In the test data one dishwashing liquid was
   viewed 248 times while out of stock.
4. **Know your regular customers.** Cleaning products run out and get bought again. The plan shows
   how many customers come back, how often they usually reorder, and **who is due to reorder
   now**, so staff can follow up on WhatsApp with customers who agreed to hear from you.
   *Why:* repeat customers are the cheapest sales you will ever make.
5. **See where visitors really come from, and where they give up.** Today almost every visit shows
   as "direct", because WhatsApp hides where a link was opened. Special links for your WhatsApp
   Status, broadcasts, Instagram bio and flyers will show which ones bring buyers. The funnel
   (visit, product, cart, checkout, order) is then split by source, phone or computer, and
   English or Kiswahili, so you can see where people drop off.
   *Why:* WhatsApp and Instagram are where you promote the shop. This shows what actually works.

### Before any of this: clean numbers

Progress tracking is only as good as what it counts. Three fixes come first, and they are small:

- **Staff and test visits must not count.** The local test database recorded 4,055 "visits" in
  about a day, 1,289 of them in a single hour. They were automated tests, not customers. The same
  thing can happen on the live site when staff or testers browse it. The fix skips automated
  browsers and staff phones. It also lets the Lead mark a test window so it shows as "not
  counted" rather than as customers.
- **Demo orders never count** towards progress. They are already clearly marked.
- **Checkout is counted only when the cart has something in it.** In the test data, 412 of 435
  "checkout" visits never added anything to a cart.

If these ship by **Sunday 27 December**, the first clean week is **28 Dec to 3 Jan**.

### When will the verdicts start?

Website tracking began on **Saturday 19 December**. Until there is enough history, the page will
say **"Too early to tell"** instead of showing big, meaningless percentage swings. Days that were
not tracked are shown as "not tracked", **never as zero**.

| From | What you will see |
|---|---|
| Now | Plain counts, with "Too early to tell" on every verdict |
| Mon 11 Jan 2027 | First week-against-week verdicts (4–10 Jan against 28 Dec–3 Jan, which carries a New Year note) |
| Mon 1 Feb 2027 | The "typical week" baseline from your first 4 clean weeks. Records and streaks begin |
| Mon 1 Mar 2027 | First month-against-month verdicts (February against January) |

These dates assume the clean-counting fixes are live by 27 December. If they slip, every date
moves back by the same number of weeks. Weeks counted before the fix stay visible, marked
"before clean counting", but they are never used to judge you.

Order-based numbers start counting from the day the shop really starts trading (you set that
date). The live shop had 0 stock at launch, so weeks before trading show as "not trading yet",
not as bad weeks.

### What stays the same

There are **no outside trackers** (no Google Analytics, no Facebook pixel) and **no new personal
information** about customers. Everything is worked out from what the shop already records.
Money figures stay visible to the Owner and Manager only. Every new screen comes in English and
Kiswahili.

### What I need from you

The decisions are listed in [Part 7](#part-7-decisions-for-the-owner). The most important ones:
your trading start date, whether to remember "has visited before" on a phone (no ID, just yes or
no), and whether checkout should ask customers if they want WhatsApp reminders.

## Part 2. What data really exists

Everything below was read from the code and migrations on this branch. The numbers in §2.7 come
from read-only queries on the **local** database ([data-probe.sql](data-probe.sql)). The local
database holds 262 demo orders plus test traffic, so it shows the **shape** of the data, not the
shop's real trading.

### 2.1 Website tracking: `public.web_events`

Source: [20261220120000_web_analytics.sql](../../../supabase/migrations/20261220120000_web_analytics.sql),
[tracker.ts](../../../src/lib/analytics/tracker.ts), [StorefrontEvents.tsx](../../../src/lib/analytics/StorefrontEvents.tsx),
[search.ts](../../../src/lib/analytics/search.ts), rules in [DEFINITIONS.md](../../analytics/DEFINITIONS.md).

| Field | What it holds | Notes that matter for this plan |
|---|---|---|
| `event` | `session_start`, `page_view`, `product_view`, `search`, `cart_add`, `cart_remove`, `checkout_start`, `order_placed` | `checkout_start` fires on **any** view of `/checkout`, even with an empty cart |
| `session_id` | Random ID per **browser tab** (sessionStorage) | No visitor ID, so **"returning visitor" cannot be measured today** |
| `occurred_at` | Server receipt time | Times are converted to Dar es Salaam (EAT) for reports |
| `path`, `locale` | Storefront route; `en` or `sw` | Landing page = first `page_view` of a session |
| `product_id`, `sku`, `category` | Resolved server-side from the public shelf | Lets us join to stock and sales |
| `quantity` | On cart add/remove | |
| `search_query`, `search_results` | Query only if every word is in a fixed shopping vocabulary; otherwise `null` but still counted | In the local data **79 of 86 zero-result searches had no label**, so the shop cannot see what was missing |
| `source` | `direct`, `search`, `social`, `referral`, `campaign` | Any `utm_source` becomes "campaign" with no detail. WhatsApp often opens links with no referrer, so **most WhatsApp visits look "direct"** |
| `device` | `mobile` (<768 px), `tablet`, `desktop` | From first viewport width |
| `order_id` | Only on `order_placed`, only for a real storefront order | One event per order (unique index) |

**Coverage and limits.** `jojo_private.web_coverage.started` holds the first accepted event
(local: 19 Dec 2026, 04:45 EAT). Events older than 13 months are deleted by
`jojo_cleanup_web_events()`. DEFINITIONS.md says this must run daily, but nothing schedules it yet.
`jojo_private.web_limits` caps traffic at 120 events per session per minute and 6,000 events per
minute in total. Do Not Track, Global Privacy Control and Save-Data switch tracking off. The
client-side [`coverage()`](../../../src/lib/admin/journey.ts) helper already labels a range
*covered*, *partial*, *untracked* or *expired*.

**Seven report functions** exist, all limited to staff, with money only for Owner and Manager:
`jojo_analytics_overview` (sessions, sessions with an order, conversion, completed orders and AOV,
current against previous), `_sources_devices`, `_top_pages` (landing pages), `_searches`, `_funnel`
(strict order: view → add → checkout → order), `_products` (views, adds, units bought per SKU and
category) and `_customers` (new, returning and repeat purchasers). All take the same filters:
category, zone, source and device.

**Unused:** the older `public.analytics_events` table (0 rows). It is not part of this plan.

### 2.2 Orders, payments, deliveries, zones

| Table / function | What we can use |
|---|---|
| `public.orders` | `placed_at`, `confirmed_at`, `preparing_at`, `dispatched_at`, `completed_at`, `cancelled_at`, `failed_at`, `paid_at`; `state`; `payment_preference` (cash or mobile money on delivery) and the actual `payment_method`; `subtotal_tzs`, `discount_tzs`, `delivery_fee_tzs`, `total_tzs`; `delivery_zone_id`/`_name`; `cancellation_reason`, `delivery_failure_reason` (latest only); `channel` (`storefront` or `demo`); `locale` (language of the order); `customer_phone_e164` |
| `public.order_items` | SKU, quantity, line total and `unit_cost_tzs` captured at sale (staff cannot read cost; definer functions can) |
| `public.order_events` | Append-only history. **Every** failed attempt is a `delivery_failed` event whose summary is "Delivery failed: *reason*", so failures can be counted per attempt even after a retry. `state_changed → out_for_delivery` counts dispatch attempts |
| `public.delivery_zones` | Slug, name, fee, free delivery, active |
| `public.jojo_dashboard_lines` (view) | Per completed line: sales after discount and cost, so profit |
| `jojo_dashboard_summary / _timeseries / _best_sellers` | Period totals, per-day series, best sellers with `days_of_cover` (30-day sales pace) |
| Picklists in [model.ts](../../../src/lib/admin/model.ts) | Failure reasons: nobody at the address, customer postponed, wrong or unclear address, customer refused, other. Cancellation reasons: 8 options |

**Limits.** There are no "orders by WhatsApp message only". If a customer orders by chat and staff
never enter it, that sale is invisible to every number here (see decision D7). Preferred delivery
time is free text inside `delivery_instructions`. There is no promised delivery date, so
"on-time delivery" cannot be measured; delivery *speed* can.

### 2.3 Stock

| Table | What we can use |
|---|---|
| `public.inventory` | `on_hand`, `reserved`, `available` (derived), `last_counted_at` per product |
| `public.inventory_movements` | Append-only ledger: `receipt`, `sale`, `reservation`, `reservation_release`, `returned_delivery`, `damage_loss`, `stock_count`, `correction`, each with `on_hand_after` and `reserved_after`. **This lets us rebuild when each product was out of stock**, which is needed for honest sales pace and for "lost sales" |
| `public.products` | `low_stock_threshold`, `supplier_id`, `lifecycle` |
| `public.suppliers` | Exists, but has **no lead time** (how many days an order takes to arrive) |
| `public.product_costs` | Cost price history (Owner and Manager), used for stock value and profit |

### 2.4 Customers

`public.customers` holds phone (the identity), name, `first_ordered_at`, `last_ordered_at` and
`marketing_opt_in`. **Checkout never sets `marketing_opt_in`**: locally 0 of 58 customers have it.
Purchase history comes from completed, paid orders grouped by phone, exactly as
`jojo_analytics_customers` already does. Shared phones and changed numbers make this an estimate.

### 2.5 Issues and the Activity Log

- `public.order_issues`: customer-reported problems (`damaged`, `wrong_item`, `missing_item`,
  `other`), open or resolved, with timestamps.
- `public.audit_events` (Activity Log): `product.updated` (prices, visibility, stock threshold),
  `delivery_zone.updated` (fees), `settings.updated`, `website.publish`, logo and media changes,
  `order.delivery_retry`. **This is what lets the plan say "you changed the price of X on
  Tuesday"** next to a change in sales.

### 2.6 What the screens show today (do not duplicate, deepen)

| Screen | Shows today | What this plan adds |
|---|---|---|
| **Overview** (`/admin`) | Greeting; action strip (orders waiting per stage, cash to collect); "At a glance": revenue KPI, completed orders, AOV, **Sessions**, **Purchase conversion** with previous period; trend chart; order pipeline with median time per stage; best sellers; stock watch (<7 days of cover); deliveries queue; sales by zone; payment mix; health | Morning briefing and alerts at the top; a "This week" progress card; verdict rules on the existing deltas, so small numbers say "Too early" instead of ▲150% |
| **Website Journey** (`/admin/more/analytics/website-journey`) | Filters (category, zone, source, device); totals; coverage timeline; sources; devices; funnel with drop-off; landing pages; top searches; searches with no results; product and category rankings (views, adds, bought); buyers (new, returning, repeat rate) | Tagged links (WhatsApp, Instagram and others), funnel split by dimension, exit pages, products viewed but not added, out-of-stock-but-viewed, abandoned checkouts, search trend, returning visitors (if approved) |
| **Reports** (`/admin/more/analytics`, Owner and Manager) | Money for today, 7, 30 and 90 days; all-time order endings; payment counts; top 8 products; out-of-stock and low-stock lists; photography gaps | Stock forecast and reorder list, slow movers, delivery by zone and reason, speed trends, regular customers and reorder timing, customer value, best days and hours |
| **New: Progress** | — | Weekly and monthly scorecard, verdicts, what changed, goals, records, streaks |

### 2.7 What the local data shows (sample data, not real trading)

| Finding | Local number | What it means for the plan |
|---|---|---|
| Test traffic looks like customers | 4,055 sessions in about 27 hours; 1,289 in one hour (11:00); 78% saw one page; 99.4% "direct" | Exclude automated browsers, staff devices and marked test windows **before** any baseline (slice S0) |
| Checkout over-counted | 435 sessions "started checkout"; 412 never added to cart, only 14 added before checkout | Count checkout only with a cart; "abandoned checkout" must require a cart (S0, F15) |
| Search misses are hidden | 157 searches; 79 (50%) unlabelled; 86 found nothing, and 79 of those were unlabelled | Grow the vocabulary safely (F14) |
| Out of stock but viewed | Dishwashing Liquid Lime Fresh (EP02-B02): 248 views, 1 add, 0 available | Alert (F3) |
| Viewed, rarely added | Car Wash Shampoo (EP16-A02): 167 views, 0 adds. EP01-C02: 306 views, 5 adds; the same detergent in EP01-C06 had 226 adds from 658 views | Product opportunities (F12) |
| Tracking catches orders | 7 storefront orders since tracking, 7 `order_placed` events | A "tracking health" check (F3) can watch this ratio |
| Order speed (demo) | Median 36 min to confirm, 18 to prepare, 33 to dispatch, 66 to deliver; 150 min in total | Speed trends work with today's data (F11) |
| Delivery (demo) | 224 dispatched; 210 delivered first time (94%); 11 failed attempts, across 4 zones | Per-zone success works today (F10). The demo reason wording differs from the picklist, so grouping must map text to reasons |
| Repeat buying (demo) | 43 of 50 buyers bought again; median 11.5 days between orders (middle half 4 to 25 days) | Reorder timing works (F5). Real figures will be lower |
| Busiest day and hours (demo) | Saturday 68 orders, Sunday 14; most orders between 08:00 and 17:00 | Best days and hours (F19) need about 4 real weeks |
| Activity Log | 6 website publishes, 24 product edits, 9 zone edits | "What changed" annotations (F7) |
| Marketing consent | 0 of 58 customers | WhatsApp follow-up needs a consent tick box (decision D3) |

### 2.8 Data-quality problems to fix first

| # | Problem | Fix (smallest version) | Slice |
|---|---|---|---|
| DQ1 | Automated test browsers counted as visitors | Tracker skips when `navigator.webdriver` is true | S0a |
| DQ2 | Staff browsing the live shop counted | Admin sign-in sets a device flag `jojo.staff-device` in localStorage (just "1", no ID). The tracker skips while it is set. Settings has a "Count this device" switch | S0a |
| DQ3 | Past test windows can't be removed | `jojo_private.web_exclusions(from, to, reason)`, entered by the Lead. Reports treat those hours as **not tracked**, not zero | S0b |
| DQ4 | `checkout_start` without a cart | Fire only when the cart has at least one line | S0a |
| DQ5 | Demo orders in totals | All progress functions use `channel <> 'demo'` and show a note while demo data exists | S2 |
| DQ6 | Failure and cancellation reasons stored as free English text | Reporting maps known texts to reason codes, and anything else to "Other". Optional later: also store a code in the event payload | S12 |
| DQ7 | The 13-month cleanup is not scheduled | Lead schedules `jojo_cleanup_web_events()` daily, alongside the weekly snapshot | S22 |
| DQ8 | WhatsApp visits look "direct" | Tagged links (F6) | S0c, S14 |

## Part 3. Honesty rules for every number

These rules apply to every feature in Part 4. They live in one small, tested library (slice S1),
so every screen judges numbers the same way.

### 3.1 Periods and coverage: never treat a gap as zero

- A **week** runs Monday 00:00 to Sunday 24:00, Dar es Salaam time (EAT). A **month** is a
  calendar month in EAT. A **day** is midnight to midnight in EAT.
- Every period gets a coverage state **per family of metrics**. Website metrics depend on tracking.
  Order and stock metrics depend on trading.

| State | When | What the screen shows | Verdict? | Used in "typical"? |
|---|---|---|---|---|
| **Covered** | Whole period tracked (website) or trading (orders) | The number | Yes | Yes |
| **Partial** | Tracking or trading started mid-period, or excluded test windows add up to more than 3 hours in the week (shorter ones only add a footnote) | The number + "partial week" | No | No |
| **Not tracked** | Before tracking began, or wholly inside an excluded window | "Not tracked" (hatched bar) | No | No |
| **Not trading yet** | Before the Owner's trading start date | "Not trading yet" | No | No |
| **Before clean counting** | Website weeks before S0a went live (staff and test visits may be mixed in) | The number, greyed, + "before clean counting" | No | No |
| **Expired** | Website events older than 13 months (deleted) | "Older records not kept" (unless a weekly snapshot exists, see F9) | — | Only from snapshots |
| **Possible gap** | A covered day with zero recorded visits while storefront orders arrived, or zero visits when a typical same weekday has 20 or more | The number + "possible tracking gap" | Withheld until the Lead confirms the day or marks it excluded | No |

The existing [`coverage()`](../../../src/lib/admin/journey.ts) helper already does the first four
for a date range. S1 extends it to per-week and per-day cells. Charts draw untracked days as a gap
in the line, **never as a drop to zero**.

### 3.2 Minimum samples and the "normal wobble" band

With small numbers, change is mostly luck. Moving from 4 orders to 6 is "+50%", but it is not
news. A verdict is given only when (a) there is enough data and (b) the change is bigger than
normal week-to-week wobble.

| Kind of number | Examples | Enough data when… | A real change when… |
|---|---|---|---|
| **Count** | Orders, completed orders, visits, new buyers, units | The larger of the two values is at least **10** | The gap is at least **2 × √(a + b)** (about 95% sure) **and** at least 10% |
| **Rate** | Conversion, add-to-cart rate, first-time delivery success, cancellation rate | Each period has at least **30** in the denominator **and** at least **5** expected of the rarer outcome (orders, for conversion; failures, for delivery success) | A two-proportion test gives z ≥ 2 **and** the relative change is at least 10% |
| **Median time** | Time to confirm, placed-to-delivered | At least **10** orders in each period | The change is at least 20% **and** at least 10 minutes |
| **Average money** | Average order (AOV) | At least **10** completed orders in each period | The change is at least 10% **and** at least TSh 1,000 |
| **Money total** | Product sales, revenue, gross profit | At least **10** completed orders in each period | The change is at least 15%. "What changed" then says whether it came from more orders or bigger orders |

Plain examples for the Owner:
- 20 orders one week, 26 the next: **Same** (normal wobble). 20 then 36: **Better**.
- With about 300 visits a week, conversion must move from 2% to about 5% before a single week can
  be called Better. So when a week is too small, the rule **widens the window automatically**:
  *"Too early to judge one week. Over the last 4 weeks: Same as the 4 weeks before."*
- About 1 verdict in 20 can still be luck. That is why the headline compares with the **typical
  week** and not just last week.

### 3.3 The verdict and its reason

| Verdict | Symbol and colour | Meaning | Example reason (EN) | Example reason (SW, needs review) |
|---|---|---|---|---|
| **Better** | ▲ or ▼ in green (the arrow shows the number's direction; green means good) | A real change in the good direction | "46 completed orders against a typical 28. The best week since tracking began." | "Maagizo 46 yaliyokamilika, kawaida ni 28. Wiki bora tangu ufuatiliaji uanze." |
| **Same** | ● grey | Within normal wobble | "31 against a typical 28. Within normal ups and downs." | "31, kawaida ni 28. Ni ndani ya mabadiliko ya kawaida." |
| **Worse** | ▼ or ▲ in amber (red stays for problems needing action now) | A real change in the bad direction | "Median time to confirm 74 min against a typical 35." | "Muda wa kati wa kuthibitisha dakika 74, kawaida ni 35." |
| **Too early to tell** | ○ grey outline | Not enough data | "Only 6 completed orders. At least 10 are needed to judge." | "Maagizo 6 tu yaliyokamilika. Yanahitajika angalau 10 kuamua." |
| **Not tracked** / **Not trading yet** | Hatched | No data for that time | "Website tracking began on 19 Dec." | "Ufuatiliaji wa tovuti ulianza 19 Des." |

Each metric declares whether **higher is better** (orders, conversion) or **lower is better**
(time to confirm, failed deliveries, cancellations, stock-out days, abandoned checkouts).

Reason sentences are **whole-sentence templates per language**, never words glued together.
Kiswahili agreement changes with the noun class (agizo 1 / maagizo 5; bidhaa 1 / bidhaa 5), so
each template has singular and plural forms, using the existing `CountLabel`/`fill` helpers.

### 3.4 What "typical" means

- **Typical week** = the **median** (middle value) of the 4 most recent *covered* weeks before the
  week being judged. The median is used because one unusual week (a holiday, a promotion)
  barely moves it.
- With only 2 or 3 covered weeks the page shows "typical (2 weeks)" and stays cautious. With 0 or
  1 weeks there is no typical value; the comparison falls back to "previous week" or "Too early".
- **Headline verdict** = against typical when it exists, otherwise against the previous week. Both
  comparisons are always shown.
- **Typical month** = median of the 3 previous covered months. Monthly views also show
  **month-to-date pace**: days 1 to *n* of this month against days 1 to *n* of last month.
- **Typical day** (for the briefing) = median of the last 4 covered **same weekdays**. A Saturday
  is compared with Saturdays, because Saturdays and Sundays differ a lot (demo data: 68 against 14).
- **Holiday weeks** (Tanzanian public holidays, plus Eid dates confirmed each year) carry a
  "holiday week" tag. They are left out of the typical value whenever at least 2 non-holiday
  covered weeks exist. The holiday list is a small reviewed file, not a guess.

### 3.5 What never counts

- **Demo orders** (`channel = 'demo'`), in every progress number. A note appears while any exist.
- **Excluded test windows** (DQ3), which show as not tracked.
- **Automated browsers and staff devices** from slice S0a onwards.
- Sales rules stay as already defined: cancelled orders are never sales, completed means
  completed **and paid**, and delivery fees are not product sales (see
  [DEFINITIONS.md](../../analytics/DEFINITIONS.md) and [ADMIN-OVERVIEW-PLAN.md §3](../ADMIN-OVERVIEW-PLAN.md)).
  New definitions are added to DEFINITIONS.md in the same slice that introduces them.

### 3.6 Privacy

- No third-party scripts, pixels or analytics services. Every number is computed inside the shop's
  own database.
- No new personal data. Tagged links store a **label from a fixed list** (for example
  `wa-status`), never free text. The optional "has visited before" flag (F20) is a yes or no on the
  phone itself, with **no ID**, and only if the Owner approves it.
- Customer lists (F5) appear only to roles that can already see customers (`customers.view`), and
  in the first version only to the Owner and Manager. They show no new fields, and spend totals
  stay Owner and Manager only, as fixed in QA F01.
- Do Not Track, Global Privacy Control and Save-Data continue to switch website tracking off.

### 3.7 Who sees what (applies throughout)

| | Owner | Manager | Order staff |
|---|---|---|---|
| Counts, rates, times, stock levels, verdicts on those | ✓ | ✓ | ✓ |
| Money (sales, revenue, AOV, profit, stock value, customer spend) | ✓ | ✓ | ✗ |
| Set goals, mark test windows, settings | Owner (Manager: decision D5) | see D5 | ✗ |

As today, this is enforced **inside the database functions** (money keys are only returned for
Owner and Manager), not just hidden on screen.

## Part 4. Features, ranked by value for Jojo Usafi

Ranked by how much each helps a small Dar es Salaam shop that takes orders on the website, gets
paid in cash or mobile money on delivery, talks to customers on WhatsApp and runs from phones.
"O/M" means Owner and Manager.

| Rank | Feature | Question it answers | Today's data? | Lives on | Who |
|---|---|---|---|---|---|
| F1 | Weekly scorecard with verdicts | Am I doing better or worse than usual? | ✅ (+1 date setting) | **Progress** (+ Overview card) | All; money O/M |
| F2 | Morning briefing | What matters today? | ✅ | **Overview** (top) | All; money O/M |
| F3 | Alerts | Is something going wrong right now? | ✅ | **Overview** | All |
| F4 | Run-out forecast and reorder list | What will run out, and what should I order by when? | ✅ (+lead time setting) | **Reports** (+ Overview stock card) | All; value O/M |
| F5 | Regular customers and reorder timing | Who comes back, how often, who is due now? | ✅ | **Reports** | O/M |
| F6 | Tagged links (WhatsApp, Instagram, flyers) | Which of my promotions bring buyers? | ➕ small tracker + 1 column | **Website Journey** | All; sales O/M |
| F7 | "What changed" explanations | Why did this week go up or down? | ✅ | **Progress** | All; money O/M |
| F8 | Goals | Am I on track for my target? | ✅ (+1 small table) | **Progress** (+ Overview card) | All see count goals; money O/M; Owner sets |
| F9 | Records and streaks | What are my best results; am I keeping good habits? | ✅ (snapshot table after month 12) | **Progress** | All; money O/M |
| F10 | Delivery success by zone and reason | Where and why do deliveries fail? | ✅ | **Progress** (Service) | All |
| F11 | Order speed trends | Are we getting faster at confirming, preparing, delivering? | ✅ (+opening hours setting) | **Progress** (Service) | All |
| F12 | Product opportunities | What gets looked at but not bought? | ✅ | **Website Journey** | All |
| F13 | Funnel by source, device, language, landing page, category | Where do people give up, and is it worse for some? | ✅ | **Website Journey** | All |
| F14 | Searches with no results | What do people want that I don't sell? | ⚠️ partly; small vocabulary change | **Website Journey** | All |
| F15 | Abandoned checkouts | Who starts checkout with a cart but doesn't order? | ✅ (cleaner after S0a) | **Website Journey** | All |
| F16 | Monthly scorecard and month-to-date pace | Is this month better than last? | ✅ | **Progress** | All; money O/M |
| F17 | Customer value and first-order cohorts | What is a customer worth; do new ones return? | ✅ | **Reports** | O/M |
| F18 | Slow movers and stock-out days | What stock is sitting still; how often were best sellers missing? | ✅ | **Reports** | O/M |
| F19 | Best days and hours | When do people order and browse? | ✅ (needs ~4 real weeks) | **Reports** | O/M |
| F20 | New and returning visitors | Do visitors come back to the website? | ➕ needs Owner approval + small tracker change | **Website Journey** | All |

The Progress page sits at `/admin/more/analytics/progress`, next to Reports and Website Journey.
A "This week" card on the Overview links to it, so on a phone it is one tap from the home screen.

---

### F1. Weekly scorecard with verdicts

| | |
|---|---|
| **Question** | Am I doing better or worse than usual this week? |
| **Data source** | New `public.jojo_progress_weeks(p_weeks int default 13)`. It is security definer and staff only; money keys are returned only for O/M, like `jojo_dashboard_summary`. It reads `orders` (non-demo), `jojo_dashboard_lines`, `order_events`, `order_issues`, `web_events` + `web_coverage` + `web_exclusions` (S0b), and `inventory_movements`. It returns **one row per week**: each metric's value, its sample size and the week's coverage state per family. Verdicts are worked out by the S1 library, not in SQL, so they are unit-tested in one place |
| **Today's data?** | Yes. The only new storage is a one-row `progress_settings`: `trading_since` (set by the Owner, defaulting to the first non-demo completed order) and `web_counts_from` (set by the Lead to the Monday after S0a goes live) |
| **Where** | Progress page (main view), plus a "This week" card on Overview showing 3 headline verdicts |
| **Who** | All staff. Sales rows are O/M only |
| **Kiswahili** | Maendeleo · Kadi ya matokeo ya wiki · Wiki iliyopita · Wiki ya kabla yake · Wiki ya kawaida · Imeimarika / Kama kawaida / Imedorora / Bado ni mapema kusema · Wiki ya sikukuu |

Scorecard rows. Each has a kind (§3.2) and a direction (↑ higher is better, ↓ lower is better):

| Group | Metric | Definition | Kind | Dir. | Who |
|---|---|---|---|---|---|
| Sales | Product sales | Line totals less discount, completed and paid, by completion date (as Overview) | money total | ↑ | O/M |
| | Revenue collected | `total_tzs` by `paid_at`, not cancelled (as Overview) | money total | ↑ | O/M |
| | Average order | Product sales ÷ completed orders (one AOV definition, QA F01) | average money | ↑ | O/M |
| | Gross profit | Shown only when cost coverage ≥ 80%; otherwise "add cost prices" | money total | ↑ | O/M |
| Orders | Orders placed | Placed, not cancelled | count | ↑ | All |
| | Completed orders | Completed and paid | count | ↑ | All |
| | Cancellation rate | Cancelled ÷ placed | rate | ↓ | All |
| Website | Visits | Distinct sessions | count | ↑ | All |
| | Conversion | Sessions with an order ÷ sessions | rate | ↑ | All |
| | Add-to-cart rate | Sessions with an add ÷ sessions that viewed a product | rate | ↑ | All |
| | Checkout completion | Sessions with an order ÷ sessions that reached checkout with a cart | rate | ↑ | All |
| | Search misses | Zero-result searches ÷ searches | rate | ↓ | All |
| Customers | New buyers | First completed order ever | count | ↑ | All |
| | Returning buyers' share | Completed orders from returning buyers ÷ completed orders | rate | ↑ | All |
| Service | Time to confirm | Median placed→confirmed, orders placed in opening hours (F11) | median time | ↓ | All |
| | Placed to delivered | Median placed→completed | median time | ↓ | All |
| | First-time delivery | Delivered with no failed attempt ÷ dispatched (F10) | rate | ↑ | All |
| | Issues reported | Order issues per 100 completed orders | rate | ↓ | All |
| Stock | Stock-out days, top 20 sellers | Days in the week with available ≤ 0, summed over the 20 best sellers of the last 28 days | count | ↓ | All |

On a phone the first screen shows **6 headline rows**: completed orders, product sales (O/M) or
orders placed (order staff), visits, conversion, time to confirm and first-time delivery. "Show
all" opens the rest.

The same verdict rules replace the plain ▲/▼ percentages on today's **Overview KPI cards**, so a
move from 2 to 5 orders reads "Too early to tell" instead of "▲150%". This needs no new data.

### F2. Morning briefing

| | |
|---|---|
| **Question** | What matters today, in 30 seconds? |
| **Data source** | Built on the server in a new `src/lib/admin/briefing.ts` from existing readers: `jojo_dashboard_summary().now` (orders waiting), the oldest waiting order (`orders.placed_at` where state is `new` or `awaiting_confirmation`), a new `jojo_progress_days(p_days)` (yesterday against the typical same weekday), the F4 forecast (or today's `getDashboardStock`), `jojo_alerts()` (F3) and `getDashboardDeliveries` (today's queue; cash to collect for O/M) |
| **Today's data?** | Yes. No new tracking |
| **Where** | Overview, at the very top, above the action strip |
| **Who** | All staff. Money phrases (cash to collect, sales) O/M only |
| **Kiswahili** | Leo kwa ufupi · full-sentence templates (below) |

How it chooses what to say: at most **5 sentences**, picked in this order, skipping any with
nothing to say.

1. **Waiting now:** *"3 orders are waiting to be confirmed. The oldest has waited 2 hours."*
   SW: *"Maagizo 3 yanasubiri kuthibitishwa. La zamani zaidi limesubiri saa 2."*
2. **Yesterday against a normal day:** *"Yesterday: 9 completed orders, about normal for a
   Saturday."* (Too early: *"Yesterday: 9 completed orders. Too early to say what a normal
   Saturday is."*) SW: *"Jana: maagizo 9 yalikamilika, kama kawaida ya Jumamosi."*
3. **About to run out** (on a Monday, with a 3-day lead time): *"Multix 5L will run out in about
   5 days at the current pace. Order by Wednesday."* SW: *"Multix 5L itaisha baada ya siku 5
   hivi. Agiza kabla ya Jumatano."*
4. **Top alert** (F3): *"Dishwashing Liquid Lime Fresh is out of stock but was viewed 41 times
   yesterday."*
5. **Today's deliveries:** *"6 deliveries today. TSh 86,000 to collect in cash."* (Order staff:
   *"6 deliveries today."*)

On Mondays, sentence 2 becomes the week's headline from F1 and F7: *"Last week was Better: 46
completed orders against a typical 28."* If nothing is notable: *"All quiet: nothing waiting,
nothing running out."* Every sentence links to its screen.

The text comes from **fixed templates, not AI writing**. That keeps it predictable, testable, free
to run and private: no shop data leaves the database.

### F3. Alerts

| | |
|---|---|
| **Question** | Is something going wrong that someone should act on? |
| **Data source** | New `public.jojo_alerts()` returning rows `{kind, severity, subject, figures, since}`, worked out live (no alert table). The rules are below |
| **Today's data?** | Yes. "Running out" gets better with F4's lead time; "search demand" gets better with F14 |
| **Where** | Overview: the top alert feeds the briefing, and an "Alerts (n)" card sits under the action strip. Each alert links to the screen that fixes it |
| **Who** | All staff. Action links respect permissions (for example "Receive stock" needs `products.editStock`) |
| **Kiswahili** | Tahadhari · see the glossary for each alert |

| Alert | Rule (with its minimum sample) | Links to |
|---|---|---|
| **Out of stock but people are looking** | Available ≤ 0 **and** ≥ 10 product views in the last 7 days (or ≥ 3 today) | Product → Receive stock |
| **Running out** | Days left (F4) < supplier lead time + 2 days, and ≥ 5 units sold in 28 days | Reorder list |
| **Orders waiting too long** | `new` or `awaiting_confirmation` for > 60 min during opening hours (from F11's setting; until it exists, Mon–Sat 08:00–18:00) | Orders, filtered |
| **Conversion well below typical** | Last 7 days rated **Worse** under §3.2 (needs ≥ 300 sessions); silent while too early | Website Journey funnel |
| **Deliveries failing in one zone** | ≥ 2 failed attempts in the same zone within 7 days | F10 zone view |
| **Customer issue still open** | An open `order_issues` row older than 24 h | Order issues |
| **People want something you don't sell** | One labelled zero-result search term ≥ 5 times in 7 days | Website Journey searches |
| **Tracking may be broken** | Over 30% of last week's storefront orders (minimum 5) have no `order_placed` event, or a "possible gap" day (§3.1) | Website Journey coverage |

v1 lets a person dismiss an alert "for today" on their own phone (stored on the device). The plan
adds no push messages, SMS or WhatsApp alerts, because those need an outside messaging service.
They can be a later decision.

### F4. Run-out forecast and reorder list

| | |
|---|---|
| **Question** | What will run out soon, how much should I reorder, and by when? |
| **Data source** | New `public.jojo_stock_forecast()`. **Sales pace** = units sold in the last 28 days (completed, non-demo `order_items`) ÷ **days the product was actually in stock** in those 28 days. Stock-out intervals are rebuilt from `inventory_movements.on_hand_after/reserved_after`. **Days left** = `inventory.available` ÷ pace. **Order by** = today + days left − lead time. **Suggested quantity** = pace × (lead time + cover target) − available, rounded up |
| **Today's data?** | Mostly. New: `suppliers.lead_time_days` (nullable), plus `shop_settings.default_lead_time_days` (default 3) and `stock_cover_target_days` (default 14). One small migration |
| **Where** | Reports → "Reorder list". The Overview "Stock watch" card switches to the same pace, so the two screens never disagree. The briefing uses it too |
| **Who** | Quantities and dates: all staff (the Stock watch card is already visible to all). Stock value at cost: O/M |
| **Kiswahili** | Orodha ya kuagiza tena · Itaisha baada ya siku {n} · Agiza kabla ya {tarehe} · Agiza {n} · Muda wa msambazaji kuleta (siku) · Kasi ya mauzo kwa siku |

Why the pace changes: today's `days_of_cover` divides by 30 calendar days. A product that was out
of stock for 20 of those days looks like a slow seller, so it is never reordered. Counting only
in-stock days fixes that. Minimum sample: at least 5 units over at least 7 in-stock days;
otherwise *"Not enough sales yet to forecast."* A product that was out of stock for the whole 28
days uses its last 90 days instead. If there is still no pace, it shows *"Out of stock, no recent
sales pace"* with its view count from F3, so demand is still visible. The live shop starts with 0 stock, so forecasts
appear about 2 weeks after stock is first received.

### F5. Regular customers and reorder timing

| | |
|---|---|
| **Question** | Who are my regular customers, how often do they reorder, and who is due now? |
| **Data source** | New `public.jojo_customer_rhythm()`. It uses completed, paid, non-demo `orders` grouped by `customer_phone_e164`: order count, first and last completion, median gap between orders. It joins `customers` (name, display phone, `marketing_opt_in`, link) and `order_items` (usual products). **Due** = days since the last order ≥ 1.25 × the customer's own median gap (3 or more orders). Customers with only 2 orders use the shop's median gap for the category they bought. Shop-level: share of completed orders from returning buyers, and typical reorder gap per category (e.g. *"5 L detergents: about every 24 days"*), shown only once 20 or more repeat gaps exist |
| **Today's data?** | Yes. No new tracking. Without the consent tick box (decision D3) the list is for insight only; the "Message on WhatsApp" button appears only for customers with `marketing_opt_in = true` |
| **Where** | Reports → "Regular customers", with a link from each row to the existing customer page |
| **Who** | O/M (it sits beside spend figures). Sharing a no-money version with order staff is decision D5 |
| **Kiswahili** | Wateja wa kudumu · Wanaotarajiwa kununua tena · Kwa kawaida hununua kila siku {n} · Mara ya mwisho: siku {n} zilizopita · Amekubali kupokea ujumbe wa WhatsApp |

### F6. Tagged links: where visitors really come from

| | |
|---|---|
| **Question** | Which of my promotions (WhatsApp Status, broadcasts, Instagram, TikTok, flyers) bring visitors who buy? |
| **Data source** | The tracker's `sourceFor()` reads a short `?src=` value (and maps `utm_source`) against a **fixed list**: `wa-status`, `wa-broadcast`, `wa-chat`, `wa-order` (links in order messages), `instagram-bio`, `instagram-post`, `tiktok`, `facebook`, `flyer-qr`, `bag-qr`, `other`. A new column `web_events.campaign` (checked against the same list) is stored on the session's events, first touch only, like `source`. `jojo_ingest_web_events` gets a `p_campaign` argument. The report functions get a `campaign` filter and grouping |
| **Today's data?** | No. It needs a small tracker change, 1 column and 1 function argument. A value not on the list is recorded as `other`, so no free text is ever stored |
| **Where** | Website Journey: "Where visitors come from" shows campaign rows, plus a **Share link** helper. Pick where you will post, which page and which language, then copy the link (a printable QR code can come later) |
| **Who** | All staff can see counts and copy links. Sales by campaign: O/M |
| **Kiswahili** | Viungo maalum vya kushiriki · WhatsApp Status · Ujumbe wa WhatsApp kwa wengi · Gumzo la WhatsApp · Kipeperushi (QR) · Nakili kiungo · Kiungo kimenakiliwa |

Why it matters: in the local data 4,030 of 4,055 visits were "direct". WhatsApp, the shop's main
channel, often opens links without saying where they came from. Tagged links are the only
privacy-safe way to see what each promotion brings in.

### F7. "What changed" explanations

| | |
|---|---|
| **Question** | Why did this week go up or down? |
| **Data source** | Worked out in code from F1's weekly rows. (1) **Break-down of website sales**: sales = visits × conversion × average order. Each part's share of the change is computed (log split), using only the parts with enough data. (2) **Order side**: placed, minus cancelled, minus failed. (3) **Things that changed that week**, from `audit_events` (`website.publish`; `product.updated` touching price or visibility; `delivery_zone.updated` fee; `settings.updated` announcement or promo), from stock-out days of top sellers (F1's stock row, built in S2) and from the holiday list. (4) **Mix shifts** (source, device, language) when large enough |
| **Today's data?** | Yes |
| **Where** | Progress page, under the scorecard. The Monday briefing uses its first sentence |
| **Who** | All staff. Money sentences O/M. Activity entries follow the Activity Log's existing permission |
| **Kiswahili** | Nini kimebadilika · Mambo yaliyobadilika wiki hii · *"Ziara ziliongezeka 40% lakini wachache waliagiza, kwa hiyo ziara za ziada hazikuleta mauzo."* |

Example output: *"Visits up 40% but conversion down from 3.2% to 1.9%, so the extra traffic did
not turn into orders. At the same time: price of Multix 5L changed on Tue; Dishwashing Liquid
Lime Fresh was out of stock for 4 days."* The wording always says **"at the same time"**, never
"because". The screen shows what happened together; the Owner judges the cause.

### F8. Goals

| | |
|---|---|
| **Question** | Am I on track to hit the target I set? |
| **Data source** | New table `public.progress_goals(id, metric, period ('week' or 'month'), starts_on, target, set_by, created_at)`, append-only (a new row replaces the old one; history is kept). The Owner inserts under RLS. Staff read through a function that leaves out money goals for order staff. Each change writes an Activity Log entry `goal.set`. Progress uses F1/F16 values: actual so far, **expected so far** (target × share of the period gone, weighted by the typical weekday pattern once 4 weeks exist, straight-line before that) and *"needs n more per day"* |
| **Today's data?** | Yes, plus 1 small table |
| **Where** | Progress page (goal bars at the top). The Overview "This week" card shows the main goal |
| **Who** | Everyone sees count goals. Money goals O/M. Setting goals: Owner (Manager: decision D5) |
| **Kiswahili** | Malengo · Weka lengo · Uko mbele ya lengo / Uko kwenye mwendo / Uko nyuma ya lengo · Zinahitajika {n} zaidi kwa siku {d} zilizobaki · Lengo lililopendekezwa |

The goal form suggests **typical + 10%**, rounded, so targets are ambitious but realistic. Goals can
be set for: completed orders, product sales, new buyers, conversion, first-time delivery and time
to confirm.

### F9. Records and streaks

| | |
|---|---|
| **Question** | What are my best results so far, and am I keeping good habits going? |
| **Data source** | F1 weekly rows and `jojo_progress_days` daily rows. **Records:** best day, week and month for completed orders, product sales (O/M) and visits; fastest median-confirm week; best first-time-delivery week. **Streaks:** weeks in a row at or above typical completed orders; days in a row with every order confirmed within 60 minutes (opening hours); days without a failed delivery; days with no top-10 seller out of stock. For history beyond the 13-month website retention: new `public.analytics_weekly_snapshots(week_start, metric, value, sample, coverage)`, written weekly by a scheduled function. It holds totals only, no personal data |
| **Today's data?** | Yes for the first 13 months. The snapshot table and its schedule are needed before December 2027 |
| **Where** | Progress page. A new record becomes a briefing sentence on Monday |
| **Who** | All staff. Money records O/M |
| **Kiswahili** | Rekodi · Wiki bora kuliko zote · Rekodi mpya! · Mfululizo: siku {n} / wiki {n} · Mfululizo umesimama (wiki haikufuatiliwa) |

Honesty: records start only after 4 covered weeks, so every early week is not "a record". Partial
or untracked periods **pause** a streak; they neither extend nor break it. A record always names
its period ("week of 18 Jan").

### F10. Delivery success by zone and reason

| | |
|---|---|
| **Question** | Where and why do deliveries fail, and is it getting better? |
| **Data source** | New `public.jojo_delivery_performance(p_from, p_to)`. **Attempts** are `order_events` with `state_changed → out_for_delivery`. **Failures** are `order_events.kind = 'delivery_failed'`, with the reason taken from the summary ("Delivery failed: *reason*") and mapped to the picklist in `model.ts`; unknown text counts as "Other". **First-time success** = completed with no failure event. **Retries** come from `audit_events 'order.delivery_retry'`. **Items not returned** come from the "Failed delivery, items not returned" events. All are grouped by `orders.delivery_zone_id` (name from the snapshot), with the median dispatched→completed time per zone |
| **Today's data?** | Yes. Optional later: also store a reason code in the event payload (DQ6) |
| **Where** | Progress page → Service: overall first-time delivery row, plus a per-zone table with reasons |
| **Who** | All staff (no money) |
| **Kiswahili** | Usafirishaji kwa eneo · Imefika mara ya kwanza · Majaribio · Imeshindikana · Sababu za kushindwa (existing reason labels) · Imetumwa tena · Bidhaa hazikurudishwa |

Minimum sample: a zone's success rate gets a verdict only with 20 or more dispatches in each
period. Below that the table shows counts ("2 of 9 failed") and no percentage. That matters
because the 47 real zones are about to be switched on, and most will be small at first.

### F11. Order speed trends

| | |
|---|---|
| **Question** | Are we getting faster at confirming, preparing and delivering? |
| **Data source** | `orders` timestamps (non-demo). Weekly **median** and **"most orders within"** (80th percentile) for placed→confirmed, confirmed→preparing, preparing→dispatched, dispatched→completed and placed→completed. Time to confirm counts only orders **placed during opening hours**, so an order placed at 23:00 does not look like a slow confirmation. That uses a new `shop_settings.opening_hours` (default Mon–Sat 08:00–18:00, decision D6). Out-of-hours orders are reported separately: *"Confirmed by 09:00 next morning: 90%"* |
| **Today's data?** | Yes, plus 1 setting |
| **Where** | Progress page → Service (weekly trend lines). The Overview pipeline keeps its current-range medians |
| **Who** | All staff |
| **Kiswahili** | Kasi ya kuhudumia maagizo · Muda wa kuthibitisha / kuandaa / kutuma / kufikisha · Mengi hukamilika ndani ya {muda} · Nje ya saa za kazi |

In a WhatsApp shop, customers notice **how fast they hear back** more than almost anything else
staff control. That is why time to confirm is a headline scorecard row.

### F12. Product opportunities

| | |
|---|---|
| **Question** | Which products attract interest but don't sell, and what should I check? |
| **Data source** | Extend `jojo_analytics_products` (or add `jojo_analytics_product_opportunities`) with: sessions that viewed, sessions that added, **add rate**, cart removals, units bought, current `inventory.available`, and any price change in the period (`audit_events`). Flags: **"Viewed often, rarely added"**: 30 or more viewing sessions and an add rate below half the shop's typical add rate (local example: Car Wash Shampoo, 167 views, 0 adds). **"Out of stock while viewed"** (as F3). **"Often removed from cart"**: 5 or more removals and removals at least 30% of adds |
| **Today's data?** | Yes |
| **Where** | Website Journey → Products panel, new "Opportunities" tab. Each row links to the product's admin page |
| **Who** | All staff |
| **Kiswahili** | Fursa za bidhaa · Zinatazamwa sana, haziwekwi kikapuni · Zinaondolewa kikapuni mara nyingi · Imeisha lakini inatazamwa · Angalia picha, bei, maelezo na ukubwa |

Each flag carries a short checklist: photo, price compared with similar items, description in both
languages, pack size. The page suggests what to check; it does not claim to know the cause.

### F13. Funnel by source, device, language, landing page and category

| | |
|---|---|
| **Question** | Where in the buying steps do people give up, and is it worse on phones, in Kiswahili, or from a certain source or first page? |
| **Data source** | New `public.jojo_analytics_funnel_by(p_from, p_to, p_dimension, …same filters)` with `p_dimension` one of `source`, `campaign` (after F6), `device`, `locale`, `landing` (first page; product pages grouped as one), `category`. It uses the **same strict-order logic** as `jojo_analytics_funnel`, so totals match the existing panel. It adds **exit pages**: the last page seen in sessions with no order. Groups with fewer than 30 sessions merge into "Other". The weakest step is highlighted only when it differs from the overall rate under §3.2 |
| **Today's data?** | Yes (campaign once F6 ships) |
| **Where** | Website Journey → Funnel panel: a "Split by" selector, plus a "Where visitors leave" list |
| **Who** | All staff |
| **Kiswahili** | Gawanya kwa: chanzo / kampeni / kifaa / lugha / ukurasa wa kwanza / aina ya bidhaa · Mahali wageni wanapoondoka · Hatua dhaifu zaidi |

Example of what it can reveal: *"Kiswahili visitors add to cart as often as English visitors, but
fewer finish checkout."* That points first at the checkout step (its wording, how delivery fees
show) rather than at the products.

### F14. Searches with no results

| | |
|---|---|
| **Question** | What are people looking for that I don't sell? |
| **Data source** | Existing `jojo_analytics_searches`, plus a weekly trend of the zero-result share and the **unlabelled share** (so the Owner knows how much is hidden). New: grow the safe vocabulary in [search.ts](../../../src/lib/analytics/search.ts). (a) Words from the shop's own catalogue (brands, categories, product names; public, not personal) are added automatically when the site is built. (b) A **reviewed list** of common household-product words and brands sold in Tanzania (English and Kiswahili, e.g. mop, broom, insecticide, *dawa ya mbu*, *sabuni ya kipande*, popular bleach and soap brands) goes through the Content reviewer. Anything not on the list is still thrown away, so names and phone numbers are never kept |
| **Today's data?** | Partly: only labelled misses are visible today (7 of 86 locally). The change is small |
| **Where** | Website Journey: the existing "Searches with no results" panel gains the trend and an "Ideas to stock" list. Alert F3 flags repeated terms |
| **Who** | All staff |
| **Kiswahili** | Utafutaji usio na matokeo (existing) · Wanachotafuta lakini hatuna · Sehemu ya utafutaji usio na jina · Mawazo ya bidhaa mpya |

### F15. Abandoned checkouts

| | |
|---|---|
| **Question** | How many people start checkout with something in the cart but never send the order, and on what kind of visit? |
| **Data source** | `web_events`: sessions with a `cart_add` followed by `checkout_start` and no `order_placed` in the session. **Rate** = abandoned ÷ sessions that reached checkout with a cart. Split by device, language and source. The order is saved **before** WhatsApp opens, so this measures the checkout form itself. *Optional small addition:* a new event `checkout_blocked` with a reason code from a fixed list (`zone_unavailable`, `out_of_stock`, `phone_invalid`, `server_error`) logged when the form refuses an order. It would explain abandonment, e.g. *"3 people tried to order to an area we don't deliver to"*, and it holds no personal data |
| **Today's data?** | Yes, and cleaner after S0a. `checkout_blocked` is new (1 event type + 1 checked column) |
| **Where** | Website Journey → Funnel panel (checkout step detail) |
| **Who** | All staff |
| **Kiswahili** | Walianza malipo lakini hawakutuma agizo · Sababu za kuzuiwa: eneo halihudumiwi / bidhaa imeisha / namba ya simu si sahihi / hitilafu ya mfumo |

By design these visitors cannot be contacted: no phone or name is stored until an order is sent.
The point is to fix the form, not to chase people.

### F16. Monthly scorecard and month-to-date pace

| | |
|---|---|
| **Question** | Is this month better than last month and than a typical month, and am I on pace? |
| **Data source** | `public.jojo_progress_months(p_months)`: the same metrics and rules as F1 at month level, plus a **month-to-date** comparison (days 1 to *n* against days 1 to *n* of last month) |
| **Today's data?** | Yes. The first full month is January 2027, so the first month-against-month verdict is on 1 March 2027 |
| **Where** | Progress page, Week / Month switch |
| **Who** | As F1 |
| **Kiswahili** | Mwezi huu · Mwezi uliopita · Mwezi wa kawaida · Mwezi hadi leo · Mwendo wa mwezi |

### F17. Customer value and first-order cohorts

| | |
|---|---|
| **Question** | What is a customer worth over time, and do new customers come back? |
| **Data source** | Completed, paid, non-demo `orders` by phone: product sales per customer to date, orders per customer, and the **top 10 customers' share** of sales. **Cohorts** group customers by the month of their first order and show the share who ordered again within 30, 60 and 90 days. A cohort is shown only with 20 or more customers, and only once it is old enough for that window |
| **Today's data?** | Yes. Meaningful after about 3 months of trading |
| **Where** | Reports → Customers |
| **Who** | O/M |
| **Kiswahili** | Thamani ya mteja · Wateja 10 bora · Wateja wapya waliorudi ndani ya siku 30 / 60 / 90 · Kundi la mwezi wa kwanza |

"New customers who come back within 30 days" is one of the best long-term health numbers for a
shop selling things people use up. Once cohorts are large enough, it becomes a Progress row.

### F18. Slow movers and stock-out days

| | |
|---|---|
| **Question** | What stock is sitting still, and how often were my best sellers missing? |
| **Data source** | `inventory`, last sale date (`order_items` + `orders`), `inventory_movements` (receipts, stock-out intervals) and `product_costs` (value at cost, O/M). **Slow mover** = in stock and no completed sale in 30 days, ignoring products first received less than 30 days ago. **Stock-out days** per product per week and month, and the share of the top 20 sellers' days in stock |
| **Today's data?** | Yes |
| **Where** | Reports → Stock (beside F4) |
| **Who** | O/M (the value column is money) |
| **Kiswahili** | Bidhaa zinazokwenda polepole · Haijauzwa kwa siku {n} · Thamani ya akiba (kwa gharama) · Siku bila akiba |

### F19. Best days and hours

| | |
|---|---|
| **Question** | When do customers order and browse, so I can plan staff and post at the right time? |
| **Data source** | `orders.placed_at` (EAT, non-demo) as a weekday × hour heat map, and `web_events` session starts by hour. Both use the last 4–8 covered weeks; the view needs at least 4 covered weeks and 50 orders |
| **Today's data?** | Yes, but it needs about 4 real weeks |
| **Where** | Reports → "When customers shop" |
| **Who** | O/M |
| **Kiswahili** | Siku na saa zenye shughuli nyingi · Wakati mzuri wa kuchapisha WhatsApp Status |

### F20. New and returning visitors

| | |
|---|---|
| **Question** | Do visitors come back to the website? |
| **Data source** | **Needs new tracking.** At session start the tracker checks a phone-local flag `jojo.seen.v1`, which holds only the month of the first visit (e.g. "2027-01") and **no ID**, then sends `returning: true/false`. A new column `web_events.returning boolean` is set only on `session_start`. It respects Do Not Track, Global Privacy Control and Save-Data, and is cleared with site data |
| **Today's data?** | No. A small change, but it needs the Owner's approval (decision D2) and one line in the privacy notice. DEFINITIONS.md currently says there is no persistent visitor ID or localStorage identifier. A month-only flag is neither, but that text must be updated so the promise stays exact |
| **Where** | Website Journey (Visitors panel), plus a Progress row "Returning visitors' share" |
| **Who** | All staff |
| **Kiswahili** | Wageni wapya · Wageni waliorudi · Sehemu ya wageni waliorudi |

Until then, **returning buyers** (by phone, already measured) answer most of the same question for
people who order.

## Part 5. Wireframe sketches for the top features

These are layout sketches only. The visual design follows the approved charcoal admin and the
card, colour and motion rules in [ADMIN-OVERVIEW-PLAN.md §4](../ADMIN-OVERVIEW-PLAN.md). Numbers
are made up for illustration.

### W1. Progress page, weekly scorecard (desktop, 1440 px)

```
┌───────────────────────────────────────────────────────────────────────────────────────┐
│ ← Analytics   PROGRESS                           [ Week | Month ]  ◀ Week of 8 Feb ▶   │
│ Compared with: the week before · your typical week (middle of last 4 covered weeks)   │
├───────────────────────────────────────────────────────────────────────────────────────┤
│ GOALS · February (so far, Fri 19 Feb)                                                  │
│ Completed orders  ████████████████░░░░░░  41 / 60   On pace · needs 2 a day for 9 days │
│ Product sales     █████████████░░░░░░░░░  TSh 0.95M / 1.6M  Behind · needs TSh 72k/day │
├───────────────────────────────────────────────────────────────────────────────────────┤
│ VERDICT          METRIC               THIS WEEK   WEEK BEFORE   TYPICAL   WHY          │
│ ▲ Better         Visits                2,310        1,610        1,650   Well above    │
│ ▼ Worse          Conversion             1.9%         3.1%         3.2%   Below normal  │
│ ● Same           Completed orders        47           52           50    Normal range  │
│ ● Same           Product sales     TSh 1.18M    TSh 1.26M    TSh 1.22M   Normal range  │
│ ▼ Better (green) Time to confirm       22 min       35 min       34 min  Faster        │
│ ● Same           First-time delivery     93%          95%          94%   Normal range  │
│ ○ Too early      New buyers               7            5            6    Fewer than 10 │
│ ▒ Not tracked    Returning visitors   (not measured, see F20)                          │
│                                                            [ Show all 19 metrics ]     │
├──────────────────────────────────────────────┬────────────────────────────────────────┤
│ WHAT CHANGED                                 │ RECORDS & STREAKS                       │
│ Visits up 40% but conversion fell from 3.2%  │ ★ New record: most visits in a week     │
│ to 1.9%, so the extra traffic did not turn   │   (2,310)                               │
│ into orders. Most extra visits came from the │ 🔥 12 days without a failed delivery     │
│ new Instagram bio link.                      │ 🔥 5 days: every order confirmed < 60 min│
│ At the same time:                            │ Best day this week: Sat 13 Feb · 11     │
│ • Tue · price of Multix 5L changed           │                                         │
│ • Thu · website published (new banner)       │                                         │
│ • Dishwashing Liquid Lime out of stock 4 days│                                         │
├──────────────────────────────────────────────┴────────────────────────────────────────┤
│ SERVICE: speed trend (8 weeks, gaps where not tracked) · deliveries by zone →           │
└───────────────────────────────────────────────────────────────────────────────────────┘
```

### W2. Progress page on a phone (390 px)

```
┌──────────────────────────────┐
│ Progress      [Week|Month]   │
│ Week of 8 Feb  ◀ ▶           │
├──────────────────────────────┤
│ Goal · February              │
│ ███████████░░░░  41/60       │
│ On pace · 2 a day for 9 days │
├──────────────────────────────┤
│ ● Completed orders      47   │
│   Same · typical 50          │
│ ● Product sales  TSh 1.18M   │
│   Same · normal range        │
│ ▲ Visits             2,310   │
│   Better · typical 1,650     │
│ ▼ Conversion          1.9%   │
│   Worse · typical 3.2%       │
│ ▼ Time to confirm   22 min   │
│   Better · typical 34 min    │
│ ● First-time delivery  93%   │
│ [ Show all metrics ]         │
├──────────────────────────────┤
│ What changed                 │
│ Visits up 40% but fewer      │
│ visitors ordered…  [More]    │
├──────────────────────────────┤
│ ★ Most visits ever · 🔥 12   │
│ days without a failed        │
│ delivery                     │
└──────────────────────────────┘
```
Each row opens a small panel with the 8-week line (gaps for untracked weeks) and the full reason.

### W3. Overview: morning briefing and alerts

```
┌───────────────────────────────────────────────────────────────────────────────┐
│ Good morning, Ibrahim · Mon 15 Feb                      [7 days ▾]            │
├───────────────────────────────────────────────────────────────────────────────┤
│ TODAY IN BRIEF                                                                │
│ • 3 orders are waiting to be confirmed. The oldest has waited 2 hours.   →    │
│ • Last week: more visits than usual, but fewer visitors ordered.         →    │
│ • Multix 5L Lemon will run out in about 3 days. Order today.             →    │
│ • Dishwashing Liquid Lime is out of stock but was viewed 41 times.       →    │
│ • 6 deliveries today, TSh 86,000 to collect in cash.                     →    │
├───────────────────────────────────────────────────────────────────────────────┤
│ ● 3 New │ ● 2 To prepare │ ● 4 Out for delivery │ ▲ 1 Failed │ TSh 86k collect│  (existing)
├───────────────────────────────────────────────────────────────────────────────┤
│ ALERTS (3)                                                     [dismiss today]│
│ ⚠ Out of stock, still viewed · Dishwashing Liquid Lime · 41 views  [Receive] │
│ ⚠ Deliveries failing in Masaki · 3 in 7 days · "Nobody at address" [View]    │
│ ⚠ Issue open > 24 h · JU-000184 · damaged item                     [Open]    │
├──────────────────────────────┬────────────────────────────────────────────────┤
│ LAST WEEK · 8–14 Feb         │ (existing "At a glance" cards follow)          │
│ ● Orders  ▲ Visits  ▼ Conv.  │                                                │
│ Feb goal 33/60 · On pace     │  Progress →                                    │
└──────────────────────────────┴────────────────────────────────────────────────┘
```
On a phone the briefing stays first and shows 3 sentences, with "Show 2 more" for the rest. On
Mondays the progress card shows last week's verdicts; from Tuesday it shows the week so far, with
"Too early" until the week has enough data.

### W4. Reports: reorder list (F4) with slow movers (F18)

```
┌───────────────────────────────────────────────────────────────────────────────────┐
│ REORDER LIST          Lead time: 3 days (default) · Keep 14 days of stock  [Edit] │
├───────────────────────────────────────────────────────────────────────────────────┤
│ PRODUCT                      LEFT   SELLS/DAY*   RUNS OUT     ORDER BY   SUGGEST   │
│ Multix 5L Lemon               14      4.1        in ~3 days   TODAY       +56      │
│ Dishwashing Liquid Lime        0      2.6        OUT 4 days   NOW         +45      │
│ Laundry Liquid Ocean Breeze    9      1.2        in ~7 days   Fri 19 Feb  +12      │
│ Car Wash Shampoo              40      0.1        —            —           —        │
│ * per day in stock, last 28 days        [ Receive stock ] links on each row        │
├───────────────────────────────────────────────────────────────────────────────────┤
│ SLOW MOVERS · no sale in 30 days · TSh 412,000 tied up at cost (O/M)              │
│ Air Freshener Lavender 300ml   22 left · last sold 41 days ago                     │
└───────────────────────────────────────────────────────────────────────────────────┘
```

### W5. Reports: regular customers (F5)

```
┌───────────────────────────────────────────────────────────────────────────────────┐
│ REGULAR CUSTOMERS            Returning buyers placed 58% of orders (typical 52%)   │
│ Typical reorder gap: 5 L detergents ~24 days · Dish liquid ~18 days                │
├───────────────────────────────────────────────────────────────────────────────────┤
│ DUE TO REORDER (12)                                                                │
│ NAME        ORDERS  USUALLY EVERY  LAST ORDER    USUALLY BUYS          CONTACT     │
│ Amina M.      6       ~14 days      21 days ago  Multix 5L, Dish 1L   [WhatsApp]*  │
│ Juma K.       3       ~30 days      40 days ago  Laundry Liquid 5L    no consent   │
│ * Button only when the customer ticked "send me reminders" (decision D3)            │
└───────────────────────────────────────────────────────────────────────────────────┘
```

### W6. Website Journey: where visitors come from (F6) and funnel split (F13)

```
┌─────────────────────────────────────────┬─────────────────────────────────────────┐
│ WHERE VISITORS COME FROM                │ SHARE A TRACKED LINK                    │
│ WhatsApp Status     420  conv 3.8%  ▲   │ Where will you post it?                 │
│ Direct (untagged)   980  conv 2.1%      │ ( ) WhatsApp Status  ( ) Broadcast      │
│ Instagram bio       210  conv 1.4%      │ ( ) Instagram bio    ( ) Flyer QR  …    │
│ Flyer QR             35  too early ○    │ Page: [Shop ▾]  Language: [SW ▾]        │
│                                         │ jojo-usafi.vercel.app/sw/shop?src=wa-st…│
│                                         │                       [ Copy link ]     │
├─────────────────────────────────────────┴─────────────────────────────────────────┤
│ BUYING STEPS      Split by: [Language ▾]                                            │
│              Viewed product → Added to cart → Checkout (with cart) → Order sent    │
│ English         820             31%               78%                  71%         │
│ Kiswahili       610             30%               61% ▼ weakest        69%         │
│ Where visitors leave: Home 38% · Product page 24% · Contact 10% · Checkout 6%      │
└───────────────────────────────────────────────────────────────────────────────────┘
```

## Part 6. Build order: small slices, each reviewable on its own

**Two principles decide the order.**
1. **Anything that needs new tracking ships first.** Website history cannot be filled in
   afterwards, so each week without a signal is lost for good. Clean counting and tagged links
   come before any new screen.
2. **Each slice is small and stands alone.** It merges on its own, adds one section or one
   function, and is reviewed against its own check. No slice depends on a later one. Size:
   **S** ≈ up to a day, **M** ≈ 1–3 days for one builder.

Every slice also carries the standard gates already used on this project: TypeScript, ESLint, the
EN/SW translation-key check, unit tests, local database tests for any SQL, a production build,
and screenshots at 390 and 1440 px in English and Kiswahili for any screen. It updates
[DEFINITIONS.md](../../analytics/DEFINITIONS.md) for any new measure. **Migrations are tested
only on the local database. Applying them to the live database stays a Lead step with Owner
approval.**

### Phase 0. Clean numbers and start the new signals (target: by Sun 27 Dec)

S0a and S0d are code-only. S0b and S0c each need one small migration, which the Lead applies to
the live database after review. S0e and S0f can follow later without harming the timeline.

| Slice | What | Touches | Migration | Depends | Size | Review check |
|---|---|---|---|---|---|---|
| **S0a** Tracker hygiene | Skip automated browsers (`navigator.webdriver` in the tracker; the events route also drops obvious headless browser names such as "HeadlessChrome", read from the request but never stored); skip staff devices (flag set on admin sign-in, "Count this device" switch in Settings); send `checkout_start` only when the cart has lines (DQ1, DQ2, DQ4) | `src/lib/analytics/tracker.ts`, `StorefrontEvents.tsx`, `src/app/api/events/route.ts`, admin sign-in, settings | No | — | S | Unit and route tests. A Playwright session records **0** events. A signed-in staff browser records 0. An empty-cart `/checkout` records `page_view` but no `checkout_start`. Existing DB and route tests call ingestion directly, so they are unaffected |
| **S0b** Test-window exclusions | `jojo_private.web_exclusions(starts_at, ends_at, reason, created_at)`; `web_cohort` drops events inside; `web_context` returns the windows; `coverage()` shows them as not tracked (DQ3) | migration, `journey.ts` | Yes | — | S | DB tests: excluded hour drops out of every report and shows as "not tracked", not zero |
| **S0c** Tagged-link capture | Tracker reads `?src=` against the fixed list; `web_events.campaign` column with a check; `jojo_ingest_web_events(p_campaign)`; existing reports gain a `campaign` filter | tracker, `/api/events`, migration, `analytics.ts` | Yes | — | S | An unknown `src` value is stored as `other`, never as text. A `wa-status` link → session has `source = campaign`, `campaign = wa-status` |
| **S0d** Safer search vocabulary | Catalogue words added at build; reviewed household and brand list (EN/SW) | `src/lib/analytics/search.ts` + word list file | No | Content review of the list | S | Tests: listed terms are labelled; a name or phone number is still `null` |
| **S0e** Checkout-blocked reasons *(optional)* | New event `checkout_blocked` with a reason from a fixed list | tracker, checkout form, migration (event check + reason column) | Yes | — | S | Each refusal path sends exactly one event with the right code; no form data stored |
| **S0f** Returning-visitor flag *(only after decision D2)* | Phone-local `jojo.seen.v1` (month only); `returning` on `session_start` | tracker, migration, DEFINITIONS.md privacy text | Yes | D2 | S | No ID in storage or payload; DNT/GPC respected; flag cleared with site data |

### Phase 1. Progress core (target: before Mon 11 Jan, the first verdict day)

| Slice | What | Touches | Migration | Depends | Size | Review check |
|---|---|---|---|---|---|---|
| **S1** Verdict library | Pure functions: coverage cells per week and day, typical (median) baseline, holiday list, §3.2 rules, verdict + reason keys, auto-widening to 4 weeks | `src/lib/admin/progress/*.ts` | No | — | S | Unit tests for every §3.2 example: 20→26 Same, 20→36 Better; lower-is-better metrics; partial week gets no verdict; **untracked never becomes zero** |
| **S2** Progress data | `jojo_progress_weeks`, `jojo_progress_days`, `progress_settings(trading_since, web_counts_from)`; non-demo only; money keys for O/M only; zod reader | migration, `src/lib/admin/progress.ts` | Yes | — | M | DB tests with demo + real fixtures: demo excluded; order staff get no money keys; weeks before tracking come back "not tracked", not 0 |
| **S3** Progress page v1 | Weekly scorecard (W1/W2): goals area hidden until S9, "What changed" until S10 | new route `/admin/more/analytics/progress`, components, EN/SW strings | No | S1, S2 | M | Screens EN/SW at 390/1440; order staff see no money rows; hatched untracked weeks; greyed "before clean counting" weeks; "Too early" shown before 11 Jan |
| **S4** Overview "This week" + honest deltas | Card with 3 headline verdicts; existing KPI ▲/▼ use the S1 rules | `AdminOverview.tsx`, `KpiCard.tsx` | No | S1, S2 | S | 2 → 5 orders shows "Too early", not ▲150% |

### Phase 2. Run the shop day to day (target: by Mon 1 Feb, when "typical" arrives)

| Slice | What | Touches | Migration | Depends | Size | Review check |
|---|---|---|---|---|---|---|
| **S5** Alerts | `jojo_alerts()` with the 8 rules in F3; Overview alerts card; dismiss-for-today | migration, Overview | Yes | S2 (for "typical" rules) | M | One DB test per rule, including its "too small, stay silent" case |
| **S6** Morning briefing | `briefing.ts` + EN/SW sentence templates + Overview top band (W3) | Overview, i18n | No | S2; S5 optional (v1 works without alerts) | M | Max 5 sentences; role-aware money; "All quiet" case; Kiswahili plural forms reviewed |
| **S7** Run-out forecast and reorder list | Lead-time and cover settings; `jojo_stock_forecast()`; Reports reorder list (W4); Overview Stock watch uses the same pace | migration, Reports, Overview, settings | Yes | — | M | A product out of stock 20 of 28 days gets its true in-stock pace; numbers match between Reports and Overview |
| **S8** Regular customers | `jojo_customer_rhythm()`; Reports section (W5) | migration, Reports | Yes | — | M | Due logic tests; spend hidden from order staff; WhatsApp button only with consent |
| **S8b** Consent tick box *(after D3)* | Optional "Send me WhatsApp reminders" at checkout sets the existing `marketing_opt_in`; a matching on/off switch on the customer page (none exists today) records a request to stop | checkout form, order placement, customer page | Yes (one new argument on order placement) | D3 | S | Touches checkout, so it gets its own review and a full checkout regression run. Unticked by default; wording EN/SW approved. Leaving it unticked does not change an earlier choice; the customer-page switch (`customers.edit`) turns it off and writes an Activity Log entry |
| **S9** Goals | `progress_goals` table + RLS + audit; goal form; bars on Progress and the Overview card | migration, Progress, Overview | Yes | S3 | M | Only the Owner can set; history kept; pace maths tests; money goals hidden from order staff |

### Phase 3. Understand why (rolling, in any order)

| Slice | What | Touches | Migration | Depends | Size | Review check |
|---|---|---|---|---|---|---|
| **S10** What changed | Sales break-down + Activity Log, stock-out and holiday annotations | Progress | No | S3 | M | Wording says "at the same time", never "because"; uses only parts with enough data |
| **S11** Records and streaks | From live weekly/daily rows | Progress | No | S3 | S | No records before 4 covered weeks; untracked periods pause streaks |
| **S12** Delivery by zone and reason | `jojo_delivery_performance()`; Service section | migration, Progress | Yes | S3 | M | Retried orders count each failed attempt; unknown reasons go to "Other"; zones under 20 dispatches show counts only |
| **S13** Order speed trends | Opening-hours setting; weekly medians and 80th percentile; out-of-hours line | migration, Progress, settings | Yes | S3 | M | A 23:00 order is not counted as a slow confirmation |
| **S14** Tagged-link reports + Share link | Campaign rows on Website Journey; link helper (W6) | Website Journey | No | S0c | S | Copied link carries the right `src` and language prefix |
| **S15** Funnel split, exit pages, abandoned checkouts | `jojo_analytics_funnel_by()`; "Split by"; "Where visitors leave"; checkout detail (+ S0e reasons if shipped) | migration, Website Journey | Yes | — | M | Split totals equal the existing funnel; small groups merge into "Other" |
| **S16** Product opportunities | Extended products report; "Opportunities" tab | migration, Website Journey | Yes | — | S | Thresholds tested; links to product admin |
| **S17** Search misses trend | Zero-result share trend, unlabelled share, "Ideas to stock" | Website Journey | No | S0d | S | Unlabelled share always shown next to the list |

### Phase 4. When there is enough history

| Slice | What | When it becomes useful | Size |
|---|---|---|---|
| **S18** Monthly scorecard and month-to-date pace | Week / Month switch on Progress | February 2027 (first verdict 1 Mar) | S |
| **S19** Customer value and cohorts | Reports → Customers | About 3 months of trading | M |
| **S20** Slow movers and stock-out days | Reports → Stock | About 1 month after stock is received | S |
| **S21** Best days and hours | Reports heat map | About 4 covered weeks | S |
| **S22** Weekly snapshots + schedules | `analytics_weekly_snapshots` + a weekly job; also schedule the daily `jojo_cleanup_web_events()` (DQ7). Lead sets up the scheduler | Before December 2027; the cleanup schedule as soon as possible | S + Lead |

**If time is short,** the smallest set that still answers the Owner's question is
**S0a → S0b → S0c → S1 → S2 → S3 → S6**. That is clean numbers, tagged links, the weekly
scorecard and the morning briefing.

## Part 7. Decisions for the Owner

I will build with the recommended option unless you say otherwise.

| # | Decision | Recommendation |
|---|---|---|
| **D1** | **Trading start date**: from which week should order numbers count? | The Monday after demo data is removed and real stock is received. Until you set it, the first non-demo completed order decides |
| **D2** | **Remember "has visited before" on a phone?** Yes/no flag, month only, no ID (F20) | **Yes**, with one sentence in the privacy notice (already a launch to-do). Until then, returning *buyers* answer most of the question |
| **D3** | **Ask customers at checkout if they want WhatsApp reminders?** Unticked by default (S8b) | **Yes.** Without it the "due to reorder" list is insight only, because no customer has agreed to messages (0 of 58 locally) |
| **D4** | **First goals** | From 1 Feb: completed orders per month and time to confirm. The form suggests typical + 10% |
| **D5** | **Manager rights**: set goals? Mark test windows? Show a no-money "due to reorder" list to order staff? | Managers see everything O/M see. Only the Owner sets goals. The Lead marks test windows. Order staff do not get the customer list for now |
| **D6** | **Opening hours** for "time to confirm" | Mon–Sat 08:00–18:00, editable in Settings |
| **D7** | **Orders taken only by WhatsApp chat**: does this happen? | If yes, those sales are invisible to every number. A later, separate plan could add a staff "WhatsApp order" entry. Not part of this plan |
| **D8** | **Supplier lead time and stock cover** | 3 days by default, set per supplier when known; keep 14 days of stock |
| **D9** | **Week start** | Monday, the usual start of the working week, with days in Dar es Salaam time as on the Overview |
| **D10** | **Alerts outside the app** (SMS, WhatsApp, email) | Not now. They need an outside messaging service; revisit after the in-app alerts prove useful |

## Part 8. Kiswahili glossary

All Kiswahili below is a **proposal for native review** (the same reviewer as CONTENT-08). Words
marked "existing" are already in [sw.ts](../../../src/lib/i18n/dictionaries/sw.ts) and must stay the
same so the screens agree. Sentences are full templates per language, with singular and plural
forms (§3.3).

| English | Kiswahili (proposed) | Note |
|---|---|---|
| Progress | Maendeleo | Page title |
| Weekly scorecard | Kadi ya matokeo ya wiki | |
| This week / Last week / The week before | Wiki hii / Wiki iliyopita / Wiki ya kabla yake | |
| Typical week | Wiki ya kawaida | Help text: "kiwango cha kati cha wiki 4 zilizopita" |
| Better / Same / Worse | Imeimarika / Kama kawaida / Imedorora | |
| Too early to tell | Bado ni mapema kusema | |
| Not tracked | Haikufuatiliwa | existing (`journey.missing`) |
| Not yet tracked | Bado haijafuatiliwa | existing (`journey.untracked`) |
| Partial week | Wiki ya sehemu | cf. existing `journey.partial` |
| Not trading yet | Biashara bado haijaanza | |
| Holiday week | Wiki ya sikukuu | |
| Possible tracking gap | Huenda ufuatiliaji ulikatika | |
| What changed | Nini kimebadilika | |
| At the same time | Wakati huo huo | Never "kwa sababu" (because) |
| Goals / Set a goal | Malengo / Weka lengo | |
| Ahead / On pace / Behind | Uko mbele ya lengo / Uko kwenye mwendo / Uko nyuma ya lengo | |
| Records / New record | Rekodi / Rekodi mpya! | |
| Streak | Mfululizo | "Mfululizo: siku {n}" |
| Today in brief | Leo kwa ufupi | Briefing title |
| Alerts | Tahadhari | |
| Out of stock but people are looking | Imeisha lakini watu wanaitazama | |
| Orders waiting too long | Maagizo yamesubiri muda mrefu | |
| Reorder list | Orodha ya kuagiza tena | |
| Runs out in about {n} days | Itaisha baada ya siku {n} hivi | |
| Order by {date} | Agiza kabla ya {tarehe} | |
| Supplier lead time | Muda wa msambazaji kuleta | |
| Days of cover | Siku za akiba | existing |
| Slow movers | Bidhaa zinazokwenda polepole | |
| Regular customers | Wateja wa kudumu | |
| Due to reorder | Wanaotarajiwa kununua tena | |
| New / Returning buyers | Wapya / Waliorejea | existing (`journey.fresh`, `journey.returning`) |
| Customer value | Thamani ya mteja | |
| Delivered first time | Imefika mara ya kwanza | |
| Reasons for failure | Sababu za kushindwa | Reason labels: existing `failureReasons` |
| Time to confirm / prepare / dispatch / deliver | Muda wa kuthibitisha / kuandaa / kutuma / kufikisha | |
| Sessions (visits) | Vipindi vya kutembelea | existing |
| Purchase conversion | Asilimia ya walioagiza | existing |
| Buying steps (funnel) | Hatua za ununuzi | existing |
| Split by | Gawanya kwa | |
| Where visitors leave | Mahali wageni wanapoondoka | |
| Viewed often, rarely added | Zinatazamwa sana, haziwekwi kikapuni | |
| Searches with no results | Utafutaji usio na matokeo | existing |
| What people want that we don't sell | Wanachotafuta lakini hatuna | |
| Started checkout but did not send | Walianza malipo lakini hawakutuma agizo | |
| Share a tracked link / Copy link | Shiriki kiungo maalum / Nakili kiungo | |
| WhatsApp broadcast | Ujumbe wa WhatsApp kwa wengi | "WhatsApp Status" stays as is |
| Flyer (QR) | Kipeperushi (QR) | |
| New / Returning visitors | Wageni wapya / Wageni waliorudi | |
| Busiest days and hours | Siku na saa zenye shughuli nyingi | |
| Staff and test visits are not counted | Ziara za wafanyakazi na majaribio hazihesabiwi | |

## Appendix. Local data probe

- **Queries:** [data-probe.sql](data-probe.sql), 39 numbered, read-only queries.
- **How they were run (20 Dec 2026):** piped into the local Docker database
  (`supabase_db_jojo-usafi`) with `PGOPTIONS="-c default_transaction_read_only=on"`, so the
  session could not write. The hosted (live) database was **not** contacted.
- **What the local database holds:** 262 demo orders (`channel = 'demo'`, 21 Sep to 20 Dec), 7
  local storefront test orders, 58 customers, 1,866 stock movements, 187 Activity Log entries,
  9 order issues, and 13,915 website events from 19–20 Dec, mostly automated test traffic.
- **What it does *not* tell us:** how the real shop is doing. The live database was reset at launch
  (orders deleted, opening stock 0), and live website tracking began with the 19 Dec deploy. All
  thresholds in Part 3 are therefore set from first principles (sample size and normal wobble),
  not tuned to these numbers.
- **Key findings** are in §2.7. The ones that changed the plan: test traffic counted as visitors
  (→ S0a/S0b), checkout counted without a cart (→ S0a), most zero-result searches unlabelled
  (→ S0d), "direct" hiding WhatsApp (→ S0c), demo and picklist reason wording differing (→ DQ6),
  no marketing consent recorded (→ D3).
