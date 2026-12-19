# Removable admin demo

**Remove before launch.** Demo stock changes the public storefront. Products can appear in stock and become orderable, and some products will show low or zero stock. Reports include demo payments and sales. New checkouts can reserve that stock and copy demo costs into their own item snapshots. Keep public ordering paused during this exercise. Do not call or message the test numbers.

## What changes

The generator creates 260 orders over 90 Dar es Salaam calendar days for 52 repeat and occasional buyers. It uses the database clock, the current public shelf, effective prices and four active zones with their existing fees. It never changes the catalogue, zone definitions or order number sequence.

| Order state | Count |
| --- | ---: |
| Completed and paid | 208 |
| Cancelled | 21 |
| Delivery failed | 10 |
| New | 6 |
| Awaiting confirmation | 3 |
| Confirmed | 4 |
| Preparing | 3 |
| Out for delivery | 5 |

Completed payments include 97 cash and 111 digital. Two deliveries are prepaid and three await collection. There are 28 discounts, 174 preferred delivery times and eight issues split equally between open and resolved. The Overview banner counts all demo orders regardless of date filter and appears only for Owners and Managers. Orders and Customers show DEMO chips.

## Ownership and removal

- Orders use channel `demo`, numbers `JU-900001` through `JU-900260` within the reserved range ending at `JU-999999`, names starting with `DEMO · ` and notes starting with `[DEMO DATA]`. Customers use the same name prefix, phone numbers `+255700000001` through `+255700000052` and notes `[DEMO] jojo-demo-1`.
- Inserted records have deterministic UUIDs starting with `d3e00100` and a separate group per table. Items belong to marked orders. Events and movements use the system actor **Demo data** without a staff ID. Movement reasons and cost notes are `[DEMO]`. Issue messages start with `[DEMO]`.
- Resolved issues require a non-null Auth foreign key. One banned, credential-free `auth.users` row has the marker `jojo-demo-1` in its app metadata. It has no email, phone, password, identity or admin profile. Removal deletes it after the issues.
- Costs target 85% of the public shelf at 55–80% of effective prices, effective 120 days ago. Existing current costs take priority. The ordinary item-cost trigger captures snapshots. All insert triggers stay enabled.
- Receipts dated 100 days ago fund stock. Every line reserves stock, then completion deducts the sale or cancellation and failed delivery release the reservation. Receipts record whether the main inventory row already existed and its previous timestamp. Quantities always come from the ledger.
- Removal checks ownership and foreign keys before deleting. It briefly disables only the named movement and event append-only triggers for their deletes and the inventory timestamp trigger to restore unchanged timestamps. It re-enables each inside the transaction. It recalculates affected balances from surviving movements, checks every ledger row and aborts on any leftover demo ID.

**Use the hosted demo for review.** A staff note, new unmarked event or movement, or real checkout linked to demo records can prevent automatic removal. Exercise changes that create those records on local Docker. If cleanup refuses, inspect the dependency or stock shortfall with the Owner. Avoid broad deletes or disabling foreign keys. Unrelated receipts survive cleanup.

## Lead runbook

Use the approved project in Granular's Vault. The helper reads `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_ACCESS_TOKEN` and sends each complete SQL file as UTF-8 to the [Supabase Management API SQL endpoint](https://supabase.com/docs/reference/api/v1-run-a-query). It performs separate read-only checks before and after each write. No service-role API calls are involved.

From the integrated repository root in Windows PowerShell, check the selected project first.

```powershell
powershell.exe -NoProfile -File scripts/demo-data/lead.ps1 -Action Check
```

Confirm the printed project reference is the intended one, the role is `postgres`, there are four active zones, at least six shelf products and zero ledger errors. Apply the dashboard and order-issues migrations before using the demo. Choose a quiet window because both transactions take write locks. The lock timeout is five seconds.

Load the demo once.

```powershell
powershell.exe -NoProfile -File scripts/demo-data/lead.ps1 -Action Seed
```

This runs `node scripts/demo-data/seed.mjs` offline to produce the single ignored file `tmp/demo-seed.sql`, then sends it in one transaction. The generator uses a fixed seed. Repeating Seed on a loaded demo leaves the rows unchanged. Expect 260 demo orders, zero ledger errors and the Owner or Manager warning on Overview.

After review, remove the demo in a separate transaction.

```powershell
powershell.exe -NoProfile -File scripts/demo-data/lead.ps1 -Action Remove
```

This sends [remove.sql](../../scripts/demo-data/remove.sql). Expect zero demo orders and zero ledger errors. Check that the warning disappears and verify real stock before opening checkout. If the network response is unclear, run Check before retrying. Never reset a hosted database.

## Local proof

[Authenticated local Overview at 1440 pixels](overview-1440.jpg) · 336,781 bytes. The local checkout control `JU-000001` adds one new order alongside the six demo orders. The four zones are labelled local placeholders using the database fee default. The hosted database was never contacted. The management request format was checked offline with a simulated response.

On 19 December 2026 the local shelf contained 95 public products. The demo created 798 items, 1,776 events, 81 costs and 1,632 movements comprising 95 receipts, 798 reservations, 662 sales and 77 releases. Of the items, 652 had cost snapshots. All 201 inventory rows reconciled.

The authenticated Owner's rolling 30-day results showed TZS 25,546,440 collected, TZS 6,446,704 gross profit, 31.46% margin and 82.41% cost coverage. The daily series had 30 distinct revenue totals. Of 77 products sold, three were out of stock and five had less than seven days of cover. These totals depend on the local catalogue, date and prices.

The round trip compared the binary control order and table digests, including inventory timestamps, the checkout attempt and order sequence. It verified zero leftovers, all 201 ledger matches, refusal of an unrelated staff note, survival of a later receipt, repeat removal, reseeding and a second unchanged seed.

To reproduce, use the disposable stack in [LOCAL-DB](../qa/LOCAL-DB/REPORT.md). The reset commands erase its local fixtures. Run one line at a time and stop on any failure. Start the stack via the linked instructions if needed.

```powershell
$env:Path = 'C:\Program Files\Docker\Docker\resources\bin;' + $env:Path
node scripts/lib/local-db-stack.mjs status
node scripts/lib/local-db-stack.mjs reset
npm run test:db:local
node scripts/lib/local-db-stack.mjs reset
node scripts/demo-data/local.mjs prepare
node scripts/demo-data/seed.mjs
node scripts/demo-data/verify-local.mjs verify
node scripts/demo-data/local.mjs build
node scripts/demo-data/browser-local.mjs
```

The verification script leaves the local demo loaded. The build helper runs `npm run build` with local Supabase settings. The browser check starts and stops a background server on 127.0.0.1 port 3471, creates disposable local staff, signs in via Chromium and saves the JPEG. Local-only removal is `node scripts/demo-data/local.mjs remove`.

Fresh checks passed for TypeScript, ESLint, 879 unit tests, 601 translation keys and the production build. The local database suite passed 334 tests with four skips. Browser assertions covered Owner and Manager visibility, Order staff exclusion, EN/SW, keyboard sidebar operation, reduced motion, chips and page overflow at 390, 430, 768, 1024, 1440, 1920 and 3440 CSS pixels. These checks do not establish hosted readiness.
