# BE-01 — lifecycle write boundary

Status: **needs-review**. Source implementation and regression authoring complete; the required unmodified schema gate fails on Windows CRLF. Authenticated verification is **PENDING QA-01**, credentials and Lead's serialized development run. No database, QA account or Sheet was contacted.

Base: `dd96ea9` on `granular/jojo-backend-a8abb4`. Initial clean status and origin were verified. First checkpoint: `9071f56`. Final handoff commit is supplied in the agent report.

## Observed defect and change

The historical grants permit authenticated staff to change order state, payment fields, reasons and lifecycle timestamps directly. The staff RLS policy admits every active staff role. Managers/owners also have direct inventory INSERT/UPDATE permission. These writes do not invoke the ledger/event-producing RPCs.

New forward migration `20261209120000_lifecycle_write_boundary.sql` removes both the table-level order UPDATE privilege and the explicit historical column UPDATE grants, then grants back only `staff_note` and `whatsapp_opened_at`. Removing only table UPDATE would leave the column grants effective. Lifecycle timestamps are not annotations and are now transaction-owned. Reservation fields were never granted and remain denied.

Inventory INSERT/UPDATE/DELETE is revoked for PUBLIC, anon and authenticated: this closes direct quantities, initial balances, location/key rewrites and upserts. No inventory column-level mutation grants exist in the reviewed migration history. The count timestamp remains controlled by the count RPC; no direct application writer needs it.

RLS, SELECT privileges, triggers, service-role access and RPC signatures are unchanged. The stock RPCs execute as their definer and retain their own manager/owner checks. The order RPCs remain service-only, behind existing server authorization; authenticated clients must not receive EXECUTE just to make this test pass. No GUC flag or forgeable caller-supplied trigger bypass was introduced.

## Complete dependent write-caller map in src/

| Caller | Existing route | Fate |
| --- | --- | --- |
| `src/lib/admin/actions.ts:54 advanceOrderAction` | authorize orders.advance; service RPC jojo_advance_order with actor | Unchanged; allowed |
| `src/lib/admin/actions.ts:78 completeOrderAction` | authorize orders.recordPayment; same RPC with payment and actor | Unchanged; allowed |
| `src/lib/admin/actions.ts:104 cancelOrderAction` | authorize orders.cancel; service RPC jojo_cancel_order | Unchanged; allowed |
| `src/lib/admin/actions.ts:129 failDeliveryAction` | authorize orders.cancel; service RPC jojo_fail_delivery | Unchanged; allowed |
| `src/lib/admin/actions.ts:171 amendOrderAction` | authorize orders.advance; service RPC jojo_amend_order | Unchanged; allowed |
| `src/lib/admin/actions.ts:276 addStockAction` | authorized session RPC jojo_add_stock | Unchanged; definer writes and role check retained |
| `src/lib/admin/actions.ts:302 countStockAction` | authorized session RPC jojo_count_stock | Unchanged; definer writes and role check retained |
| `src/lib/commerce/checkout.ts:120 placeOrder` | service RPC jojo_place_order | Unchanged; creates order/reservation before WhatsApp |
| `src/app/api/jobs/expire-reservations/route.ts:41 POST` | protected job; service RPC jojo_expire_reservations | Unchanged; BE-03 race remains separately queued |
| `src/lib/sheets/create.ts:143 createOne`, called by createNewProducts | service client INSERT of zero inventory at line 242 | Unchanged; no session privilege needed |

Full-source searches for orders/inventory access, RPCs, quantity writes and annotation fields found no direct session write caller requiring conversion. Order reads in `src/lib/admin/orders.ts` and `reports.ts`, catalogue inventory reads in `src/lib/catalogue/admin.ts`, and Sheet availability reporting in `src/lib/sheets/run.ts` retain their read access. Quote/tracking RPCs are unchanged. Neither staff_note nor whatsapp_opened_at has a direct write caller in src today; their explicitly supported historical annotation permission is preserved and tested. No UI/component changes required.

## Regression coverage authored, not executed

`tests/db/03-rls.test.ts` now expects SQLSTATE 42501 for the previously successful direct state/timestamp change and asserts the fixture stayed new.

