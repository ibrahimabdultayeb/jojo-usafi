# FINAL-QA-1 · Local release candidate e2f644d

Tested 19 December 2026 EAT. Local Next production build on 127.0.0.1:3003, Docker Supabase only. Read the audit, dashboard brief, plan and demo runbook. No reset, hosted access, deployment or application changes. Checked active Node processes. Reused 95 shelf products, Upanga and JU-000001. Added the other three local placeholder zones using database fees. Generated and loaded the demo transaction once. 260 demo orders, 52 demo customers, 201 ledger matches. Docker recorded 29 of 31 migration versions. Both missing history records (20261220100000 and 20261220110000) had schema changes already installed, including audit triggers, inactive zone default, staff function, draft table, policies, logo and publishing functions. Did not replay or mark them applied.

## Findings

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

## Coverage limits
