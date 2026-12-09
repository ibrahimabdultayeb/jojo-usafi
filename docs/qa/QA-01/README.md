# Current QA-01e checkpoint

See [QA-01e report](QA-01e-report.md) and the ordered
[first-run checklist](first-run-checklist.md). This section supersedes older
adapter-unavailable notes below. BE-09 remains UNAPPLIED; every gate is quarantined.

Integrated in source, fake-tested only:

- Run UUID/marker minted before insert-only Storage acquisition; identical
  owner/project/run/marker in body and upload metadata. Body plus metadata,
  nonempty object ID/version and unchanged identity must be confirmed.
- Exact target and proven policy/private-bucket checks precede Storage acquisition.
  qa_bind_lease must confirm the same run with bound===true before fixture work.
- Exact insert responses alone yield confirmed:true receipts. Workers receive
  the same run/binding. Pending or uncleaned local inventory prevents run ending.
- cleanup-executor IMPORTS Backend's docs/qa/BE-09/receipt-contract.mjs directly.
  renderOwnedCleanup is only a local validation step; its SQL is discarded.
  The only cleanup transport is qa_owned_cleanup({p:request}), with exact response
  project/run/count/unique table-ID set and per-row count===1 validation.
  An ambiguous deletion is never automatically retried and blocks the session.
- Successful work plus verified cleanup is followed by qa_end_lease, requiring
  the same run and ended===true, then owner/ID/version-checked Storage release.
  Work failure retains leases even after cleanup; no new writes after end begins.
- qa_inspect_lease_policies is integrated with pre/post checks and literal numeric
  zeros plus status proven. Unprovable is BLOCKED. Only an explicit 404 permits
  private bucket creation; no existing policy is weakened.
- Redacted immutable manifest/event files live in tests/qa/.runs/<runId>/ (ignored
  by Git). They contain allowlisted IDs/statuses, not receipt snapshots, credentials,
  contact details or raw responses. Files are flushed before acknowledgement.
  Existing run directories cannot be adopted. Recovery/retention remains manual
  and separately reviewed.

Only unchanged receipt-backed leaf fixtures are candidates for later registration.
Orders and children, inventory-dependent products, media/profiles/audit/analytics,
changed/missing/cross-run/pre-install/ambiguous rows remain BLOCKED. The server
checks transactional provenance, unchanged snapshots and all dependencies; fakes
do not prove its SQL behaviour. Full test:db and BE-07 unsafe scenarios stay refused.

Reserved first-run command: `node scripts/qa-leaf-smoke.mjs`. It is intentionally
a quarantined stub, not a registered runnable smoke test. Follow the checklist;
do not replace it with the full DB suite. No shared-data operation ran in QA-01e.

Storage info().data.metadata mapping is based on the installed SDK's custom
metadata contract. Lead must verify the deployed mapping to user_metadata and
version support; missing/unrecognised information refuses. This has NOT been
verified against hosted Storage.

---

# Current QA-01d checkpoint

[QA-01d report](QA-01d-report.md) supersedes older caller/journal status below.
All gates remain quarantined. No Supabase calls, service-key access or deployment
were performed for QA-01d.

## Keyed placement and legacy-caller status

| Script | Current status |
| --- | --- |
| scripts/lib/concrete-fixtures.mjs | Calls only jojo_place_order_attempt with a persisted UUID key and version-1 canonical intent. |
| scripts/seed-dev-orders.mjs | Already a quarantine stub before QA-01d; no placement body remained. Explicit keyed-only contract, older deployments refused. |
| scripts/verify-deployed-commerce.mjs | Already a quarantine stub before QA-01d; explicit keyed-only contract, older deployments refused. |
| scripts/rehearse-production.mjs | Removed a stale keyless-name comment only; no behaviour change or execution. |

The BE-02/deferred historical caller lists are not evidence of current script
calls. An isolated test recursively scans all of scripts/ and fails on any
unkeyed placement name, including comments and fallback paths. Backend owns
tests/db scenario migration; this checkpoint is not approval for BE-02 cutover.

