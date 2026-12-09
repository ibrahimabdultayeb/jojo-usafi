# Deferred SQL

Files here are NOT applied by any tool. Do not add this directory to migration
discovery, rehearsal or deployment scripts. Active migrations live in
supabase/migrations.

## Checkout cutover: caller migration complete at source level (BE-10 / BE-11)

| Former legacy caller | Migrated commit | Status |
| --- | --- | --- |
| tests/db/07-commerce.test.ts | 0e97ba9 | Shared keyed helper, fresh UUID per intended order |
| tests/db/08-order-lifecycle.test.ts | 0e97ba9 | Shared keyed helper |
| tests/db/09-admin-operations.test.ts | 0e97ba9 | Shared keyed helper |
| tests/db/10-sheet-sync.test.ts | 12e1069 | Shared keyed helper |
| tests/db/13-operations.test.ts | 12e1069 | Shared keyed helper; existing BE-07 refusals retained |
| tests/db/17-lifecycle-bypass.test.ts | 12e1069 | Shared keyed helper |
| tests/db/18-checkout-attempts.test.ts scenario 10 | 12e1069 | Legacy invocation removed; explicit BLOCKED placeholder and documented catalog probe |
| docs/qa/BE-09/customer-binding.scenarios.sql | BE-11 (this change) | Fresh keyed attempt; canonical run-marked intent; UNRUN |
| scripts/lib/concrete-fixtures.mjs | 46d25e4 | Keyed RPC with canonical intent and durable attempt journal |
| scripts/seed-dev-orders.mjs | 26ff998 | Keyed-only contract; no legacy path; live adapter remains refused |
| scripts/verify-deployed-commerce.mjs | 403ec58 | Keyed-only contract; no legacy path; live adapter remains refused |

The frontend keyed recovery source is merged (UI-07, including verification
commit 9e78bf4); deployment is not claimed here. The unit guard
src/lib/commerce/keyed-callers.test.ts scans tests/, scripts/, src/,
supabase/dev-only/ and docs/qa/**/*.sql for legacy calls/quoted names.
Markdown prose, supabase/migrations/ and supabase/deferred/ are excluded.
BE-11 adds authored SQL coverage, without individual caller exemptions. Generated unquoted
schema type declarations are not callers and were not manually rewritten.
Guard commits: 58c8eba and 38a6beb (equivalent QA regex compatibility fix).

## What still blocks promotion

1. **Deployment and drain:** ship the reviewed keyed frontend/server and keyed
   service callers; drain every older deployment, scheduled process and in-flight
   request. No keyless fallback. Source migration does not establish deployment.
2. **Lead runtime verification:** verify expansion
   20261209121000_checkout_attempts.sql is applied on the authorized target;
   complete the required serialized keyed-placement/recovery/permissions evidence
   under the target/lease/QA safety rules. The database scenarios are authored and
   typechecked, NOT executed. Existing fixture cleanup and BE-07 gates remain
   runtime verification prerequisites, not unresolved legacy caller code.
   Regenerate types/retire the forward overlay in that authorized workflow.

No remaining executable legacy caller migration is outstanding in the guarded
trees. Neither blocker is waived by passing offline tests.

## Promotion and post-cutover verification

Only after the prerequisites are evidenced, promote checkout_attempt_cutover.sql
with a NEW timestamp later than every applied migration AND every currently queued
migration. Never reuse 20261209122000. Review and apply through the authorized
workflow, then refresh the PostgREST schema cache.

Scenario 10 stays explicitly skipped as BLOCKED until promotion and Lead evidence.
Its old RPC invocation was removed to enforce the no-legacy-caller invariant;
docs/qa/BE-10/cutover-verification.sql is the authored, UNRUN read-only replacement.
It refuses ANY public legacy placement overload and requires the keyed signature.
Lead must also verify PostgREST cache freshness and keyed runtime behavior; a
catalog assertion alone is insufficient. Replace the BLOCKED placeholder only
with a reviewed runtime catalog-verification adapter/evidence path, never a no-op
or a dynamically assembled legacy call to evade the guard.

No SQL execution, deployment or production promotion occurred in BE-10.
