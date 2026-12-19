# FINAL-QA-1 · Local release candidate e2f644d

Tested 19 December 2026 EAT. Local Next production build on 127.0.0.1:3003, Docker Supabase only. Read the audit, dashboard brief, plan and demo runbook. No reset, hosted access, deployment or application changes. Checked active Node processes. Reused 95 shelf products, Upanga and JU-000001. Added the other three local placeholder zones using database fees. Generated and loaded the demo transaction once. 260 demo orders, 52 demo customers, 201 ledger matches. Docker recorded 29 of 31 migration versions. Both missing history records (20261220100000 and 20261220110000) had schema changes already installed, including audit triggers, inactive zone default, staff function, draft table, policies, logo and publishing functions. Did not replay or mark them applied.

## Findings

**1 P1, 4 P2, 1 P3.** Hold release for the money visibility check. Review the retry workflow and reconcile KPI definitions before using these screens for financial decisions.

| ID | Severity | Area | Steps | Expected | Actual | Screenshot | Suspected file |
|---|---|---|---|---|---|---|---|
| F01 | P1 | Role access | Sign in as Order staff, open Customers and read repeat buyer rows | No monetary analytics for Order staff | Spending is shown, e.g. TSh 1,641,600 for a buyer with eight orders. Overview hides amounts and Reports denies access. Order lists and details also show transaction amounts, which may be needed for collection. | [Customers](staffmoney.jpg) | src/app/(admin)/admin/customers/page.tsx |
| F02 | P2 | Failed delivery | On JU-900242 choose Delivery failed, Nobody at the address, Yes we have them, Save. Reopen detail | Offer retry per business rules (docs/BUSINESS_RULES.md line 91) and explain the reservation | “Stock goes back” keeps all 12 units reserved. Only cancellation is offered alongside notes. No Send out again. The ledger balances but stock is unavailable. | [Dialog](failed.jpg), [detail](failedstate.jpg) | src/lib/admin/model.ts NEXT_ACTION, src/components/admin/orders/OrderActions.tsx |
| F03 | P2 | Average order | Compare 7 or 30 days across Overview and Reports | Same eligible completed-order value divided by completions, or label exclusions | Overview averages net product sales, Reports includes delivery. Gap TSh 4,000 per order before display rounding. | [Overview](overview7.jpg), [Reports](reports.jpg) | supabase/migrations/20261218120000_dashboard.sql, src/lib/admin/reports.ts |
| F04 | P2 | Sales and order labels | Compare the same 7 days including two prepaid deliveries and one cancellation | Explain eligible orders, prepayments and date basis | Reports says everything counts completed orders but counts all 41 placed. Overview counts 40. Reports sales omit TSh 350,200 of collected prepayments. Both calculations reconcile under different rules. | [Reports](reports.jpg), [Overview](overview7.jpg) | src/app/(admin)/admin/more/analytics/page.tsx, src/lib/admin/reports.ts, dashboard SQL |
| F05 | P2 | Setup contrast | Signed out with an existing Owner, visit /admin/setup | Readable setup explanation and Sign in button | Nearly white text on white card. Axe serious, three affected nodes, heading 1.11:1, repeated after settling at both widths. | [390](setup390.jpg), [1440](setup1440.jpg) | src/app/(admin)/admin/setup/page.tsx and admin.css |
| F06 | P3 | Activity history | Save then remove local logo, open Activity Log | One attributable event per change | Four entries for two actions, including two generic settings updates. Already noted by Lead. | [Activity](duplicate.jpg) | 20261220100000_admin_activity_and_zones.sql and 20261220110000_website_draft_and_logo.sql |

## Independent calculation comparison

Before order/payment changes. Inclusive periods ending 19 Dec EAT start 13 Dec, 20 Nov and 21 Sep respectively. SQL on base orders and items, independent of dashboard views and RPCs. Monetary values in TZS. A single value means SQL and UI agreed unless marked SQL only. Arrows go from SQL to UI. Evidence [7 days](overview7.jpg), [30 days](overview30.jpg), [custom 90 days](overview90.jpg), [Reports](reports.jpg).