### Order journal contract

A future registered runner supplies a unique durable directory and the fixture run:
`orderAttemptJournal(directory, run)`, passed as `orderJournal` to
`concreteFixtures`. Before placement it calls
`fixtures.placeOrder(values, stableOrderName)`. The name identifies the intentional
fixture order within this run; retries MUST reuse it. Use another explicit name
only for an intentional new order, never automatically after a timeout.

The journal writes exclusive immutable run/attempt files, flushes the attempt
key and exact intent before returning, then allows RPC dispatch. Missing journal,
disk failure, corrupt file, foreign run or changed intent fails closed.
The attempt includes the run marker in intent.note. Prices and display-only
phone fields are not sent as intent. Fixtures require already-normalized E.164
phones. The script projection is parity-tested against canonicalCheckoutIntent
and placedOrderSchema in Backend's source.

A confirmed response is persisted as {attemptKey, order_id, order_number}; its
creation receipt also carries exact table/id/marker ownership. A replay must match
the original receipt and is never counted as another order. Uncertain outcomes
keep the journal and require retry of the saved key/intent. JC001 or
ATTEMPT_CONFLICT is a hard failure that retains the lease and refuses cleanup.
No response/receipt failure triggers a keyless fallback.

This persists order attempts/creation receipts, not a complete cross-process
recovery implementation for all fixture types. Journal directories must live in
the runner's protected local run-state location outside tracked source, never
contain credentials, and must not be swept on failure. Current tests use
isolated temporary directories. No automatic crash recovery or live gate is enabled.

### BE-09 dependency

Backend is authoring the cleanup RPC, Storage policy inspector and atomic
customer binding in BE-09. QA-01d does not wait for or call them. Existing
cleanup/provisioning refusals remain intact. Transactional creation receipts
improve provenance but do not by themselves authorise ledger cleanup, remove
customer-binding races, or complete QA-01.

---

# Current QA-01c checkpoint

See [QA-01c report](QA-01c-report.md) and [attestation proof](attestation-proof.md).
The runbook below is current; earlier sections retain historical evidence.
QA-01 is NOT complete. No shared-data execution occurred.

# QA-01 - expanded-scope safety checkpoint

Updated 2026-12-09. Worker: Jojo - QA, Codex (GPT-6 per session instructions).
Original base: `dd96ea9`; continuation base: `b32625e`.
Branch: `granular/jojo-qa-902893`.
Granular automatically checkpointed part of this continuation as `9a6029b`.

**Status: BLOCKED / incomplete. No shared-data gate is cleared for execution.**
All 24 current isolated tests and the three required offline checks pass.
That proves the safeguards described below, not a functioning authenticated gate.
There is still no registered production-facing fixture adapter. The SQL executor,
fixture creation receipts for relational children/ledgers, and cross-process DB
session plumbing are incomplete. These are implementation work, not missing credentials.

## Mutation-path inventory

All listed script entry points now reach `scripts/lib/gate-session.mjs`.
It performs shared target verification before readiness; readiness refuses all
currently unregistered live adapters. No refusal path acquires a remote lock or
writes fixtures. Direct invocation no longer bypasses the npm wiring.

