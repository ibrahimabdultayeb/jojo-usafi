# BE-13 — hosted-compatible QA development marker
Status: authored, committed, offline verified; SQL UNAPPLIED (10 December 2026).
Base: clean branch fast-forwarded from 82ac221 to setup branch 687dd8c.
Implementation: 16be9c7 (SQL checkpoint), cd047a2 (instructions and regression checks).

Design: move existing jojo_qa.installation creation to owner-run 00; no new schema
or second marker is needed. Boolean primary key constrained true enforces one row;
NOT NULL/CHECK constraints fix development and dyjhacbbedytcstxxjzl.
Plain CREATE/INSERT in a transaction refuses duplicate installs. RLS is enabled;
PUBLIC/anon/authenticated/service_role have no schema/table access, policies or
marker RPC. Both 01's owner-only install check and private SECURITY DEFINER
runtime check require exactly one matching row. Missing relation errors or
missing/wrong/extra rows fail closed. Existing lease/receipt/cleanup ACLs remain.
Markers do not prove project identity. Independent Dashboard verification,
dev-only placement outside migrations and production/restore exclusion remain.

Exact changed files:
- supabase/dev-only/00_qa_dev_marker.sql
- supabase/dev-only/01_qa_owned_cleanup.sql
- docs/qa/BE-09/design.md
- docs/qa/BE-09/qa-integration.md
- docs/qa/BE-09/report.md
- docs/qa/BE-09/sql-check.test.mjs
- docs/qa/BE-09/verify-installation.sql
- docs/qa/QA-01/first-run-checklist.md
- tests/qa/dev-marker.test.mjs
- docs/qa/BE-13/REPORT.md

Step 3: owner runs supabase/dev-only/00_qa_dev_marker.sql in verified dev SQL Editor.
Expect one exact marker row; duplicate install is STOP. No ALTER DATABASE/reconnect.
Fresh gates on cd047a2: npm run lint; npx tsc --noEmit -p .; npm test;
npm run schema:check; node --test tests/qa/*.test.mjs; git diff --check — all PASS.
Additional node --test docs/qa/BE-09/*.test.mjs PASS, including both static checker
modes (4 dev-only files; 28 virtual migrations / 506 statements). Vite config warning.
Static tests are not SQL compilation or live RLS/trigger evidence. No database/API,
SQL execution, Vault access, deployment or persistent server; no gates unblocked.
Next: Lead reviews diff, applies 00 then prerequisites/01–03 per checklist and
runs read-only verification. No new business decision; live validation remains.