| Measure | 7 days | 30 days | 90 days | Result |
|---|---:|---:|---:|---|
| Collected, non-cancelled paid by payment date | 5,167,330 | 25,476,840 | 63,497,800 | PASS Overview trend totals |
| Delivery fees on those payments | 80,000 | 332,000 | 840,000 | PASS |
| Completed product sales net of discounts | 4,745,130 | 24,802,640 | 62,315,600 | SQL only, zone totals reconcile |
| COGS with known costs | 2,674,612 | 14,007,284 | 35,191,604 | SQL only |
| Gross profit on covered lines | 1,221,318 → 1.2M | 6,421,496 → 6.4M | 16,080,656 → 16.1M | PASS at display precision |
| Margin % | 31.349 → 31.4 | 31.434 → 31.4 | 31.363 → 31.4 | PASS after two-stage rounding |
| Covered sales % | 82.104 → 82.1 | 82.365 → 82.4 | 82.278 → 82.3 | PASS |
| Placed, all → Overview | 41 → 40 | 116 → 107 | 261 → 240 | FAIL comparability, excludes cancellations |
| Completed by completion date | 18 | 81 | 208 | PASS |
| Completed total / completions → Overview | 267,618 → 263.6K | 310,205 → 306.2K | 303,594 → 299.6K | FAIL includes fee in SQL only |
| Units sold | 176 | 894 | 2,335 | SQL only, ranking checked |
| Cancelled / failed by event date | 1 / 0 | 9 / 4 | 21 / 10 | PASS |
| Stage medians in minutes, placed cohort | 35.5 / 16 / 30 / 73.5 | 31 / 18 / 35.5 / 65 | 35 / 19 / 33 / 65.5 | PASS nearest minute or tenth hour |
| Units leader | EP05-A02 13 | EP05-A02 43 | EP03-D02 109 | PASS |
| Net revenue leader | EP05-A02 499,200 | EP03-D02 1,664,600 | EP03-D02 4,415,250 | PASS |
| Profit leader | EP01-A02 114,240 | EP02-B02 416,328 | EP02-B02 1,321,360 | PASS |
| Mikocheni | 1,941,000 | 8,295,510 | 16,654,550 | PASS |
| Masaki | 767,930 | 5,920,350 | 17,319,620 | PASS |
| Kariakoo | 1,120,400 | 4,912,000 | 10,107,620 | PASS |
| Upanga | 915,800 | 5,674,780 | 18,233,810 | PASS |
| Cash / digital | 2,961,800 / 2,205,530 | 11,032,580 / 14,444,260 | 29,787,310 / 33,710,490 | PASS |
| Reports completed paid / placed / average | 4,817,130 / 41 / 267,618 | 25,126,640 / 116 / 310,205 | unavailable | PASS its own rules, inconsistent labels |

Checked all five displayed SKU/value pairs for each of three rankings in each range (45 pairs). Discounts allocated by differences between rounded cumulative shares in position order. Gross profit subtracts quantity × snapshot cost from covered net sales. Margin divides by covered sales, coverage by all net sales. Stage intervals use placed → confirmed → preparing → dispatched → completed, excluding missing endpoints. Reports has preset periods only. The independent query is [comparison.sql](comparison.sql).

## Workflow evidence

### Orders and customers

PASS local Chromium password sign-in as [Owner](role0.jpg), [Manager](role1.jpg) and [Order staff](role2.jpg). Banner showed 260 demo orders for the first two. Order staff had no Overview amounts and [Reports refused access](denied.jpg). FAIL customer spending per F01.

PASS [order filters](filters.jpg) after both checkouts, before changing JU-900258. All 263 orders split into New 7, Awaiting 3, Confirmed 4, Preparing 3, Out 3, Completed 210, Cancelled 22 and Failed 11. Unpaid 51, paid 212, cash 98, mobile money 114. Kariakoo 53, Masaki 60, Mikocheni 74, Upanga 76. Newest, oldest and highest first led with JU-000003, JU-900001 and JU-900034. JU-900260 search returned one DEMO result. [Completed + Paid + Highest](multifilter.jpg) checked two boxes, one radio and returned 210.

After each mutation the Docker inventory_ledger_check returned 201 rows with zero mismatches. Reservation and sale below are sums of movement deltas by order. Sold quantities are shown positive.

| Order | Action and result | Reserved | Sold | Check |
|---|---|---:|---:|---|
| JU-900260 | Amend first line 5 → 4 with reason | 19 → 18 | 0 | PASS |
| Same | Save private staff note, confirm, double-click prepare, dispatch | 18 at every step | 0 | PASS |
| Same | [Digital](digital.jpg), reference, double-click Complete | 0 | 18 | PASS, paid digital, four state events total and one payment event |
| JU-900244 | Complete with cash | 14 → 0 | 14 | PASS paid cash |
| JU-900259 | Cancel, Customer changed mind | 12 → 0 | 0 | PASS |
| JU-900242 | Delivery failed with reason, items returned | 12 → 12 | 0 | Ledger PASS, [retry unavailable](noretry.jpg) FAIL F02 |
| JU-900258 | Order staff [await confirmation](awaiting.jpg) | 3 → 3 | 0 | PASS |
| JU-000002 / 3 | English and Kiswahili checkout | +2 / +1 | 0 | PASS |

PASS staff note visible to staff after refresh, absent from public tracking for the matching order and test phone. [Issue list](issues.jpg) linked the new damaged-item report to JU-000002 and the same text appeared on detail. PASS [customer search](customers.jpg) for DEMO with Repeat customers and Most orders first, 47 of 55, confirmed by SQL. [First buyer](customer.jpg) has 13 orders, TSh 1,615,180 spent, history and DEMO chip.

