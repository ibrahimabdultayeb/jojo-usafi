# QA-01 — expanded-scope safety checkpoint

Updated 2026-12-09. Worker: Jojo — QA, Codex (GPT-6 per session instructions).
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

## First serialized authorised shared-data run

**There is no runnable shared-data gate in this checkpoint.**
Do not remove a readiness refusal or invoke a legacy helper as a workaround.

After Backend's scenario changes, the server-binding contract, private lease bucket,
concrete adapters and isolated runner proofs are integrated and reviewed, Lead's
first full DB command remains:

```powershell
npm run test:db
```

It must then be wired to one verified session held through setup, tests, confirmed
owned cleanup and release, with failures retaining the lease. It intentionally
returns BLOCKED in this checkpoint. Local servers, if needed, use port 3003.
Target variables and authorised service credentials belong in Granular's Vault;
no .env file should be created. Browser/admin gates additionally remain BLOCKED
without independently designated development Manager and Order staff identities.
Account validation must precede lease acquisition and password writes.

## Review decision

Do not mark QA-01 complete or schedule Backend's shared-data suite yet.
Review the retired unsafe implementations, shared guards, fake-based lease and
fixture proofs, and conservative cleanup generator as a safety checkpoint.
Remaining blockers include both external ownership dependencies and unfinished
adapter integration; passing offline checks does not erase those limitations.