| Path / command | Current safeguard and result |
| --- | --- |
| `scripts/verify-cache-invalidation.mjs` / `verify:cache` | Legacy real-SKU update and restore removed. Refuses until a run-owned public SKU/cache adapter exists. |
| `scripts/verify-deployed-website.mjs` / `verify:website` | Legacy singleton settings writes and restore removed. Refuses: no run-owned settings path exists. |
| `scripts/verify-deployed-commerce.mjs` / `verify:commerce` | Legacy real stocked-SKU selection, phone cleanup and inventory snapshot restore removed. Refuses pending run-owned browser/ledger adapter. |
| `scripts/verify-password-link.mjs` / `verify:password-link` | Unchecked legacy Auth cleanup removed. Refuses pending checked run-owned Auth adapter. |
| `scripts/qa-staff.mjs` / `qa:staff` | Legacy account adoption, resets and password printing removed. All subcommands currently refuse. |
| `scripts/qa-screenshots.mjs` / `qa:screenshots` | Shared entry guard; legacy password reset function removed. Required capture manifest, actual counts and seven widths retained. Refuses pending deterministic run-owned state/account adapter. |
| `scripts/qa-deployed.mjs` / `qa:deployed` | Shared guard before HTTP probes, including potentially mutating job endpoint probes. |
| `scripts/seed-dev-orders.mjs` / `dev:orders` | Real-SKU/fixed-phone seeding removed. Refuses pending owned order adapter. |
| `scripts/seed-dev-zones.mjs` / `dev:zones` | Real-slug zone upserts removed. Refuses pending owned zone adapter. |
| `scripts/import-catalogue.mjs` | Shared guard before the retained business importer. Refuses; business catalogue updates are not disposable fixtures. |
| `scripts/claim-first-owner.mjs` | Shared guard before the retained real-Owner bootstrap. Refuses; no real account may be adopted for QA. |
| `tests/db/global-setup.ts` / `test:db` | Shared runner; no legacy setup/cleanup invocation or previous-run sweep. Full suite refuses. |
| `tests/db/support.ts` | All existing client creation paths reject a missing in-process verified session. No environment flag grants a session. Cross-process Vitest handoff is not implemented. |
| `tests/db/fixtures.ts` | Existing fixture helper cannot obtain a client while DB support is blocked. Not yet migrated to confirmed creation receipts. |
| `tests/db/teardown.sql.tmpl` | Unsafe SQL removed; direct execution raises BLOCKED. No phone filter, prefix deletion or disabled trigger remains. |
| `tests/db/last-owner-guard.sql` | Shared real-Owner probe removed; direct execution raises BLOCKED. Even temporary real-Owner changes are refused. |
| `tests/db/owned-cleanup.ts` | New session-checked helper renders only exact-ID/marker cleanup and requires a confirmed transaction result from an explicitly supplied verified executor. No default CLI execution. |

The names `dev:orders` and `dev:zones` map in package.json to the existing
`seed-dev-*.mjs` files; no missing `dev-*.mjs` file was substituted by guesswork.

Read-only checkers, `launch-check.mjs`, `rehearse-production.mjs`,
`gen-types.mjs`, application code, migrations and Backend-owned scenario files
were not edited. None of their live commands ran.
Operations under `tools/sync/**` are outside this scripts/tests scope and are not
claimed to use this runner.

Package script changes across both checkpoints: `test:db`, `qa:screenshots`,
`qa:deployed`, `qa:staff`, `verify:cache`, `verify:website`,
`verify:password-link`, `verify:commerce`, `dev:orders`, `dev:zones`.
No dependency or lockfile changes.

## Shared target and lease contract

`target-verify.mjs` checks exact API origin, the actual CLI link file, independently
specified `QA_APP_ORIGIN`, `BASE_URL`, staging environment and a server-derived
attestation. Values are not included in validation errors. Wrong targets or account
preflight fail before even the lease acquisition write in isolated orchestration tests.

The proposed `GET /api/qa/target` endpoint is still **not implemented** because
`src/**` remains outside this worker's scope. It must return
`{projectRef, appOrigin, appEnv}` derived from the running server's actual database
configuration, with no-store semantics and no credentials. The verifier rejects
redirects, wrong origin, wrong project and missing/invalid responses.
Lead/Backend must implement or agree an equally strong alternative.

The runner now uses `project-lease.mjs`, not the earlier local filesystem lease.
The cooperative project-wide lock is the fixed object `project.json` in a private
Supabase Storage bucket `qa-mutation-leases` on the verified development project.
All worktrees/accounts/hosts must use this same bucket and key.
Acquisition uses insert-only upload; it never overwrites an existing lock.
This follows Supabase's documented [upload concurrency behavior](https://supabase.com/docs/guides/storage/uploads/standard-uploads#concurrency).
That external contract was inspected; remote behavior was only tested with a fake.

