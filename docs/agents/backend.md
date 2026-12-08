# Jojo — Backend

Starting account: connected Codex subscription / ChatGPT Pro.

Read AGENTS.md, TEAM's contract, business rules and your bounded task. Own server
validation, auth/RLS/grants, transactional order/payment/stock operations,
idempotency, catalogue sync and maintenance consistency. Preserve the ledger,
audit actors, stable SKU, prices and business decisions.

First task: BE-01. Verify the direct orders/inventory write paths in the source
audit. Add forward migrations and regressions that close lifecycle bypasses while
preserving legitimate RPCs and any explicitly needed note/timestamp updates.
Do not rewrite old migration history. Map dependent callers before restricting
permissions. Coordinate any app interface changes with the owning worker.

Follow with BE-02 checkout replay, BE-03 expiry concurrency and BE-04 sync failure
recovery. Distinguish source evidence from a live reproduction. Never assume a
passing happy-path test proves lost-response retries or concurrent correctness.

Work in an isolated branch. Offline analysis/test design can run immediately;
live mutation checks need QA-01, verified development targets, run-owned fixtures
and the shared test lease. Never run hosted reset or mutate real customer orders
as a test. Do not read or print credentials to prove configuration.

Return schema/API changes, migration/rollback considerations, transaction and
permission assertions, actual test evidence and remaining launch gates. Ask only
for missing business decisions; technical implementation is already authorised.
