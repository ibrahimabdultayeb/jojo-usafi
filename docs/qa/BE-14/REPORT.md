# BE-14 - bucket-scoped policy proof
Status: authored/offline verified, SQL UNAPPLIED; 10 December 2026.
Base: clean fast-forward c8c5376 to 0c3ff9b. Checkpoints: 7e4b808, 893eb2a.

04 replaces only the existing owner's zero-argument inspector; 02 stays unchanged.
STABLE SECURITY DEFINER, empty search_path, grants/revokes and all prior
RLS/role/ownership/project checks remain. No storage policy is changed.
Anchored pg_get_expr grammar accepts leading literal bucket equality/ANY guards,
alone or AND the two supplied permission SELECT tails (optional public prefix).
Only plain [A-Za-z0-9_-]+ text literals are parsed. Any lease literal, unknown
tail/cast/subquery, OR, null/wrong clause shape, ALL or RESTRICTIVE stays unprovable.
Every present clause must exclude the lease bucket. Evidence names each candidate,
its expressions, exclusion result and reason; candidate totals remain 1/3.
Numeric zero/status proven requires every candidate excluded and prior checks passed.

Changed: supabase/dev-only/04_qa_inspector_bucket_scoping.sql;
tests/qa/inspector-bucket-scoping.test.mjs; docs/qa/BE-09/policy-design.md;
docs/qa/BE-09/sql-check.test.mjs; docs/qa/BE-09/verify-installation.sql;
docs/qa/QA-01/first-run-checklist.md; docs/qa/BE-14/REPORT.md.

Fresh gates on 893eb2a: lint, npx tsc --noEmit -p ., npm test (646),
schema:check, node --test tests/qa/*.test.mjs (103), git diff --check: PASS.
BE-09 offline tests: 18 PASS; static modes include 5 dev files/513 statements.
Initial quoting failure fixed before gates; final CRLF test portability edit:
focused 6 tests + lint PASS. Grammar/model tests are not PostgreSQL execution.
No database/API/SQL execution, Vault, deployment, or persistent server.
Lead: review full diff, apply ONLY 04 as existing owner, rerun read-only verification.
Expect proven numeric zeros and four excluded evidence entries; otherwise STOP.
