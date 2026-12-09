# QA-01e - BE-09 runner integration

Agent identity: Jojo QA / Codex specialist.

## Status

Needs review. Offline integration and fake acceptance checks complete.
QA-01 is NOT complete; every mutation gate remains quarantined. BE-09 remains
UNAPPLIED. No full DB-suite registration or live leaf scenario is included.

## Base, result and branch

Starting HEAD: 16736b703abc8d03c3d32731fdfa7245f7f9c5d0.
Permitted merge fast-forwarded cleanly to ef1b89f3fca67097372cb3897774ae4c2642af6b.
git status was clean afterward. Branch: granular/jojo-qa-902893.

Checkpoint commits:
- 49b02da: run-bound insert-only Storage metadata.
- 63f7565: policy inspection and bind/end lifecycle.
- f12b3ab: exact confirmed receipts and JSON-only cleanup RPC.
- 7d4e58e: durable redacted manifests/inventory.

Final documentation/test commit contains this report; exact final SHA is in the
handoff message.

## Observed problem and resulting behaviour

The runner previously had no SQL-side lease binding, policy inspector or executable
cleanup contract. It could not validate Backend's transaction receipts.

It now mints the run UUID/marker before Storage acquisition, uses the identical
binding in body/upload metadata, and confirms both plus object ID/version.
Uploads remain insert-only; existing objects, missing metadata/version, changed
identity and ambiguous acquisition refuse without adoption or retrofit.

After target/readiness and proven policy/private-bucket checks, Storage is acquired
and qa_bind_lease must confirm the same run with literal bound===true. A failed
or unknown binding retains Storage; no retry runs. Workers receive the same
run/binding and cannot start new writes once ending begins.

Only exact successful insert responses produce confirmed:true receipts. Pending
writes and exact confirmed IDs/markers are journaled. Keyed order placement from
QA-01d remains intact; observed children still cannot become creation receipts.

cleanup-executor directly IMPORTS docs/qa/BE-09/receipt-contract.mjs; it is not a
port. renderOwnedCleanup runs locally only and its returned SQL is discarded.
The only cleanup request is client.rpc("qa_owned_cleanup", {p:request}).
Exact project/run/count, unique table-ID set and literal per-row count===1 are
required. Orders/children are refused before RPC. Backend remains responsible for
transactional provenance, unchanged snapshots and dependency checks on leaf rows.

Malformed/partial/unknown cleanup poisons the session and prevents subsequent
writes/end/release even when a caller catches the error. Each executor can send
only one cleanup request; ambiguity never retries. Successful work and checked,
complete inventory are followed by qa_end_lease with matching run/ended===true,
then owner/object-ID/version-checked Storage removal. Work failures retain both
leases even after successful cleanup.

The policy adapter calls qa_inspect_lease_policies with no caller parameters,
requires exact project/bucket, status proven and numeric zeros. Bucket provisioning
retains pre/post inspection, strict private validation and 404-only creation.
No policy is weakened, no anonymous canary write is used.

Durable run-state lives under ignored tests/qa/.runs/<runId>/ by default.
Manifest/event files are exclusively created and flushed; only allowlisted typed
IDs/statuses are persisted. Pending and confirmed inventory must clear before end.
Raw responses, credentials, customer details and server receipt snapshots are
excluded. Existing run directories are never reopened for adoption.
Order-attempt intent journals remain private retry state, distinct from server
receipt tombstones. No server receipt-list/adoption API is used.

## Changed paths

Scripts:
- scripts/lib/project-lease.mjs
- scripts/lib/backend-lease.mjs
- scripts/lib/gate-session.mjs
- scripts/lib/provision-lease-bucket.mjs
- scripts/lib/cleanup-executor.mjs
- scripts/lib/concrete-fixtures.mjs
- scripts/lib/run-journal.mjs
- scripts/lib/run-fixtures.mjs
- scripts/lib/worker-session.mjs
- scripts/lib/gate-policy.mjs
- scripts/qa-leaf-smoke.mjs (quarantined reserved entry only)

Tests:
- tests/qa/be09-integration.test.mjs
- tests/qa/adapters.test.mjs
- tests/qa/project-session.test.mjs
- tests/qa/worker-vitest.test.mjs
- tests/qa/safety.test.mjs
- tests/qa/.gitignore

Documents:
- docs/qa/QA-01/README.md
- docs/qa/QA-01/first-run-checklist.md
- docs/qa/QA-01/QA-01e-report.md

No src, migrations, dev-only SQL, Backend contracts or DB scenario files changed.

## Checks actually run

| Exact command | Final result |
| --- | --- |
| git merge --no-edit setup/granular-workspace-2026-12-09 | Clean fast-forward |
| node --test tests/qa/project-session.test.mjs | PASS at Storage checkpoint |
| node --test tests/qa/be09-integration.test.mjs | PASS at lifecycle/cleanup checkpoints |
| node --test tests/qa/adapters.test.mjs | PASS after confirmed-receipt integration |
| node --test tests/qa/*.test.mjs | PASS: 58 tests, zero skipped |
| npm test -- --reporter=dot | PASS: 563 tests / 43 files |
| npm run typecheck | PASS |
| npm run lint | PASS, no warnings in final run |
| git diff --check | PASS |

One intermediate safety assertion assumed every named quarantine entry had an
npm script. It was updated to separately verify the new direct leaf entry's
quarantine, without editing package.json. One unused test import warning was
removed. Final reruns passed.

The integration tests use fake Storage/RPCs and temporary journal directories.
They cover happy ordering, exact metadata, busy/lost/version/refusal cases,
malformed/error/throwing bind/end, strict policy proof, 404 provisioning, private
bucket refusal, invalid/partial/duplicate/foreign cleanup replies, no SQL payload,
order/child refusal, exact confirmed inserts, journal failure/redaction/adoption,
failure after cleanup retaining leases, and no new writes during end.
Earlier safety proofs still cover target/account rejection and lease exclusion.

## Evidence level and limitations

Source + isolated fakes/offline tests only. Local broker/redirect fixtures and
isolated Vitest workers ran as part of existing tests. No Supabase calls, service
key access, live attestation, SQL execution, database queries, migrations, shared
data, deployment, screenshots, browser assertions or production changes occurred.

Storage info().data.metadata is the installed SDK's custom metadata shape.
Its deployed mapping to storage.objects.user_metadata and object version support
still require Lead verification; absent/unrecognised evidence refuses. No live
Storage compatibility claim is made.

Backend SQL's actual locks, triggers, privilege enforcement and unchanged-row
provenance have not executed here. Products with automatic dependencies refuse;
orders, inventory, order items/events/movements, media, profiles, analytics, audit
and all other FK dependencies remain BLOCKED. BE-07 Owner/settings refusals remain.

The reserved first-run command is node scripts/qa-leaf-smoke.mjs. It is a refused
stub, not a registered live test. Keeping all gates quarantined means no shared-data
run is currently ready; the checklist explicitly stops rather than suggesting
test:db or a helper invocation as a workaround. A reviewed leaf scenario must be
registered separately before Lead authorises that command.

File flushes and failure handling were exercised in ordinary processes; power-loss
durability and automatic crash recovery are not claimed. Unknown remote deletion
outcomes require reviewed recovery; no automatic retry, expiry, tombstone sweep
or retention policy was introduced.

## Next useful task

Lead reviews this exact diff and first-run checklist. Separately authorise the
development-only installation/verification in the documented order, establish
deployed Storage metadata compatibility and provable policies, then review/register
one narrow leaf-only smoke lifecycle. Keep the full database suite and orders
refused until their cleanup/isolation prerequisites are separately satisfied.