- Bucket provisioning and policy verification have **not** happened. Lead must
  arrange a private bucket with no browser write policies and no automatic object
  lifecycle deletion; service access stays in Granular's project-scoped Vault.
- Existing objects are reported busy or stale by age; there is no automatic expiry,
  renewal or takeover. A long active run can exceed the age threshold; stale is
  an investigation signal, not proof that its owner died.
- The lease checks its opaque owner token before each mutation and before release.
  Target verification is repeated before writes.
- Failed setup, work, cleanup or ambiguous network responses retain the object.
  Stop the former process and review its confirmed creation journal before any
  manually authorised recovery. Never delete a lock merely because it is old.
- No process exit hook removes the lock. Successful work must include confirmed
  cleanup before the runner releases it.
- This coordinates compliant runners; it cannot prevent arbitrary privileged
  dashboard/CLI writes or manual lock deletion.

The old local `mutation-lease.mjs` remains solely as a tested historical primitive.
The live runner does not import it.

## Run-owned fixtures and cleanup

`run-fixtures.mjs` mints a UUID run ID. Markers are:

- SKU: `ZZ<32 uppercase UUID hex characters>-P1`
- Customer `notes`, order `customer_note`, zone `notes`: `QA-RUN:<UUID>`
- Every insert also gets a new exact UUID row ID.

Creation is insert-only, never upsert/adoption. A successful response must confirm
both ID and marker before the row becomes a cleanup receipt. Ambiguous inserts
block automatic cleanup and retain the lease. Reverse-order cleanup passes only
confirmed IDs plus markers, never phones or pre-run snapshots. The isolated fake
demonstrates preservation of unrelated stock updates and a non-owned customer
sharing a phone value. It is not evidence of PostgreSQL execution.

`owned-cleanup-sql.mjs` validates receipts and generates a single transaction:
lock each exact marked row, inspect incoming foreign keys, refuse remaining
dependencies, delete by ID AND marker, and check affected count. It never disables
append-only triggers or permits implicit cascade/SET NULL changes to other rows.
Composite/unsupported foreign keys fail closed. This is intentionally conservative.

**Limit:** child rows and append-only ledger receipts need a reviewed adapter.
An order with events or a product with inventory will currently be refused, not
silently cleaned. The SQL has source-generation tests only; no PostgreSQL parser,
database or CLI has executed it. Do not describe this as a finished commerce cleanup.

## Exact changes required from Backend/Lead

Backend still owns scenario files. None was edited.

1. `tests/db/02-auth.test.ts`: the test invoking `last-owner-guard.sql` via
   `npx supabase db query --linked` must move to a genuinely isolated database
   transaction harness or be explicitly BLOCKED on shared development. It must
   use verified target/lease plumbing and never deactivate real Owners.
2. `tests/db/13-operations.test.ts`: the
   `describe("expiring an unconfirmed reservation")` tests set
   `reservation_expiry_minutes`, invoke project-wide expiry, then set it back to
   null. Move these to an isolated target or an explicitly run-scoped API.
   Do not restore the singleton row. Its settings-constraint writes also need an
   isolated transaction so a broken constraint cannot commit a real change.
3. `tests/db/14-website-and-safety.test.ts`: remove shared settings
   `beforeAll` snapshot / `afterAll` restoration and every test that commits
   singleton changes. Preserve these scenarios on an isolated database/transaction
   harness; do not silently skip them and call the full suite PASS.
4. When the owned fixture journal is integrated, orders created by the helper
   functions in `07-commerce`, `08-order-lifecycle`, `09-admin-operations`,
   `10-sheet-sync`, `13-operations` and direct inserts in `01-schema`
   need `customer_note`/`p_customer_note` carrying that run's marker plus
   confirmed creation receipts. Phone-based counting in `07-commerce` should
   filter by run marker. No hidden rewrite of scenario payloads was introduced.
