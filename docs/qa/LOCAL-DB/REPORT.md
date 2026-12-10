# QA-03a — private local database
Date: 10 December 2026. Integrated base: 5e7259a; tested runner: 74c9255.
Docker 29.10.1; Supabase CLI 2.117.0; PostgreSQL 17. All 25 migrations applied.
Default seed has no business data; dev-only 00–04 were unnecessary and not installed.
Safety: Vault credentials/token are discarded; status supplies local keys; HTTP/SQL hosts must be loopback.
Requests cannot redirect or leave the local API origin; Docker uses its local named pipe.
Shared-dev gate is unchanged. Explicit-grant baseline: api.auto_expose_new_tables=false.
Private ports: 127.0.0.1 API 54321, PostgreSQL 54322, Studio 54323, mail 54324, analytics 54327.
Windows Docker ignored network default binding; wrapper explicitly recreates owned containers, preserving volumes/gateway files.
Local-only fixtures: synthetic Owner/staff/customers/orders and a copy of 201 committed catalogue rows plus 95 approved images.
Final fresh reset + run (74c9255): 18 suites PASS, 0 FAIL, 2 SKIP; 325 tests PASS, 4 SKIP.

| Suite | Pass | Fail | Skip |
| --- | ---: | ---: | ---: |
| 01 schema | 43 | 0 | 0 |
| 02 auth | 17 | 0 | 0 |
| 03 RLS | 39 | 0 | 0 |
| 04 storage | 10 | 0 | 0 |
| 05 baseline untouched | 6 | 0 | 0 |
| 06 catalogue | 14 | 0 | 0 |
| 07 commerce | 25 | 0 | 0 |
| 08 order lifecycle | 15 | 0 | 0 |
| 09 admin operations | 24 | 0 | 0 |
| 10 Sheet sync (memory gateway) | 22 | 0 | 0 |
| 11 external Sheet inspection | 0 | 0 | 2 |
| 12 external Sheet detail | 0 | 0 | 1 |
| 13 operations | 25 | 0 | 0 |
| 14 website/safety | 15 | 0 | 0 |
| 15 password links | 5 | 0 | 0 |
| 16 media | 11 | 0 | 0 |
| 17 lifecycle bypass | 24 | 0 | 0 |
| 18 checkout attempts | 9 | 0 | 1 |
| 19 price parity | 5 | 0 | 0 |
| 20 atomic Sheet conflict | 16 | 0 | 0 |

The merge added suite 20. External Sheet access stays off; deferred legacy checkout cutover is not promoted.
Real app/DB bugs reproduced after setup/test fixes: **none**; app source and migrations unchanged.
Initial 32 failures: test bugs in 02/14/17/18; local-environment differences in 03/06/09/14/16/17.
Test fixes: isolated last-Owner rollback probe; restricted lifecycle UPDATE expectation; two checkout events; separate loss/release ledger rows.
Validation: node --check, focused npx eslint, tsc, git diff --check PASS; offline QA tests 106/106 PASS.
From this copy, prefix PowerShell commands with: `$env:Path = 'C:\Program Files\Docker\Docker\resources\bin;' + $env:Path;`
Start: `node scripts/lib/local-db-stack.mjs start` (creates private network; runs npx supabase start and verifies bindings).
Reset: `node scripts/lib/local-db-stack.mjs reset` (npx supabase db reset --local --yes; then rebinds/checks health).
Stop: `node scripts/lib/local-db-stack.mjs stop` (npx supabase stop, preserving local volumes).
Test: `npm run test:db:local`; requires a fresh reset; retains disposable fixtures for inspection.
Status: `node scripts/lib/local-db-stack.mjs status`. Stack left RUNNING, core health/bindings verified; ready for admin browser E2E.
Evidence: [results](results.json), [all 32 initial failure classifications](initial-failures.json), [gates](gates.json); raw logs: tmp/qa03a/.
Limitations: this is API/DB evidence, not browser E2E; Vector log collector restarts on Windows (core services healthy).
