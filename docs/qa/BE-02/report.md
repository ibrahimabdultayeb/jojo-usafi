Agent identity: Codex / GPT-6

Task / role: BE-02 — checkout attempt idempotency and ambiguous-response recovery / Jojo — Backend

Status: needs-review

Base commit / result commit / branch: `9d02de3` / implementation `d3b1e97` (report-only handoff commit follows) / `granular/jojo-backend-a8abb4`. Continued the same copy and branch without merge, rebase, push or reset. Initial HEAD, clean status and origin verified.

Observed problem and resulting behaviour: Every keyless placement previously created another order/reservation. The server action also pre-quoted current stock and built confirmation from a new quote, preventing safe recovery after stock/price changes. The new service-only keyed RPC serializes a UUID attempt, compares a database-computed intent fingerprint and returns its saved confirmation without placing again. Different validated details under the same committed key produce distinct SQLSTATE JC001 / ATTEMPT_CONFLICT. The server never mints a fallback key or calls keyless placement.

Changed paths:

- `supabase/migrations/20261209121000_checkout_attempts.sql`
- `supabase/deferred/checkout_attempt_cutover.sql`
- `src/lib/commerce/attempt.ts`, `attempt-rpc.ts`, `attempt.test.ts`
- `src/lib/commerce/checkout.ts`, `checkout.test.ts`
- `src/lib/commerce/actions.ts`, `actions.test.ts`, `state.ts`
- `tests/db/18-checkout-attempts.test.ts`
- `docs/qa/BE-02/client-contract.md`, `report.md`

Checks actually run and results (exact commands):

| Command | Result |
| --- | --- |
| `git log --oneline -1`, `git status --short --branch`, `git remote -v` | Expected task base, clean branch and existing origin |
| `npm run typecheck` | Final PASS, including authored DB tests |
| `npm run lint` | Final PASS, zero warnings |
| `npm test -- src/lib/commerce` | PASS: 3 files, 46 tests |
| `npm test` | PASS: 24 files, 300 tests |
| `node docs/qa/BE-01/schema-lf-diagnostic.mjs` | PASS: 25 migrations, 466 statements, 31 public tables, 2 views, 16 enums, 39 detected public function definitions |
| `git diff --check`, `git diff --cached --check` | PASS |

One intermediate typecheck caught a test-only excess-property cast, fixed before final checks. An intermediate lint warning in the DB test snapshot helper was removed. The normal schema:check command was **not rerun in this task**: Lead is fixing its known CRLF parser defect; the authorized in-memory diagnostic was used instead. The checker enumerates public objects, not the new private table, so its output is not evidence that the private table/RPC has executed successfully. No dependency changes or fresh install were needed; this copy retained the BE-01 npm ci installation.

Evidence level: **source and isolated mocked unit tests**, not authenticated runtime.

Screenshots/traces (paths under docs/qa/BE-02/): None. There was no browser/server session or authenticated trace. Human-readable evidence and interface details are this report and `client-contract.md`.

Remaining limitations or missing input:

- Expansion and deferred cutover remain unapplied. Cutover is outside automatic migration discovery; see supabase/deferred/README.md. The 10 new database scenarios are authored/typechecked, not executed; live verification PENDING QA-01, credentials, verified target and the project-wide lease.
- Frontend must implement persisted key/payload and recovery UI. Current `src/views/CheckoutView.tsx` still omits attemptKey and requires a successful quote to submit; deploying this server change alone would refuse that old form. Do not deploy until Frontend is coordinated.
- Cutover must wait for every active legacy caller, including old deployments, DB suites and operational scripts, to migrate. Exact call sites are listed below and in the client contract.
- Generated database types were not edited or fetched. `attempt-rpc.ts` provides a narrow local forward-migration type overlay until the authorized types regeneration.
- No build, SQL execution, database advisor query, QA account change, Sheet operation, .env creation, secret access, production deploy or new spending occurred.
- BE-06 ledger/history direct-insert concerns were not folded into this task. BE-03 expiry remains untouched.

Next useful task: Lead reviews this source; Frontend implements the exact client contract; QA migrates legacy test/operational callers and performs the serialized authenticated suite after QA-01 and staged migration application.

## Transaction and permission design

The expansion migration moves the existing `jojo_place_order` function object into `jojo_private`, preserving its transactional implementation rather than copying 190 lines into a second engine. A small compatibility wrapper temporarily keeps the original public signature. The new `jojo_place_order_attempt(uuid,jsonb)` has one distinct signature, no defaults and no overloaded keyless alternative.

The private attempt table contains UUID primary key, 32-byte SHA-256 fingerprint, unique non-null order binding, saved response JSONB and creation time. It has RLS enabled, no browser policies and no PUBLIC/anon/authenticated/service_role direct grants. The schema and private function also revoke those direct grants. Only the definer owner can reach the private placement/store; the two public wrappers explicitly grant EXECUTE to service_role only. The cutover migration drops the transitional public keyless wrapper without CASCADE.

The keyed function validates/canonicalizes customer intent before hashing JSONB in PostgreSQL. It takes a transaction-scoped advisory lock derived from the UUID before examining the saved attempt or acquiring stock locks. A hash collision merely serializes two unrelated UUIDs; the full UUID primary key is the authoritative uniqueness check. Existing intent mismatch raises JC001 without returning the saved order. Matching intent returns the saved response plus replayed=true.

A new attempt calls the same underlying placement body. Customer/order/items, inventory reservation, ledger movement, creation event and attempt binding/snapshot are committed together. The attempt row is inserted only after the placement body succeeds and has no nullable pending/completed state. Any exception aborts the whole RPC transaction. The order FK cascades attempt removal when QA removes its own order, so no independent key-prefix sweep or snapshot restoration is needed.