`tests/db/17-lifecycle-bypass.test.ts` authors **24 role-expanded scenarios** (eight per owner/manager/order-staff):

- Each protected order column, valid combined payment/completion patch and mixed annotation/state patch denied; persisted order, stock, ledger and events unchanged.
- Staff note and WhatsApp timestamp permitted without lifecycle changes.
- Direct inventory quantity patches, initial balances, upsert and deletion denied; no extra location or ledger row.
- Service-only order RPC execution denied to each session, including caller-supplied actor.
- Service-mediated advance/completion/payment parity with correct staff actor; rejected digital payment without reference rolls back; replay produces no duplicate sale/event.
- Cancellation releases reservations once with the cancelled event, actor and ledger parity.
- Amendment reserves the delta; failed delivery with loss writes the matching damage_loss movement and actor/event.
- Manager/owner receipt and count use RPCs, including definer INSERT of missing inventory; staff denied; matching count creates no movement.

A dedicated run-token SKU starts at zero, receives stock through the legitimate RPC and reconciles every movement against current on_hand/reserved. No snapshot restoration, shared-product stock reset or bespoke cleanup is introduced. Cleanup delegates to the harness's run-token product/customer ownership; QA must review this integration after QA-01. Fixture amounts are explicitly isolated test data.

Order parity uses service calls with each signed-in role's resolved actor, matching the database half of existing server actions. It does **not** prove browser authentication or execution of authorize() in a deployed server. Existing offline permissions tests cover the role matrix. The suite needs service credentials unavailable in this worker.

## Checks actually run

| Exact command | Result |
| --- | --- |
| `git log --oneline -1`, `git status --short --branch`, `git remote -v` | Expected base, clean branch, expected origin |
| `npm ci` | PASS; 377 packages installed. npm reported 16 dependency vulnerabilities; no dependency changes made |
| `npm run schema:check` | **FAIL**: generated database.types.ts “has no Tables block” |
| `npm run typecheck` | PASS, including new DB test compilation; rerun after final test edits |
| `npm run lint` | PASS; rerun after final test/diagnostic edits |
| `npm test` | PASS: 22 files, 260 offline unit tests; does not include tests/db |
| `node docs/qa/BE-01/schema-lf-diagnostic.mjs` | PASS, static diagnostic only: 23 migrations, 447 statements, 31 tables, 2 views, 16 enums, 37 functions |
| `git diff --check` | PASS |

The schema failure is the pre-existing LF-only regex at `scripts/schema-check.mjs:354`. The generated contract has CRLF in this Windows checkout. The diagnostic normalizes that one read **in memory**, then invokes the unchanged schema checker; no source file, generated types or original script is rewritten. This isolates the failure but is **not a pass for the required npm command**. Lead/QA should normalize line endings at the contract read (or make the regex CRLF-aware), then rerun the normal command. scripts/ and generated types are outside this worker's ownership.

Vault verification listed only NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and APP_ENV names. No values printed and no .env files created. No build, server, browser, live test, database migration application, QA account reset or Sheet operation ran.

## Integration and limitations

- Review and integrate the forward migration and tests. Historical migration files are untouched. Application deploy ordering has no interface dependency because all active write callers already use the intended paths.
- QA-01 must pass first. Lead then schedules migration application and one serialized authenticated run against the verified development target. Do not run the old harness or a hosted reset.
- The required normal schema gate is still failed; assign its CRLF fix to the script owner. Runtime acceptance remains pending.
- Migration is transactional and changes privileges only; no data rewrite/backfill. Do not roll back by restoring broad grants, since that reopens the defect. If a missed legitimate caller appears, add a narrow RPC/annotation privilege in another reviewed forward migration.
- Existing direct inventory_movements inserts and broad self-attributed order_events insert policy are not changed here. They can create misleading ledger/history rows independently of a quantity/state change and merit a separate bounded hardening task; BE-01 denies the requested direct order/quantity mutations.
- No screenshots or browser traces exist. Evidence is **source plus offline checks**, not authenticated runtime.
- Next planned work is in [next.md](next.md).