5. Lead/Backend implements the server attestation under `src/**`.
   QA then completes concrete fixture/SQL/Auth/browser adapters and the Vitest
   worker-session handshake, adds runner-level integration proofs, and registers
   only reviewed gates. Present exported adapter interfaces are not completion.

## Exact commands and current evidence

Run the safe isolated gate:

```powershell
node --test tests/qa/safety.test.mjs tests/qa/project-session.test.mjs tests/qa/owned-cleanup.test.mjs
npm test
npm run typecheck
npm run lint
```

Results on this continuation: **24/24 isolated tests**, **260/260 Vitest tests
in 22 files**, **typecheck PASS**, **lint PASS**.
The isolated tests use fake Storage, fake row adapters, temporary local directories,
a child Node process and generated SQL strings. No shared gate was executed.
The earlier `isolated-tests.tap` belongs to the first checkpoint;
[isolated-expanded.tap](isolated-expanded.tap) is this continuation's 24-test output.

Additional source checks: git diff inspection, mutation/restore search and
`git diff --check`. Some initial PowerShell glob searches were corrected to
rg's `-g` form; they did not execute scripts or modify data.

No screenshots, traces, browser assertions, build, authenticated check, hosted SQL,
QA reset, cleanup, migration, message, merge, rebase, push, stash or reset ran.

Environment re-check command:

```powershell
Get-ChildItem Env: | Where-Object Name -match 'SUPABASE|APP_ENV' | Select-Object -ExpandProperty Name
```

Exact names observed, values never printed:

