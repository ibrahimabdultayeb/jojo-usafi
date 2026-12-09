# Atomic run-owned customer binding

UNAPPLIED / DEVELOPMENT ONLY: supabase/dev-only/03_qa_customer_binding.sql.
Chosen instead of a normal forward migration: the guard depends on private
development lease/receipt evidence, so shipping it to production would be wrong.
It also reserves QA-RUN: only in development. No src changes or RPC body rewrite.

Both legacy jojo_place_order and keyed jojo_place_order_attempt call the same
transactional placement body. Its phone upsert happens before inserting orders.
A BEFORE INSERT orders trigger checks the actual customer_id, exact phone,
canonical run marker, active verified lease and server insertion receipt.
A mismatch raises JQ001 and rolls back the ENTIRE placement transaction, including
the preceding customer upsert and any updated timestamps/name/email. No customer
modification from a rejected fixture placement commits. The guard does not claim
the attempted UPDATE statement never ran; it proves atomic rollback.

The unique phone upsert holds the selected customer row lock until commit.
A concurrent phone insert/update either wins first and is checked, or waits;
a client precheck is not the ownership boundary. The trigger additionally locks
the customer row for direct order inserts. Missing customers are refused: an
auto-created unmarked customer cannot be silently adopted. Same-run precreated
customers have an insertion receipt with the matching phone and run marker.
Ordinary orders with no QA-RUN: note return immediately; their logic is unchanged.
Production receives none of these objects.

Installation refuses any existing QA-RUN: order, so old keyed replay bindings
cannot bypass the new guard. Review old fixture residue manually; never delete
it or change markers just to install. Runtime replay returns an existing saved
confirmation and performs no new binding/upsert. This does not prevent a separately
authorized later staff operation from editing a customer.

Exact Lead apply: after 01 and 02, while all runners are stopped and before any
fixture order is created, verify development marker/target as in design.md,
then apply the exact reviewed 03 file in that project's owner SQL Editor.
Verify qa_order_customer_binding is an enabled BEFORE INSERT row trigger on
public.orders; its function has SECURITY DEFINER, empty search_path and no
PUBLIC/anon/authenticated/service_role direct execution. Confirm both placement
entry points still use the shared body. Do not invoke placement for verification
until the isolated harness is reviewed. Inspect existing QA orders read-only
before installation; any is BLOCKED. Reload schema cache after the full install.

## Authored, unrun database evidence

customer-binding.scenarios.sql is a transaction/rollback script, excluded from
migration discovery and protected by an unconditional BLOCKED statement. It
contains assertions for same-run keyed success/replay, non-run phone collision
rollback through BOTH RPCs, missing-customer refusal, cross-run marker drift,
and unchanged ordinary returning-customer behavior. It requires a reviewed
isolated harness with its own product/zone/stock and lease context; it has NOT run.

Additional two-session scenarios required before claiming concurrency proof:

1. Session A inserts the collision-phone simulated non-run customer, holds the
transaction. Session B starts keyed run-marked placement. Release A's commit;
B must fail JQ001, and A's exact customer snapshot must remain unchanged.
2. Session A changes the owned customer's marker under row lock. B starts fixture
placement. Commit A; B must fail JQ001 and leave no attempt/order/reservation.
3. Reverse ordering: B acquires the upsert lock first; A must wait. B may commit
only against its then-matching run customer. A's later authorized update is a
separate operation, not a race allowing B to adopt an unrelated row.
4. On every rejection compare exact fixture customer and inventory snapshots,
order/event/ledger counts and absent attempt binding, not merely error text.

These are authored concurrency protocols, NOT executed tests. QA must supply
explicit barriers and rollback/isolation; Promise.all alone is not proof of a
particular lock ordering. Never run them on real customer data.

QA must migrate fixture placement to the keyed RPC with a stable attempt UUID
and canonical intent note=run.marker. Precreate the customer by insert-only,
confirm its exact ID/marker, and retain phone receipt. Existing keyless placement
cannot produce the checkout_attempts provenance required by cleanup.
No change here makes fixture orders cleanable: their append-only history remains
BLOCKED. Keep the shared-data order gate refused.

PostgreSQL INSERT/ON CONFLICT locking reference:
https://www.postgresql.org/docs/15/sql-insert.html
