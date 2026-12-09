Agent identity: Codex / GPT-6
Task / role: BE-07 / Jojo — Backend
Status: blocked
Base commit / result commit / branch: dbce982; authorized merge 25138a6; implementation dcddcda (documentation commit follows); granular/jojo-backend-a8abb4

Observed problem and resulting behaviour:
The last-Owner scenario invoked an unverified linked CLI. It now has BLOCKED in its test name and throws before executing SQL. This is neither a skip nor a passing placeholder. The full database suite remains quarantined. BE-07 acceptance is incomplete.

Changed paths:
- tests/db/02-auth.test.ts: last-Owner demotion, deactivation and deletion scenario only; removed subprocess invocation and obsolete claims of safe rollback.
- docs/qa/BE-07/report.md
- docs/qa/BE-07/unit-tests.txt

Scenario inventory and isolation:
- 02 last-Owner guard: explicitly BLOCKED on shared development, as permitted by requirement 1. No SQL or Owner mutation occurs in this scenario. Other existing tests are unchanged.
- 13 expiry disabled / releases an aged unconfirmed order exactly once / leaves an aged confirmed order alone: NOT migrated. Require one verified SQL connection enclosing setup, assertions, expiry RPC and unconditional ROLLBACK. The project-wide expiry RPC also requires fixture isolation from real orders within that transaction.
- 13 settings unset / warning greater than expiry / invalid phone constraints: NOT migrated. Singleton writes must move into that same verified transaction facility; snapshot/restore is not an acceptable substitute.
- 14 settings read/role permissions; Owner homepage edit; invalid/valid E.164; external/internal CTA path; announcement toggle; cleared field null: NOT migrated. Existing singleton snapshot/restore remains unsafe and quarantined. Preserve these assertions when QA exposes rollback-only execution with transaction-local role/JWT context.
- 01 direct orders and 07/08/09/10/13 placement helpers: NOT migrated. No confirmed-creation journal API exists in the merged fixtures.ts. Marker-only edits would not satisfy receipt ownership or cleanup. Phone counting in 07 remains outstanding alongside journal plumbing.

Precisely missing QA adapters:
1. A verified, lease-bound SQL executor exposed to DB tests, supporting BEGIN/assertions/ROLLBACK on one connection, proving rollback on assertion failure, and transaction-local role/JWT context. owned-cleanup.ts accepts an executeVerifiedSql callback for cleanup but does not provide an executor or isolated scenario runner.
2. A fixture journal API in tests/db/fixtures.ts exposing the authoritative UUID run marker and registering confirmed direct-insert and RPC-created order receipts, including relational/event/ledger cleanup dependencies and ambiguous creation handling. Its current exports are legacy NAMES/ID/SKU/EMAIL and fixture/login helpers; no receipt registration API exists.
3. Verified session handoff into Vitest workers. support.ts still calls assertMutationSession(undefined); global-setup.ts explicitly refuses the missing fixture/journal adapter. scripts/lib/gate-session.mjs also refuses gate.adapter-missing.
4. An isolated Owner fixture context that can exercise a last Owner without deactivating any real Owner. The explicitly blocked option avoids inventing this adapter.

Read QA's exact requirements and run-fixtures.mjs/owned-cleanup.ts in the named MAIN checkout read-only before the merge. Re-read merged fixture/support/session sources afterward. No QA-owned file was edited and no readiness guard bypassed. Existing placement helpers also still use legacy jojo_place_order, removed by BE-02 cutover; Lead must coordinate their migration before a complete suite run.

Checks actually run and results (exact commands):
- git merge --no-edit setup/granular-workspace-2026-12-09 — successful, no conflicts; merge 25138a6.
- npm ci — passed. npm reported 16 dependency vulnerabilities; dependencies were not changed by this task.
- npm test — passed.
- npm test -- --reporter=dot — passed, 30 files / 376 tests; repeated to capture a complete readable result after terminal output truncation.
- npm run typecheck — passed.
- npm run lint — passed.
- npm run schema:check — passed, 25 migrations / 466 statements. Lead's CRLF fix arrived in the merge; the older in-memory diagnostic was not needed or run.
- git diff --check — passed.

Evidence level: source for BE-07; isolated fixture/unit checks for the offline suite. No authenticated runtime evidence.
Screenshots/traces (paths under docs/qa/BE-07/): unit-tests.txt; no browser screenshots.
Remaining limitations or missing input: requirements 2–4 remain incomplete pending the named QA adapters. Database scenarios were NOT executed. Offline green does not authorize the serialized database run. No migration applied, credentials printed, .env created, or shared data touched.
Next useful task: QA supplies verified rollback-only executor, worker session handoff and confirmed receipt journal API; Backend then ports singleton scenarios and order helpers before Lead schedules the serialized run.