- `APP_ENV`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`

The URL variable is now present, superseding the earlier checkpoint's observation.
No service-role or staff credentials were requested or needed for isolated work.

## QA-01c first-run runbook (supersedes earlier checkpoint instructions)

**Current state: no shared-data gate is ready pending credentials.** In particular,
test:db remains refused for BE-07, fixture setup integration, cleanup implementation
and policy inspection. Do not remove the refusal to try the new adapters.
The attestation blocker is resolved. Earlier counts and blocker lists above are
historical evidence, not results from QA-01c.

### Required Vault entries

Use Granular's project-scoped Vault, enabled for this project:

- SUPABASE_SERVICE_ROLE_KEY: absent here; absence is BLOCKED: credentials.service.
- NEXT_PUBLIC_SUPABASE_URL: recorded development API origin only.
- NEXT_PUBLIC_SUPABASE_ANON_KEY: development public client credential.
- APP_ENV: staging.
- BASE_URL and QA_APP_ORIGIN: both http://localhost:3003 for this worker.
- NEXT_PUBLIC_SITE_URL: optional; if present its origin must match this server.
  Never change it silently to conceal an attestation mismatch.

No .env files. No SUPABASE_DB_URL, management access token or additional paid
service is required by the chosen HTTP cleanup proposal. Generated Auth passwords
stay in memory. No existing staff password is reset.

### Read-only and isolated commands Lead can run now

```powershell
git status --short
Get-ChildItem Env: | Where-Object Name -match 'SUPABASE|APP_ENV|BASE_URL|QA_APP|NEXT_PUBLIC_SITE' | Select-Object -ExpandProperty Name
node --test tests/qa/*.test.mjs
npm test
npm run typecheck
npm run lint
```

In a separate terminal, start `npx next dev -p 3003` if this worktree's server
is not already running. Then run `node scripts/lib/prove-attestation.mjs`.
That proof sets the two local origins in memory, reads the injected server
configuration, and emits result labels only.

### CLI link - BLOCKED for CLI execution, unnecessary for HTTP

supabase/.temp/project-ref is absent. Never manufacture the file.
Before a reviewed step that uses the Supabase CLI with --linked, Lead must run:

```powershell
npx supabase login
npx supabase link --project-ref <recorded ref>
```

Use the recorded DEV_PROJECT_REF constant in scripts/lib/target-verify.mjs;
do not paste a secret into a command. CLI operations must call
verifyConfiguredTarget({ requireCli: true }) before launching the CLI.
This applies to any future CLI SQL executor, linked schema/type generation,
and linked migration commands. This task does not run or authorise migrations.
Existing db:types/db:types:check are CLI-based and require linking.
No HTTP gate, PostgREST/Auth fixture operation, Storage lease or attestation GET
needs this link. The selected cleanup proposal uses HTTP; we did not choose an
unverified `supabase db query --linked` command as an executor.

### Backend contracts and one-time bucket provisioning

Lead must first review/integrate BE-07 and the contracts in QA-01c-report.md.
Backend must implement and review the proposed narrow cleanup RPC and a
service-role-only Storage policy inspector. No migration is supplied here.
Provisioning defaults to BLOCKED: bucket.policy-inspector-unavailable; the Storage
API alone cannot read pg_policies, and a private bucket does not prove policy safety.

After the inspector adapter is implemented and reviewed, with Vault credentials
available, Lead runs once:

```powershell
node scripts/lib/provision-lease-bucket.mjs
```

The adapter checks the recorded project, validates policy evidence before writing,
creates PRIVATE qa-mutation-leases only on an explicit 404, rereads the bucket,
and rechecks policies. Existing private buckets are verified without update;
public buckets, permissions errors, missing evidence and ambiguous creates refuse.
It never installs or removes policies. Current executable intentionally stops before
creating anything because the inspector is unavailable. No environment flag
bypasses this refusal.

### Exact first shared-data sequence after integration and review

1. Confirm the reviewed commit registers **only test:db**, completes fixture
   preparation/manifest/receipt integration, and holds the same project lease
   through setup, all workers, checked cleanup and release.
2. Confirm the Vault names above and run the live attestation proof.
3. Run the provisioning command successfully using the reviewed policy inspector.
4. Run the four offline checks above on that exact integrated commit.
5. Only after Lead marks QA-01's safety prerequisites satisfied:
   `npm run test:db`. Do not run direct Vitest, legacy seed/reset scripts or
   a second gate beside it.
6. Review scenario counts and cleanup confirmation before declaring a pass.

This is a conditional first-run sequence, not permission to execute it now.
Browser/admin/cache/website/password-link gates remain refused: they still lack
reviewed run-owned scenario lifecycles, independent account/profile designation
where applicable, and checked cleanup. Persistent demo seeds, catalogue import
and Owner bootstrap are not disposable QA operations.

### Stop and recovery

Any target/account mismatch stops before lease acquisition. Missing credentials,
missing CLI link for a CLI operation, unverified policies, skipped scenarios,
unconfirmed receipts or failed cleanup are BLOCKED/FAIL, never PASS.
An exception after lease acquisition retains the project.json object, even if
confirmed owned fixture cleanup succeeds. No automatic stale-lock takeover.

On ambiguity, stop all runners; preserve the local process and in-memory receipts
where possible. Record only exact owned IDs/run markers and error codes, never keys
or passwords. Do not retry a create, scan by phone, adopt an old manifest, reset
shared settings, disable triggers or sweep by prefix. A reviewer must reconcile
exact creation receipts and dependencies against the held lease. Process loss
currently needs manual reviewed recovery: a durable receipt journal is still a
registration prerequisite. Only after all requests are quiescent and owned cleanup
is verified may Lead explicitly remove the exact abandoned lease object.
No automated recovery/removal command is included.

## Review decision

Do not mark QA-01 complete or schedule Backend's shared-data suite yet.
Review the retired unsafe implementations, shared guards, fake-based lease and
fixture proofs, and conservative cleanup generator as a safety checkpoint.
Remaining blockers include both external ownership dependencies and unfinished
adapter integration; passing offline checks does not erase those limitations.
