# BE-09 handoff

Agent identity: Codex / GPT-6

Task / role: BE-09 / Jojo - Backend

Status: needs-review; AUTHOR ONLY, every SQL file UNAPPLIED.

## Base, commits and scope

Started at 67dc4a2. Authorized merge of setup/granular-workspace-2026-12-09
fast-forwarded cleanly to f888807; status was clean before implementation.
Branch: granular/jojo-backend-a8abb4.

- 5d69fc9: owned cleanup/lease/receipt contract, design and offline checks.
- 4b6055a: conservative Storage policy inspector, design and offline tests.
- 86f526a: atomic customer-binding guard, authored DB scenarios and offline tests.
- Final handoff/reference-adapter commit contains this report.

Changed only supabase/dev-only/ and docs/qa/BE-09/. No scripts/, tests/qa/, src/,
normal migrations, dependency files or existing scenario files were edited.
No rebase, reset, force, deploy or push. Final status checked after commit.

## Observed problem and contracts

QA's cleanup executor deliberately refused because neither caller-observed IDs
nor the Storage lease body provided server-side deletion provenance. The lease
body is not readable through SQL, so the new binding explicitly requires mirrored
owner/project/run metadata and pins the exact Storage object id/version in a
private server registry. Transactional insertion receipts cannot adopt old rows.

supabase/dev-only/01_qa_owned_cleanup.sql:
service-only qa_owned_cleanup(jsonb), qa_bind_lease(jsonb), qa_end_lease(jsonb).
Private RLS tables and empty-search-path definers. Cleanup requires the complete
confirmed exact-ID journal, unchanged insertion snapshots, exact markers and a
still-held matching lease; locks parents/children; refuses all remaining incoming
dependencies and unsupported keys; validates everything before deleting exact IDs;
returns the exact deleted set and counts. No trigger disabling/snapshot restore.

Orders derive creation provenance from jojo_private.checkout_attempts. This does
NOT authorize later history deletion. Every order cleanup is explicitly BLOCKED:
no append-only exception is introduced. Shared fixture order runs remain unrunnable.
Leaf cleanup is deliberately conservative; changed rows and dependencies block it.

supabase/dev-only/02_qa_storage_policy_inspector.sql:
service-only read-only qa_inspect_lease_policies(). Scans policies for BOTH Storage
tables, PUBLIC/anon/authenticated and inherited roles, including broad policies.
Returns exact project/bucket and numeric zero only when proven; otherwise the
policy fields are "unprovable". Existing safe media policies may therefore block
provisioning. No policy mutation/canary write is supplied.

supabase/dev-only/03_qa_customer_binding.sql:
BEFORE INSERT orders trigger verifies the upsert-selected customer row under lock,
same-run marker/phone, active lease and transactional insertion receipt. Rejection
rolls back the preceding customer upsert in the SAME transaction. Works for both
placement entry points; ordinary notes return immediately. No checkout rewrite.
Preexisting run-marked orders block installation to avoid grandfathered replay.

