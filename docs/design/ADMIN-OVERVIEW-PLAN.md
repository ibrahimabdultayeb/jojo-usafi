# Admin Overview — redesign plan

*Lead plan, 18 December 2026. Status: proposed for Owner approval.*

## 1. What the Overview must answer

The current page gives eleven boxes equal weight, so nothing tells you where to look.
The new page is read **top to bottom in order of urgency**, and each band answers one question:

| # | Question the Owner has | Band on the page |
|---|---|---|
| 1 | **What needs me right now?** | Action strip — orders waiting at each stage |
| 2 | **How is the business doing for this period?** | Money KPIs — revenue, gross profit, orders, average order |
| 3 | **Is it going up or down?** | Trend chart — revenue / profit / orders per day |
| 4 | **Where are orders stuck?** | Order pipeline — counts and time spent in each stage |
| 5 | **What sells, and what is about to run out?** | Best sellers + Stock watch |
| 6 | **What has to go out the door today?** | Deliveries today — who, where, when, cash to collect |
| 7 | **Is anything broken?** | Health — catalogue sync, missing images, missing cost prices |

Everything below band 1 follows **one date range** chosen at the top (Today · 7 days · 30 days ·
This month · Last month · Custom), compared with the previous period of the same length.
Band 1 always shows *now*, because waiting orders do not care about the date picker.

## 2. Layout — what goes where

