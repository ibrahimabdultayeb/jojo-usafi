# BE-10 handoff

Agent identity: Codex / GPT-6

Task / role: BE-10 / Jojo - Backend

Status: needs-review; AUTHOR ONLY.

Base / branch: 07fbee2 / granular/jojo-backend-a8abb4.
Authorized merge of setup/granular-workspace-2026-12-09 fast-forwarded from
cd57055 to 07fbee2 without conflicts. Working tree was clean before changes.

## Outcome and commits

- 0e97ba9: shared tests/db/order-placement.ts helper, offline helper tests and
  migration of 07-commerce, 08-order-lifecycle, 09-admin-operations.
- 12e1069: migration of 10-sheet-sync, 13-operations, 17-lifecycle-bypass;
  scenario 10 quarantine and authored cutover catalog verification.
- 58c8eba: offline guard for all files under tests/, scripts/ and src/.
- 38a6beb: equivalent matcher simplification in QA's existing guard so the two
  guards coexist without exempting files. Initial new-guard run detected the
  old regex text as a prohibited call-shaped sequence; final run passes.
- Final documentation commit contains this report and the deferred checklist.

All 20 executable legacy placement call sites across the six requested DB
scenario files now use placeScenarioOrder. It uses canonicalCheckoutIntent from
src/lib/commerce/attempt.ts and the existing typed placeAttemptRpc overlay,
generating a fresh randomUUID for EACH intended order, including independent
clients in stock-contention scenarios. It does not create clients, read secrets,
retry requests, replace error responses, inject run markers or change assertions.
Customer names/phones, quantities, addresses, payment choices and defaults are
preserved. Tests that intentionally replay placement already use explicit saved
keys in 18-checkout-attempts; those remain unchanged.

The helper accepts the existing scenario-shaped inputs to keep migration diffs
small, but sends only p_attempt_key and canonical p_intent to the keyed RPC.
No generated database type file was hand-edited or fetched.

## Deliberate legacy-removal scenario

Scenario 10 in tests/db/18-checkout-attempts.test.ts previously called the legacy
function to expect PGRST202. Leaving that executable name inside tests contradicts
the new caller invariant, even while skipped. The call is removed; the scenario
remains explicitly it.skip with a BLOCKED reason and a throwing body so simply
enabling it cannot manufacture a pass.

Its replacement is docs/qa/BE-10/cutover-verification.sql: authored, UNRUN,
read-only catalog assertion rejecting every public legacy placement overload and
requiring the keyed signature. It creates no order, so order-count/reservation
assertions are not carried over from the old mutation probe. Catalog absence is
not PostgREST cache freshness; Lead must verify cache refresh and keyed behavior
separately. A later reviewed catalog-verification adapter/evidence path must replace
the placeholder before counting this scenario as runtime PASS. Do not construct
the legacy name dynamically in executable callers to evade the guard.

## Guard and tests

src/lib/commerce/keyed-callers.test.ts recursively reads every file in tests/,
scripts/ and src/, with no per-file exclusions. It rejects direct function-call
text and complete quoted legacy RPC names, including comments and SQL files.
Migrations, deferred SQL and docs are outside those three roots by design.
A symlink within the guarded roots fails rather than silently escaping coverage.
The generated unquoted schema declaration is not a caller and does not match
the requested prohibited forms.

QA's regex changed from a redundant negative-lookahead plus word boundary to the
same word boundary alone. An underscore is a word character, so the keyed suffix
already fails that boundary; this retains the original scripts guard behavior.
No QA runtime adapter or script changed.

Offline helper tests verify canonical mapping of all input fields, defaults,
distinct UUIDs for concurrent intended orders, raw permission-error propagation
and no automatic retry after a transport rejection.

## Verification actually run

| Command | Result |
| --- | --- |
| npm run typecheck | PASS, including DB scenario sources |
| npm run lint | PASS, no errors or warnings |
| npm test | PASS: 569 tests in 45 files |
| npm run schema:check | PASS: 24 migrations / 462 statements, static only |
| node --test tests/qa/keyed-contract.test.mjs | PASS: 3 offline tests |
| git diff --check / git diff --cached --check | PASS |

Focused helper and guard tests also passed before the final full suite.
The full unit suite includes the guard; it does not import/run the DB scenarios.
No SQL, DB scenario, service-key access, environment-file change, deployment or
push occurred. No build/browser/authenticated runtime evidence is claimed.

## Cutover status and next useful action

supabase/deferred/README.md marks every former caller with its migration commit,
including QA-01d's script changes (46d25e4, 26ff998, 403ec58).
No executable legacy caller remains in the guarded trees.

The remaining promotion blockers are deployment/drain and Lead runtime verification.
The latter still requires the established QA target/lease/fixture safety gates,
expansion verification and authorized type regeneration. Source migration does
not clear BE-07/BE-09 runtime blockers. Seed/verification adapters remain refused
where QA left them refused; a keyed-only contract is not a live gate pass.

Lead reviews/integrates the branch, coordinates the keyed deployment and drain,
and performs authorized runtime verification before promoting the deferred SQL
with a NEW timestamp later than all applied/queued migrations. Nothing in this
task applies or promotes the cutover.
