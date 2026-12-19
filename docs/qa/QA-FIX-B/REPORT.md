# QA-FIX-B verification

**F01, F02 and F06 passed locally** on 19 December 2026. The worktree merged setup at `dc18c8f` and ran `npm install`. Code commits are `04bda52` and `ef502cf`. The [original findings](../FINAL-QA-1/REPORT.md) also cover F03–F05, which are outside this change.

## F01 · Customer money and roles

The [server reader](../../../src/lib/admin/orders.ts) verifies `customers.view` and checks `analytics.view` before selecting columns. For Order staff the cross-customer order query selects only `customer_id`. It counts orders without fetching prices and omits the spend property. The list, detail and metadata use that reader. Owner and Manager retain completed-order spend, including a legitimate zero.

**Individual order amounts stay visible** in order lists, detail and the customer's order history so staff can collect the right payment. Customer history loads transactions for that customer only. Order counts, last order, phone, email and delivery addresses remain available. This restricts built-in customer aggregates. Staff with legitimate access to individual orders can still add up those transactions themselves.

![Order staff see the demo customer's contact details and order count without spending](order-staff.jpg)

## F02 · Failed delivery

[Business rules](../../BUSINESS_RULES.md) allow a direct return from failed delivery to out for delivery. The order list and detail use the same next-action rule. English and Kiswahili copy explains the stock consequences.

| Staff choice | Order and stock |
| --- | --- |
| Returned to shop | The order remains failed. Its units stay reserved and unavailable to other shoppers. |
| Send out again | Reuse the reservation and update dispatch time. The existing lifecycle operation records the transition. Completion still requires payment and deducts the sale once. |
| Cancel after return | Release the reservation once. On-hand stock stays unchanged. |
| Missing items | Write off the loss and close the reservation. No retry is offered. Cancellation cannot put missing items back into stock. |

![The next step for returned items explains retry and cancellation](delivery-retry.jpg)

The server authorizes `orders.advance`. Only the service role can invoke `jojo_dispatch_order` through the API. The operation locks the order and checks the active actor. A retry uses the order ID and exact failure timestamp as its key. The database checks reserved units against that order's ledger for each line, rejects stale or unkeyed retries and delegates dispatch to `jojo_advance_order`. Replaying a successful dispatch creates no additional event or movement. A later failure needs its own key.

The retry creates an attributed state change and an `order.delivery_retry` audit record in one transaction. The combined Activity Log displays the order event once. The original failure remains in history. There are no new direct lifecycle write grants.

## F06 · Settings activity

The migration replaces the generic settings trigger condition and updates the two detailed functions. Each sets `jojo.audit_suppress` locally for its settings write and immediately restores the previous value. Ordinary edits in the same transaction still log. Other triggers are unaffected. Existing historical duplicates are preserved.

On local Docker a logo change produced both `settings.logo.set` and `settings.updated` before the migration. After the migration only `settings.logo.set` appeared. The database test also proved one Owner publication, one Manager logo removal and one ordinary attributed settings update, with no entry for a stale publication.

## Local verification

| Command or evidence | Result |
| --- | --- |
| `npx tsc --noEmit` | Passed |
| `npx eslint src` | Passed |
| `npm test --silent` | 1,008 tests passed across 99 files, including customer projections, unauthorized access and dispatch keys |
| `npm run i18n:check` | 853 EN and SW keys passed |
| `npm run schema:check` | Passed offline, 32 migrations and 36 tables. The existing ADM-02 pending notice remains. |
| `npm run build` | Passed using the local Docker environment from `localStatusEnvironment()`. All 224 static pages generated. |
| `node scripts/test-qa-fix-b-local.mjs` | Passed against local Docker PostgreSQL. Pending migration and all test changes rolled back. |
| Chromium against the local production build | Authenticated Order staff, Manager and Owner passed customer list and detail checks. The three temporary logins and profiles were removed. |

The [focused SQL tests](../../../tests/db/qa-fix-b.sql) cover execute privileges, the lifecycle write boundary, retry and replay, stale keys, cash completion, cancellation twice, stock loss, ledger reconciliation and settings attribution. They ran under the relevant database roles within a transaction. A separate rollback check retried the original **JU-900242** with 12 units and no new stock movements, then verified its original failed state after rollback.

Before and after the SQL run there were **263 orders including 260 demo orders, 201 matching inventory rows and zero ledger mismatches**. The pending function was absent again after rollback. No reset or reseed was needed. The full `npm run test:db:local` suite requires a fresh stack and was not run against these shared fixtures.

Browser assertions covered customer spend visibility, individual amounts, contact access, retry and cancellation explanations, the failure dialog, closed reservations, keyboard access, reduced motion and the Kiswahili retry label. Customer list, customer detail and held delivery had no horizontal page overflow at 390, 430, 768, 1024, 1440, 1920 and 3440 CSS pixels. Browser checks opened dialogs without saving shared orders. SQL tests exercised the actual writes.

To repeat the database checks, use the [local Docker stack](../LOCAL-DB/REPORT.md) with active test Owner, Manager and Order staff profiles, plus a public SKU with six available units. The runner verifies loopback bindings and uses the local container's psql. Run from the repository root.

```powershell
$env:Path = 'C:\Program Files\Docker\Docker\resources\bin;' + $env:Path
node scripts/lib/local-db-stack.mjs status
node scripts/test-qa-fix-b-local.mjs
```

## Lead handoff

1. Confirm target and migration history. Verify the existing order lifecycle, reservation guard, activity trigger (`20261220100000`) and website draft/logo functions (`20261220110000`) are present. The shared local stack's history is not evidence of hosted state.
2. Apply **[20261221100000_admin_delivery_and_audit.sql](../../../supabase/migrations/20261221100000_admin_delivery_and_audit.sql)** once as postgres in timestamp order using the approved migration process. For the Management API SQL endpoint, send the entire UTF-8 file as a single query including its transaction and record the migration version through the release process. Do not reset hosted data.
3. Verify `public.jojo_dispatch_order(uuid,uuid,timestamptz)` resolves in the API schema and only the service role has API execute access. Apply the migration **before** releasing the application because both first dispatch and retry call it.
4. Confirm customer visibility with each role. On a designated test order, check returned items, retry and cancellation in separate scenarios. Verify one attributed activity entry per publish or logo change. Use disposable fixtures for state-changing checks and keep demo data out of launch reporting.

No hosted database, Vault or deployment was accessed.