Read visibility uses the existing PostgREST READ COMMITTED transaction model and a VOLATILE PL/pgSQL function; waiting contenders read again after the lock. Stronger isolation can reject a contender, which the server treats as uncertain and retries under the same key; it does not create an alternate order.

The implementation follows PostgreSQL's [transaction advisory locks](https://www.postgresql.org/docs/15/functions-admin.html#FUNCTIONS-ADVISORY-LOCKS), [VOLATILE snapshot behaviour](https://www.postgresql.org/docs/15/xfunc-volatility.html) and [built-in SHA-256](https://www.postgresql.org/docs/15/functions-binarystring.html), with explicit function grants as described in [Supabase database functions](https://supabase.com/docs/guides/database/functions). Public documentation only was consulted; no project connection was used.

## Canonical intent and immutable confirmation

Fingerprint inputs: canonical SKU/combined quantity, trimmed customer name, normalized Tanzanian E.164 phone, email, delivery zone/address/landmark/instructions, customer note, payment preference and locale. Optional text becomes empty; SKU duplicates combine and sort deterministically; combined quantity remains limited to 999. Intent version is fixed internally to 1 and channel to storefront. Prices, stock, display names, delivery fees and client-supplied fingerprint are excluded.

The server validates UUID and checkout input even when placeOrder is invoked without its action. The RPC computes its own hash of actual canonical input; no supplied digest can hide a changed address/cart. Browser/runtime pricing remains authoritative in the original transactional placement for new attempts.

Saved confirmation contains the original order totals, zone name, address, payment preference and item names/pack sizes/quantities/line totals. Replay reads this JSONB without querying current catalogue/availability. It also remains the original placement confirmation if staff later amend/cancel the order; tracking is the separate live-status interface. The Next action now uses this snapshot directly and no longer pre-quotes placement. quoteAction remains available for the initial basket preview.

Known business validation failures return CHECKOUT_REJECTED. Transport failures, unknown/gateway/database errors and incomplete success responses return CHECKOUT_UNCERTAIN; neither code path mints another key or exposes raw database details. ATTEMPT_CONFLICT is distinct. For new rejections the action returns a generic safe message, rather than the previous quote-derived list; initial quote diagnostics remain available separately.

## Authored runtime scenarios

`tests/db/18-checkout-attempts.test.ts` contains 10 scenarios:

1. Six concurrently dispatched service clients using the same key; one new result and five identical replays with stock sufficient for only one order.
2. Sequential retry with canonically equivalent split/case/whitespace basket.
3. Committed response deliberately discarded, then recovered with the same key.
4. Changed validated details conflict, return no saved order and do not mutate it.
5. Concurrent differing payloads under one key: one success and one JC001.
6. Rejected stock placement leaves no order/reservation/completed attempt; same key succeeds after fixture-only receipt.
7. Different key intentionally creates another order; each has one creation event and reservation.
8. Price/name/count changes on the scenario-owned SKU do not change replay; a fresh key still fails against unavailable stock.
9. Anonymous and all authenticated roles cannot call the keyed RPC, even with the key and full intent.
10. BLOCKED / explicitly skipped with reason until deferred cutover promotion and application: legacy public function is absent. Enable the preserved assertions in the promotion change; a skip is not a pass.

Each scenario creates a new run-token SKU, links run-owned catalogue/media and receives opening stock via the stock RPC. It asserts order count, reservation/event count and summed ledger deltas against current on_hand/reserved. The dedicated delivery zone is also run-owned. All requested changes stay on fixture rows and cleanup follows the existing run's identifiers; no global support/setup files changed.

The lost-response scenario discards a completed response; it is not real packet loss. Concurrent requests are dispatched together through separate clients; actual PostgreSQL contention has not yet been observed. The rollback test uses a business rejection before successful placement; no artificial post-write database fault was injected. These are limitations of authored evidence, not runtime passes.

## Migration sequence and integration preconditions

BE-08 supersedes the original two-pending-migration plan; the cutover timestamp is retired:

1. BE-01 `20261209120000_lifecycle_write_boundary.sql` already integrated by Lead at source level.
2. BE-02 expansion `20261209121000_checkout_attempts.sql`.
3. Coordinated keyed Frontend/server deployment and migration of remaining service callers.
4. Promote `supabase/deferred/checkout_attempt_cutover.sql` with a NEW timestamp later than every applied migration and every currently queued migration, only after client-contract steps 2-3. No tool applies it while deferred.
5. BE-03 reserved `20261209123000_expiry_lock_recheck.sql`, not authored here.

The cutover is deliberately absent from supabase/migrations so an ordinary batch push cannot apply it early. Before cutover, migrate `tests/db/07-commerce.test.ts`, `08-order-lifecycle.test.ts`, `09-admin-operations.test.ts`, `10-sheet-sync.test.ts`, `13-operations.test.ts`, `17-lifecycle-bypass.test.ts`, `scripts/seed-dev-orders.mjs` and `scripts/verify-deployed-commerce.mjs`. These are outside this task's scope. Otherwise the old whole DB suite and seed/verification scripts will fail after cutover. A full production rehearsal using its current SQL-source parser also needs the owning agent's review of private-schema/function-move support before running.

No attempt-expiry/retention duration is invented. A later retention decision must not silently reopen duplicate placement. Do not roll back by returning the new caller to keyless placement: retain committed attempt bindings and use a reviewed forward fix.
