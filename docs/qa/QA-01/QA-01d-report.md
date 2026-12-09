# QA-01d - keyed QA and operational order placement

Agent identity: Jojo QA / Codex specialist.

## Status

Needs review. QA-01d source migration and isolated acceptance checks complete.
QA-01 is not complete; every shared-data gate remains quarantined.
This is not permission to promote the deferred BE-02 cutover.

## Base, result and branch

- Starting HEAD: fd1f0e3d7930689a84fd92758da3971d72ba6316.
- Permitted merge: git merge --no-edit setup/granular-workspace-2026-12-09.
- Synced base: 379d328c204a47425c6898c4fd249e198814fdc5.
- Merge fast-forwarded without conflicts; git status was clean afterward.
- Branch: granular/jojo-qa-902893.
- Script checkpoints: 46d25e4 (fixture migration), 26ff998 (seed contract),
  403ec58 (commerce verification contract).
- Final result is the report/test commit containing this document, after those
  three checkpoints. Exact final SHA is supplied in the handoff message.

## Observed problem and resulting behaviour

concrete-fixtures.mjs still used the unkeyed placement RPC. A lost response could
not supply a transaction-bound creation receipt for safe recovery.

It now calls only jojo_place_order_attempt(p_attempt_key, p_intent). A runner
must supply a run-bound durable order journal and a stable fixture-order name.
The journal exclusively writes and flushes the UUID and canonical intent before
the RPC. It reuses that key on retries, refuses changed intent under the same name,
and never silently generates a replacement key on failure.

Canonical intent version 1 retains the run marker in note, combines/sorts SKU
quantities, trims text, and excludes prices. The QA input contract requires
normalized E.164 phones. Offline tests compare this script projection with the
actual canonicalCheckoutIntent and placedOrderSchema TypeScript implementations;
no src files were edited or executed against a service.

The full response is validated. The journal confirms attemptKey, order_id and
order_number, and the fixture receipt adds exact table/id/marker ownership.
A replay must match that receipt and does not append another order receipt.
JC001/ATTEMPT_CONFLICT hard-fails and blocks cleanup/retry, retaining the lease
through the existing exception lifecycle. Malformed responses, failed receipt
persistence and transport ambiguity retain the pending attempt and refuse cleanup.

## Operational script disposition

Both seed-dev-orders.mjs and verify-deployed-commerce.mjs were already quarantine
stubs in the merged source; neither contained a placement implementation to migrate.
Their retired business-data logic was not resurrected. Each now explicitly
requires the shared keyed fixture adapter/journal for future registration and
labels older-deployment compatibility as REFUSED. There is no keyless fallback,
even when the keyed RPC is unavailable. Each was committed separately.

The source-wide guard also found a stale keyless name in a rehearsal comment.
Only that comment was corrected; the rehearsal script was not run.
No unkeyed placement name remains anywhere under scripts/, including comments.

## Changed paths

- scripts/lib/concrete-fixtures.mjs
- scripts/lib/order-attempt-journal.mjs
- scripts/lib/checkout-attempt-contract.mjs
- scripts/seed-dev-orders.mjs
- scripts/verify-deployed-commerce.mjs
- scripts/rehearse-production.mjs (comment only)
- tests/qa/adapters.test.mjs
- tests/qa/keyed-contract.test.mjs
- docs/qa/QA-01/README.md
- docs/qa/QA-01/QA-01d-report.md

No tests/db files, src files, migrations, deferred SQL, package gate entries or
credentials were changed.

## Checks actually run

| Exact command | Result |
| --- | --- |
| git merge --no-edit setup/granular-workspace-2026-12-09 | Clean fast-forward |
| node --test tests/qa/adapters.test.mjs | PASS during migration |
| node --test tests/qa/keyed-contract.test.mjs | PASS, 3 tests |
| node --test tests/qa/*.test.mjs | PASS, 41 tests, zero skipped |
| npm test | PASS, exit 0 |
| npm run typecheck | PASS |
| npm run lint | PASS |
| git diff --check | PASS |

The npm test tool output was truncated, so this report does not invent a final
application-test count. Its command completed with exit 0.

Isolated coverage includes persisted-before-RPC observation from disk, lost
response after a fake commit, same-key retry, replay deduplication, both conflict
codes, changed-intent rejection, journal reopen, foreign/corrupt journals,
distinct intentional order keys, malformed responses, receipt disk failure,
missing journal, and zero placement calls on preparation failure.

## Evidence level and limits

Source and isolated/offline tests only. Existing safety tests start localhost
fixture/broker servers and real isolated Vitest workers; all Supabase operations
are fakes. No Supabase calls of any kind, service-key inspection, live attestation,
shared-data run, build, migration, deployment, push, browser check or screenshot
was performed in QA-01d. No .env file or credential was created/read.

The order journal is not a complete automatic recovery system for every fixture.
A future registered runner must protect its local run directory, restore the
whole fixture context after a process crash, preserve unresolved journals, and
validate cleanup before releasing its lease. File flushes were tested in normal
process execution, not simulated power failure.

Backend is authoring cleanup RPC, policy inspector and atomic customer binding
in BE-09. None was called or bypassed. The transactional creation receipt does
not itself authorise append-only ledger deletion or eliminate the current
client-side customer-binding race. Runtime deployment/cutover remains unverified.

## Next useful task

Lead reviews these script checkpoints alongside Backend's scenario caller
migration. Integrate reviewed BE-09 contracts and the full run/cleanup lifecycle
before enabling any gate. Recheck every caller and drain old deployments before
promoting deferred cutover SQL through the separately authorised workflow.
