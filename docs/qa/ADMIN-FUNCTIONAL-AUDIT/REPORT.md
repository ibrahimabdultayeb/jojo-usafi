# Staff admin functional audit

In progress on `8b04a401`.

## What the checks established

The shop took a test order, and staff could finish it and record payment. The missing delivery step in the earlier report came from an older local database. The repository has the change it needs.

## Orders and delivery dispatch

- The original local database had no `jojo_dispatch_order`. The repository defines it in [the delivery migration](../../../supabase/migrations/20261221100000_admin_delivery_and_audit.sql). I applied that file to an isolated copy of local Supabase and confirmed the local API exposed the function. I left the original database alone. This establishes a local version gap. Production was never queried.
- In Chromium I added one EP01-A06 to the storefront basket, selected Kariakoo and checked out. I found JU-000008 in Orders, opened it, confirmed it, started preparation, sent it for delivery, chose cash and completed it. The order survived reloads. SQL confirmed completed, paid, cash and both timestamps. [Completed order](order-completed.jpg)
- As Order Staff I marked demo order JU-900243 as postponed, with the items returned. After reload I chose **Send out again**. The database and the reopened page both showed it out for delivery again. [Failed delivery](delivery-failed.jpg) · [Rebooked](rebooked.jpg)

## Overview compared with the local database

I checked the seven days from 14 through 20 December 2026 in Tanzania time before the test checkout. I used direct counts and sums from the underlying tables, independent of the dashboard calculation.

| Measure | Overview | Local records |
|---|---:|---:|
| Revenue collected by payment date | TZS 6,026,130 in Daily trend, 6.0M on the card | TZS 6,026,130 |
| Delivery fees in those payments | TZS 88,000 | TZS 88,000 |
| Orders completed by completion date | 20 | 20 |
| Orders placed, excluding cancellations | 47 | 47 |
| Distinct website sessions | 4,055 | 4,055 |
| Sessions with an order | 6 | 6 |
| Conversion | 0.1% | 6 ÷ 4,055 = 0.14797%, which rounds to 0.1% |

The session check used the original snapshot before this audit's storefront visits. Tracking started on 19 December. The session totals cover only the recorded part of the week. These are local test figures.

## Problems by severity

## Page checks and cleanup
