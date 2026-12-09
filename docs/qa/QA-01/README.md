# QA-01 — blocked safety checkpoint

Date: 2026-12-09. Worker: Jojo — QA (Codex, GPT-6 per session instructions).
Base: `dd96ea9`. Branch: `granular/jojo-qa-902893`.
Implementation checkpoint: `bcca070`; the subsequent commit finishes reporting and inline stock-panel recognition.

**QA-01 is NOT complete. Do not schedule Backend's shared-data tests yet.**
The changes quarantine unsafe entry points and provide isolated safety primitives.
They do not replace the commerce fixtures, wire a functioning live gate, or establish
a distributed project-wide lease. No development mutation or browser gate ran.

## What changed

- Eight npm gate entries now call `scripts/lib/shared-data-gate.mjs`, which exits
  BLOCKED before importing legacy runners. Entries: `test:db`, `qa:screenshots`,
  `qa:deployed`, `qa:staff`, `verify:cache`, `verify:website`,
  `verify:password-link`, `verify:commerce`. Only package script entries changed.
- Owned commerce, QA staff, deployed QA and screenshot entry points also reject
  direct invocation. DB support rejects direct client/setup use. Previous DB
  manifests no longer trigger automatic cleanup in global setup.
- Target validation checks exact API origin, independent expected app origin,
  actual CLI link file, staging environment and server-derived attestation.
  Error messages omit input values. It does not trust a project-ref substring.
- Account validation compares independent designation, manifest, Auth ID/email,
  server-controlled app metadata and active staff profile ID/role. It rejects
  Owners, altered identities and missing designation. This helper is **not yet
  wired into the legacy resets**; their owned entry points remain quarantined.
- A filesystem lease uses one fixed home-directory location keyed by project,
  shared across this user's worktrees. Exclusive creation rejects another process;
  heartbeat, ownership checking and stale reporting are implemented. No automatic
  stale takeover. This primitive is **not yet wired around live gates** and does
  **not** coordinate another OS account, computer or CI runner.
- Screenshot QA declares required captures plus staff/behaviour phases; counts
  screenshots only after successful capture, records missing scenarios as BLOCKED,
  and reports actual counts in `preview/screenshots/scenario-report.json`.
  Missing openers fail; a click must reveal the dialog or the explicitly recognised
  inline stock panel. Staff and behavioural phases cannot erase collected failures.
  Capture entries describe images, not proof of persistence.
- Widths now include 1920 and 3440 alongside 390, 430, 768, 1024 and 1440.
  Local screenshot default is port 3003. No server was started.

## Acceptance ledger

| Requirement | Evidence and remaining work |
| --- | --- |
| Wrong target/account fails before writes | Isolated validator tests pass. Shared module is not integrated into every live runner; quarantine prevents owned/named npm runners from reaching writes. |
| Project-wide mutation lease | Isolated separate-process collision, stale lease and owner mismatch tests pass. Current primitive covers one OS account only; gate wrapping and distributed coordination remain incomplete. |
| Run-owned SKU/customer/orders and exact cleanup | **Not implemented.** Legacy commerce SKU selection and inventory snapshot restore remain in quarantined source. No claim that unrelated live writes survive that legacy cleanup. |
| Strict required scenarios and actual counts | Isolated report tests pass; screenshot instrumentation added. Deterministic order-state fixtures and browser runtime verification remain incomplete. |
| 1920 and 3440 groundwork | Source verification passes. No screenshots captured. |

The repository still contains unsafe direct entry points outside this worker's
scope. In particular, invoking unmodified verification scripts directly bypasses
the npm quarantine. This is a workflow guard, not a security boundary.

## Isolated evidence

Actually executed:

| Command | Result |
| --- | --- |
| `git log --oneline -1` and status/remote inspection | Correct base; clean initial working tree; expected feature branch and origin |
| `npm ci` | PASS; 377 packages installed. npm reported 16 dependency vulnerabilities; no dependency edits made |
| Environment-name-only inspection | `APP_ENV` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` present; `NEXT_PUBLIC_SUPABASE_URL` absent in the Granular terminal |
| `node --test tests/qa/safety.test.mjs` | PASS: 12 isolated tests |
| `npm test` | PASS: 260 tests, 22 files |
| `npm run typecheck` | PASS |
| `npm run lint` | Initial new-test variable-name lint error fixed; subsequent runs PASS |
| `node --check scripts/qa-screenshots.mjs` | PASS; syntax only, no execution |
| `node --test --test-reporter=tap tests/qa/safety.test.mjs \| Tee-Object -FilePath docs/qa/QA-01/isolated-tests.tap` | PASS: 12 tests; saved evidence |

The test suite uses temporary directories, a child Node process, fake responses
and in-memory values. It never imports a legacy gate or contacts a server.
The final source assertion is **source evidence**, not browser evidence.
The tests are deliberately separate from the existing Vitest include pattern;
run the explicit Node command above as well as `npm test`.

[Isolated test output](isolated-tests.tap). Screenshots: **0**. Browser traces: **0**.
Authenticated checks: **0**. No build, database gate, reset, cleanup, deployment,
migration operation or customer message was performed.

## One gate Lead can run now

Only the isolated safety gate is ready:

```powershell
node --test tests/qa/safety.test.mjs
```

It creates synthetic lease files exclusively under fresh temporary directories and
removes those temporary files after each test. It acquires no shared development
lease, needs no credentials and creates no database fixtures.

There is **no ready authorised shared-data command in this checkpoint**.
The eventual first Backend command remains:

```powershell
npm run test:db
```

That command intentionally returns BLOCKED now. Do not remove its quarantine or
invoke Vitest directly to work around it. A successful isolated test run is not
authorisation to run the legacy teardown.

## Requirements before enabling that one serialized Backend gate

1. Backend/Lead must own the full fixture/teardown contract, including
   `tests/db/fixtures.ts`, `tests/db/run-context.ts`,
   `tests/db/teardown.sql.tmpl` and shared-settings test scenarios. These are
   outside this worker's assigned editing scope. Current cleanup matches orders
   and customers by phone, automatically derived token phones can collide, and
   tests include shared settings snapshot restoration.
2. Provide a trustworthy server target-binding mechanism. The new verifier
   proposes `GET /api/qa/target` with no redirects and no cached response,
   returning `{projectRef, appOrigin, appEnv}` derived from the running server's
   actual configuration. That endpoint does **not** exist in this checkpoint;
   implementing it belongs under `src/**` and requires Backend/Lead ownership.
   Treat this as a proposed interface to review, not a requirement to expose secrets.
3. Wire target verification, account verification, fixture creation and cleanup
   under one lease held from before the first shared write until cleanup is
   verified. The local lease path is
   `~/.jojo-usafi/mutation-leases/<development-project-ref>.json`.
   All machines/accounts need a common authoritative lease before claiming
   project-wide exclusion. On stale/lost lease, stop and investigate the owner and
   abandoned fixtures; never delete or steal the lease automatically.
4. Replace commerce real-SKU selection and inventory restoration with run-owned
   product/customer/order IDs. Use a clearly labelled random run namespace
   (for example `ZZ<run-token>-P1` and `zz<run-token>` slugs), explicit ownership
   records, insert-only creation, collision refusal and exact-ID cleanup.
   Do not adopt pre-existing rows on phone/name collision. Cleanup must check
   ownership and foreign references and leave unrelated rows and updates intact.
   **These cleanup guarantees are requirements, not guarantees supplied here.**
5. Harden `scripts/verify-cache-invalidation.mjs`,
   `scripts/verify-deployed-website.mjs` and
   `scripts/verify-password-link.mjs` at their direct entry points. They are
   outside this worker's owned paths. Cache changes a real SKU; website restores
   shared settings; password-link cleanup does not check all deletion results.
6. Provision required target configuration through the project-scoped Granular
   Vault. Later DB execution needs an authorised service credential. Browser/admin
   execution additionally needs independently designated development Manager and
   Order staff accounts plus verified server-controlled fixture metadata.
   No credential or account creation was attempted here.
7. Add isolated runner-level tests proving wrong targets/accounts result in zero
   writes, cleanup preserves unrelated concurrent updates, failed setup cleans only
   owned IDs, and all entry points respect the same lease. Then review exact diffs
   and enable only the first gate. Keep all other gates quarantined until reviewed.

Without designated development staff accounts, browser/admin release coverage
remains BLOCKED. Backend DB fixtures may create their own run accounts after their
own lifecycle is hardened; they must never borrow a real Owner account.

## Handoff

Lead should assign/expand the precise ownership above, agree the server-binding
and distributed lease interface, then return QA-01 for fixture integration.
Do not mark this checkpoint done, use it as release evidence, or schedule QA-02's
authenticated browser pack yet. No merges, rebases, pushes, stashes, resets or
production deployments were performed.