Desktop is a 12-column grid (1440 px), 24 px gaps, content max-width ~1360 px.

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Good evening, Ibrahim · Fri 18 Dec        [Today|7d|30d|Month|▾Custom] [vs prev ☐] │  HEADER
├──────────────────────────────────────────────────────────────────────────────┤
│ ● 3 New  │ ● 2 To prepare │ ● 4 Out for delivery │ ▲ 1 Failed │ TSh 86k to collect │  1 ACTION STRIP
├───────────────────┬───────────────────┬───────────────────┬───────────────────┤
│ Revenue           │ Gross profit      │ Orders            │ Average order     │  2 KPI CARDS
│ TSh 1.24M  ▲12%   │ TSh 310k · 25%    │ 48   ▲8%          │ TSh 25,800 ▼3%    │  (big number,
│ ▁▂▃▅▃▆▇ ribbon    │ ▁▂▂▄▃▅▆ ribbon    │ ▂▃▃▄▅▅▆ ribbon    │ ▅▄▄▅▄▃▄ ribbon    │   delta, sparkline)
├───────────────────────────────────────────────────────┬───────────────────────┤
│ 3 TREND  [Revenue|Profit|Orders]                      │ 4 ORDER PIPELINE      │
│  ActivityRibbon — one bar per day for the range,      │ New        3  ~12 min │
│  previous period as a ghost line, hover = exact day   │ Confirmed  2  ~40 min │
│  values; totals + best day underneath                 │ Preparing  2  ~1.5 h  │
│                                    (8 columns)        │ Out        4  ~2.1 h  │
│                                                       │ Done      37  · 2 fail│
├───────────────────────────────┬───────────────────────┴───────────────────────┤
│ 5a BEST SELLERS  [Units|Rev|Profit] │ 5b STOCK WATCH                          │
│  ContextMeter rows, top 5,           │  Selling items with < 7 days of cover, │
│  share-of-sales meter each;          │  then out-of-stock items that sold     │
│  "Show 10" expands; row expands      │  before; "Receive stock" button per row│
│  to units · revenue · profit · stock │                                        │
├──────────────────────────────────────┴────────────────────────────────────────┤
│ 6 DELIVERIES TODAY  — table: time slot · order · customer · zone · items · cash to collect · stage │
├──────────────────────────┬──────────────────────────┬─────────────────────────┤
│ Sales by zone (bars)     │ Payment mix (cash/digital)│ 7 HEALTH: sync · images · costs │
└──────────────────────────┴──────────────────────────┴─────────────────────────┘
```

**Tablet (768–1279):** 8 columns — KPIs 2×2, trend full width, pipeline under it.
**Phone (≤ 640):** one column in the same order; the action strip becomes a swipeable row of
chips; KPI cards 2×2 with sparklines hidden; tables become stacked cards.

**Empty and early days (now: 0 orders, all stock 0).** Every band keeps its shape and shows
a zero baseline plus one helpful line, e.g. *"No sales in this period yet — receive stock so
products show as available."* No blank boxes. While cost prices are missing, the profit card
says *"Add cost prices to see profit"* with a link, instead of showing a misleading TSh 0.

## 3. Every number, defined

All dates use **Dar es Salaam time (EAT, UTC+3)**. Money is whole TSh. Cancelled orders never
count as sales.

| Metric | Definition |
|---|---|
| **Revenue (collected)** | Sum of `total_tzs` for orders whose payment was recorded (`paid_at`) in the range. Delivery fees shown as a separate line underneath. |
| **Product sales** | Sum of item line totals minus discounts, for orders completed in the range. |
| **Cost of goods** | Sum of quantity × *unit cost captured when the order was placed* (see §5). |
| **Gross profit** | Product sales − cost of goods. **Margin %** = gross profit ÷ product sales. Delivery fees excluded (they pay the rider). If some sold items have no cost price, the card shows the share covered, e.g. "covers 82% of sales". |
| **Orders** | Orders placed in the range, excluding cancelled. |
| **Average order** | Product sales ÷ completed orders in the range. |
| **Units sold** | Sum of item quantities on completed orders. |
| **Delta ▲▼** | Change against the previous period of the same length (e.g. last 7 days vs the 7 before). |
| **Pipeline counts** | Orders currently in each state: new → confirmed → preparing → out for delivery; plus completed / failed / cancelled in the range. |
| **Time in stage** | Median time between the stage timestamps (`placed_at → confirmed_at → preparing_at → dispatched_at → completed_at`) for orders in the range. |
| **To collect today** | Sum of `total_tzs` for unpaid orders that are out for delivery or scheduled today. |
| **Days of cover** | Available stock ÷ average units sold per day over the last 30 days. Under 7 = "running low". |
| **Best sellers** | Ranked by units (default), revenue or profit in the range; meter = share of the range total. |
| **Sales by zone** | Product sales grouped by the delivery zone on the order. |

## 4. Visual design rules

- **Hierarchy by size, not by more boxes.** Action strip = slim chips (44 px). KPI numbers =
  the largest type on the page (36–40 px, tabular numerals). One hero chart. Everything else
  is secondary text size.
- **Card anatomy (identical everywhere):** 20–24 px padding · header row = small title + muted
  period label + optional "View all →" on the right · body · optional footer line. 12 px radius,
  hairline border, solid graphite surface over the Pattern Waves background.
- **Spacing:** 24 px between cards, 32 px between bands, 8 px rhythm inside cards.
- **Colour has meaning only:** blue = money / primary action · green = up / healthy ·
  amber = needs attention · red = problem. Deltas are small chips (▲ 12% green, ▼ 3% red).
  No decorative colour blocks.
- **Charts:** the React Bits **ActivityRibbon** for every time series (KPI sparklines and the
  big trend chart, with hover read-outs). The React Bits **ContextMeter** for best sellers,
  compact by default (name · meter · value), each row expandable to units, revenue, profit,
  stock left and a mini trend. The current "Stock health" pink bar strip goes away.
- **Interaction:** every number is clickable through to the filtered list behind it (e.g.
  "4 Out for delivery" → Orders filtered to out for delivery). Range is kept in the URL so a
  view can be shared or bookmarked. Loading = skeleton of the same shape, never a spinner in
  an empty box.
- **Motion:** subtle count-up on numbers and ribbon draw-in on first load only; none with
  reduced motion.

## 5. Data we need to add (costing & profit)

Checked 18 Dec: the database records every order stage and payment, so revenue, orders,
pipeline, best sellers, zones and payment mix can all be computed **today**. It has **no cost
prices anywhere**, so profit cannot be shown honestly yet.

1. **Cost price per product** — a staff-only table `product_costs` (product, unit cost in TSh,
   effective date, who set it). Never readable by customers. History kept, so a price change
   does not rewrite the past.
2. **Cost captured on each sale** — `order_items.unit_cost_tzs`, filled automatically when an
   order is placed from the cost in force at that moment. Profit for an old order never
   changes when you update a cost later.
3. **Entering costs** — a "Cost price" field on the product page, and a bulk upload (CSV:
   SKU, cost) for doing all products at once. Optional later: a `COST` column in the Sheet.
4. **Dashboard queries in the database** — three staff-only functions (`summary`,
   `time series`, `best sellers`) taking the date range, so the page makes 3 fast calls
   instead of dozens and the numbers are covered by database tests.

Your supplier invoices from Mushus Group (in your Drive) list per-bottle buying prices for
many SKUs. I can turn them into a **draft cost list for you to check** — I will not load any
cost you have not confirmed.

## 6. Who sees what

| Band | Owner | Manager | Order staff |
|---|---|---|---|
| Action strip, pipeline, deliveries today | ✓ | ✓ | ✓ |
| Revenue, orders, average order, trend, zones, payment mix | ✓ | ✓ | counts only, no money |
| Gross profit, margin, cost of goods, cost prices | ✓ | ✓ | ✗ |
| Best sellers | ✓ | ✓ | by units only |
| Stock watch, health | ✓ | ✓ | ✓ (read-only) |

Enforced in the database functions as well as on screen.

## 7. Build sequence

Small steps, each merged and checked before the next. Cheaper models (Sonnet) do the
building; the Lead reviews each step.

| Step | Who | What | Depends on |
|---|---|---|---|
| D1 | Backend | `product_costs`, `order_items.unit_cost_tzs` capture, the 3 dashboard functions with role rules, database tests on the local test database | — |
| D2 | Admin UI | Header + date range (in URL) + action strip + 4 KPI cards with ribbons, empty states | D1 |
| D3 | Admin UI | Trend chart (ActivityRibbon, revenue/profit/orders toggle, previous-period ghost) + pipeline with time-in-stage | D2 |
| D4 | Admin UI | Best sellers (ContextMeter, compact + expandable) + stock watch + deliveries today + zones + payment mix + health | D3 |
| D5 | Admin UI | Cost price field on product page + bulk CSV upload + "costs missing" banner | D1 |
| D6 | QA | Full check with realistic sample orders on the **local test database** (the live database has no orders, and fake orders must never go into it), then preview, then live | D4, D5 |
| — | Lead | Apply the D1 migration to the live database after review; deploy | D6 |

Pattern Waves (already in progress) lands first and becomes the backdrop for this page.

## 8. Decisions for the Owner

I will proceed with the recommended option unless you say otherwise.

1. **Profit and delivery fees** — recommend: delivery fees shown separately, *not* counted as
   profit (they pay the rider).
2. **Cost prices** — recommend: I draft a cost list from your Mushus Group invoices for you to
   check and approve; you add any that are missing.
3. **Order staff and money** — recommend: order staff see counts and deliveries, not revenue
   or profit.
4. **Default date range** — recommend: *Today* in the morning rush is less useful than
   **Last 7 days**, so the page opens on 7 days with Today one click away.
