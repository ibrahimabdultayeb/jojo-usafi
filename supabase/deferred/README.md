# Deferred SQL

Files here are NOT applied by any tool. Do not add this directory to migration discovery, rehearsal, or deployment scripts. The active migration directory is supabase/migrations.

## Checkout attempt cutover preconditions

Expansion 20261209121000_checkout_attempts.sql must be applied first. Complete BE-02 client-contract steps 2-3 before promotion:

- Ship the keyed Frontend and server together, including persisted key/payload, refresh recovery and retry despite a failed fresh quote. Never fall back to keyless placement.
- Migrate every legacy service caller; drain old deployments and in-flight requests. Regenerate database types in the authorized workflow and retire the forward-type overlay.
- Known legacy callers: tests/db/07-commerce.test.ts, tests/db/08-order-lifecycle.test.ts, tests/db/09-admin-operations.test.ts, tests/db/10-sheet-sync.test.ts, tests/db/13-operations.test.ts, tests/db/17-lifecycle-bypass.test.ts, scripts/seed-dev-orders.mjs, scripts/verify-deployed-commerce.mjs. Recheck callers at promotion; this list is not an exemption for new callers.

## Promotion

Only after the prerequisites are evidenced, promote checkout_attempt_cutover.sql into supabase/migrations with a NEW timestamp later than every applied migration and every currently queued migration. Never reuse 20261209122000. Review and apply through the authorized database workflow, then refresh the PostgREST schema cache.

Scenario 10 in tests/db/18-checkout-attempts.test.ts remains explicitly skipped as BLOCKED until promotion/application. Enable its preserved legacy-function-absence assertions in the promotion change. A skip is never a pass. Runtime verification requires QA-01 clearance, verified development target and the project-wide lease.