### Inventory and Owner audit

| Items | Result and reproduction evidence |
|---|---|
| 1, 5, 7, 16 | PASS navy panels, subtle dotted background and title case on named admin pages. Collapse and expand both measured x22 y16, 44 × 44 at 1440. Contrast FAIL F05. |
| 2, 4 | PASS [inventory](inventory.jpg) quantity label/value horizontal centres matched at 643.5, 728.5, 814.5 and 899.5 px. Full-width search and dropdown. Low 6, low plus out 9, out 3. Manager received 2 EP02-B02, then counted 3 including reserved. On hand / reserved / available moved 6/3/3 → 8/3/5 → 3/3/0. Both ledger checks PASS. |
| 8 | Partial. [Disconnected check](syncresult.jpg) said nothing changed, last real sync stayed Never. No conflicting unfinished message. No Google configuration or timeout injection. |
| 9 | PASS browser Back preserved Media Library EP14-A02 + With photos after Manage photo, Products EP01-A02 after editor, Inventory EP02-B02 + Lowest stock first and separately [Out of stock](invback.jpg) with four results after count. |
| 10, 11 | PASS Owner marked you and [Active now](staff.jpg). Selected local PNG, [saved logo](logo.jpg), removed it and verified Choose a logo returned. |
| 12 | PASS Manager changed Featured on EP01-A02, restored it, expanded [product diff](diff.jpg) with name, SKU, link and Yes → No. Duplicate settings events F06. |
| 13 | PASS [draft](draft.jpg) announcement invisible in separate public context, visible in [staff preview](preview.jpg), then [public](published.jpg) after explicit Publish now. Republished original announcement and verified public restoration. |
| 14 | PASS [Edit Product](editor.jpg) puts Photo, Price, Stock and Website visibility first with Description, Product details, Identifiers, Catalogue sync, History and Archive folded. |
| 15 | PASS [Local QA Review](zone.jpg) saved inactive in SQL. [Confirmation](activate.jpg) named checkout and fee. Activated and verified true. Original four fixtures stayed active. |

### Storefront and diagnostics

PASS EP05-A02 displayed [Only 4 left](quantity.jpg), [GlideSelect](picker.jpg) offered 1–4. Picked 2, added, opened [drawer](drawer.jpg) and checked [cart](extra1.jpg). [Shop card](rollout.jpg) showed width and opacity transitions, quantity controls and updated badge. [EN checkout](checkout01.jpg) → [JU-000002](receiptEN.jpg) cash TSh 80,800. [SW checkout](checkout02.jpg) → [JU-000003](receiptSW.jpg) digital preference TSh 42,400. [Tracking](tracking.jpg) returned the matching order. [Problem report](problem.jpg) submitted. [sabuni](sabuni.jpg) returned product suggestions, Clear search emptied the field and removed the clear control. [EP02-B02](soldout.jpg) showed sold out after available reached zero, with loaded images.

82 Chromium axe runs at 390 and 1440. Owner Overview, Orders, detail, Order Issues, Products, editor, Cost Prices, Inventory, Customers, detail, More, Reports, Zones, Media, Staff, Settings, Activity, Website and Sync. Signed-out sign-in, forgot password, setup and set password. EN and SW home, shop, product, cart, checkout, tracking and contact, plus both populated carts and checkouts. No critical violations. Serious setup contrast repeated. Initial Products 390 and Customers 1440 contrast flags cleared on delayed Manager retest. No horizontal document overflow or completed broken images in the 74 initial samples. No console errors, uncaught exceptions, hydration errors, HTTP 4xx/5xx or non-abort request failures observed. 989 browser aborts during rapid navigation and route refreshes, including prefetch requests. 282 warnings, primarily unused CSS preloads and Chromium WebGL performance notices. No individual attribution of every abort.

## Coverage limits

- Scope is this commit and local data. Shared DB migration history differs as described above. No reset or destructive verification cycle. Local test accounts, orders, inventory, zone, audit and demo records remain. The additional staff actions can prevent automatic demo removal. Do not use these transactions on a hosted project.
- SQL snapshot precedes the lifecycle and checkout tests. Re-running on the mutated stack will give different totals. Direct UI totals for COGS, units sold and product sales were unavailable. Reports lacks a custom period. Tested the visible top five in each ranking. No unrelated website analytics implementation tested.
- Owner items 3, 6 and 17 excluded as requested. No real Google Sheet, external messages, payments or live data. Tested the returned-goods branch, no loss/write-off. Tracking privacy checked in rendered UI. The browser checks cover representative states, not every action at each viewport or every combination of filters. No deep-scroll position assertion on one-result lists.