All FOUR files (including BE-13's 00 marker installer) are DEVELOPMENT ONLY and must NEVER reach production. Customer
binding also stays dev-only because it depends on the private development
lease/receipt registry. No production migration is proposed.

## Exact Lead apply and verify procedure

Detailed, reviewable instructions: [design.md](design.md),
[policy-design.md](policy-design.md), [customer-design.md](customer-design.md),
[qa-integration.md](qa-integration.md). These are instructions for later explicit
Lead execution, not actions performed by BE-09.

1. Stop runners and verify no held lease. Independently select development
   dyjhacbbedytcstxxjzl in the Dashboard, cross-check URL and target-verify constant.
   Never select production. Verify BE-02 expansion is applied; cutover stays deferred.
2. In that verified development SQL Editor, as owner, run
   supabase/dev-only/00_qa_dev_marker.sql once. Expect exactly one constrained
   development/project row in private jojo_qa.installation, RLS enabled and no
   PUBLIC/anon/authenticated/service_role grants. Duplicate install refuses.
   BE-13 replaces ALTER DATABASE SET, refused by hosted Supabase (42501);
   no connection defaults or reconnect are required.
3. Apply the exact reviewed files 01, 02, 03 in that order through the same
   development SQL Editor. No auto-installer or migration-discovery change exists.
   Each guards installation/runtime using the private administrative
   installation row. These markers are not cryptographic project attestation:
   a privileged operator could copy them. Dev-only placement, target verification,
   restore exclusions and production absence checks are the primary boundary.
4. Run [verify-installation.sql](verify-installation.sql), read-only: inspect RLS,
   ACLs including PUBLIC, empty search paths, service-only public RPCs, private
   function restrictions, five enabled triggers and initially empty registry.
   Inspector may report unprovable, which is BLOCKED. No mutation canary.
5. Reload PostgREST's schema cache through the approved workflow. QA must implement
   metadata/bind/end, keyed placement, journal matching and policy adapters before
   removing only resolved refusals. Exact edits are listed in qa-integration.md.
6. In the normal production release verification, jojo_qa schema, public qa_*
   functions, qa_* triggers and the development marker table must be absent; dev-only
   files/schema must be excluded from deployment and restore inputs.
   Any presence blocks release. This task does not connect to production.

## Checks actually run

| Command | Result |
| --- | --- |
| node --test docs/qa/BE-09/*.test.mjs | PASS: 18 offline tests |
| npm run typecheck | PASS |
| npm run lint | PASS, zero errors; one inherited warning at docs/qa/UX-01/recheck-ui-06/compare.mjs:38 |
| npm test | PASS: 498 tests, 38 files |
| npm run schema:check | PASS: 24 migration files, 462 statements |
| node docs/qa/BE-01/schema-lf-diagnostic.mjs | PASS: same existing migration counts |
| node docs/qa/BE-09/sql-check.mjs | PASS: includes 3 dev-only files in memory, 27 total virtual files / 503 statements |
| node docs/qa/BE-09/sql-check.mjs --diagnostic | PASS: same extended counts through BE-01 diagnostic |
| git diff --check and staged diff check | PASS |

The adapter's test exercises both checker modes and confirms every SQL input is
byte-unchanged. Pure receipt-helper tests cover malformed/duplicate/partial replies
and ID/marker/owner mismatches. Other tests inspect SQL contract invariants.
These are static source checks, NOT PostgreSQL/PLpgSQL compilation, hosted schema
validation or authenticated execution. The existing schema checker is lexical;
it cannot establish actual trigger behavior, locking, grants or Storage version
compatibility.

## Authored runtime scenarios and limitations

customer-binding.scenarios.sql has six real-RPC assertion scenarios inside a
rollback transaction and an unconditional BLOCKED guard until an isolated
harness is reviewed. customer-design.md adds explicit two-session race protocols.
None ran. These are not fake passing/skipped live evidence.

No SQL execution, service key access, environment-file change, catalogue/Storage/
Auth mutation, database reset, deploy or push. No production object was created.
QA scripts and BE-07 blockers remain untouched.

Next useful action: Lead reviews these contracts and especially production
exclusion, Storage metadata compatibility and conservative blocker scope. QA then
integrates only reviewed adapters and durable journals. Order/ledger cleanup or
an isolated target is STILL required before any shared commerce fixture run.

## BE-11 follow-up - 9 December 2026

Status: AUTHOR ONLY, ready for review. Base: 3ab213b on
granular/jojo-backend-a8abb4; working tree was clean before edits.

- customer-binding.scenarios.sql: scenario 3 now uses a fresh UUID and the
  canonical keyed intent, retaining the run-marker note and collision phone.
  It still requires rejection with the non-run customer unchanged, and now also
  asserts that no failed checkout attempt persists. Replay alone reuses its key.
  Scenario 6 retains its ordinary note to test ordinary returning customers.
  There was no direct orders INSERT scenario in this file to preserve.
- src/lib/commerce/keyed-callers.test.ts: recursively includes docs/qa/**/*.sql
  and supabase/dev-only/. Markdown prose and migration/deferred SQL remain outside
  the guard; no individual executable caller exemption was added.
- docs/qa/BE-10/cutover-verification.sql: exact catalog-name equality expressed
  as an anchored pattern to avoid a quoted callable-name false positive.
  The absence assertion is unchanged; this is not a function invocation.
- supabase/deferred/README.md: caller inventory and guard coverage updated.

Fresh offline verification: npm run typecheck PASS; npm run lint PASS with no
warnings; npm test -- --reporter=dot PASS (593 tests, 47 files).
The initial npm test exposed the catalog-probe false positive above; the rerun
passed after its correction. Vite emits an existing config-loader warning.
git diff --check PASS. SQL remains UNRUN; no database or Sheet writes, deployment,
or push. The unconditional isolated-harness blocker remains intact.

Next: Lead reviews this commit; BE-12 can follow. Runtime/cutover gates remain
separate and are not satisfied by these source checks.

## BE-13 follow-up - 10 December 2026

00 now owns the existing private installation table; 01 reads it at install and
runtime instead of database settings. Missing/wrong markers fail closed. Other
lease, receipt, cleanup and permission safeguards are unchanged. See
[BE-13 report](../BE-13/REPORT.md) for fresh offline evidence; SQL remains UNAPPLIED.
