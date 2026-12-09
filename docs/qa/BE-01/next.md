# BE-02 and BE-03 — proposed next steps

Plan only. No implementation, migration execution or business-policy change is included.

## BE-02: persisted checkout attempts

Coordinate ownership with Frontend for the checkout form/cart. Persist a random attempt UUID before the first submission (survive refresh and an ambiguous network result). Retrying the same attempt and payload must reuse the key. Preserve it until a definitive outcome; a new intentional order gets a new key. Never blindly clear it on timeout or mint a new one during each server action invocation.

Pass the key from the frontend through the validated server action into `src/lib/commerce/checkout.ts:137` and the placement RPC. Keep placement service-only. Persist the key and a canonical payload fingerprint in the database, binding it to the order in the same transaction as reservation and events. Use a unique constraint plus transaction serialization for concurrent identical keys. A rolled-back transaction must leave no completed attempt; a lost response after commit must return the original order.

Fingerprint the validated customer intent (SKU/quantity canonicalization, delivery choice/address, payment preference, language and relevant notes). Do not fingerprint mutable current catalogue prices: replay should return the committed order even if prices/stock changed since that attempt. A different validated payload with the same key is rejected, rather than silently returning an unrelated order. Return only through the same validated server checkout channel; the attempt key is not a new public order lookup token.

Prefer a new service-only versioned placement function or an explicit signature replacement with old execute grants revoked in the final cutover migration. PostgreSQL overloads/default arguments must not leave an ambiguous PostgREST call or an accessible keyless service path after rollout. Avoid copying the large function twice without a private implementation boundary. Do not reopen authenticated EXECUTE.

Acceptance tests: same-key concurrency, same-key sequential retry, lost committed response, payload conflict, rollback/retry, different-key intentional new order, refresh preservation and replay after catalogue changes. Assert exactly one order, reservation and creation event and matching ledger balances. Frontend/browser tests and authenticated DB tests are separate evidence.

## BE-03: expiry locking and recheck

Replace `jojo_expire_reservations` in a forward migration. Select eligible rows in deterministic placed_at/id order using `FOR UPDATE OF o SKIP LOCKED`, bounded by the requested limit; while holding the lock, recheck state, reservation release marker and configured cutoff before invoking ordinary cancellation. Review PostgreSQL READ COMMITTED re-evaluation semantics explicitly so a stale candidate can never cancel an order confirmed while waiting.

Keep generic cancellation's approved confirmed/preparing states: changing its global rule would break legitimate staff cancellation. Expiry alone must insist on new/awaiting_confirmation. Preserve null expiry as disabled and the existing strict older-than cutoff; do not introduce a default duration. Review reservation_expires_at versus current-setting cutoff semantics without silently changing the policy.

Test both lock orderings for confirm versus expiry using a deterministic transaction barrier, two expiry workers, already-released reservations, null configuration, exact cutoff boundary and failure rollback. Assert at most one cancellation/release event and matching ledger balances. An isolated PostgreSQL fixture or QA-approved dedicated development fixtures must supply concurrency control; sleeping and hoping for a race is not sufficient evidence. Inspect scheduler configuration separately before enabling anything.

## Proposed forward migration sequence

1. `20261209120000_lifecycle_write_boundary.sql` — BE-01, authored in this branch; integrate after review.
2. Reserve `20261209121000_checkout_attempts.sql` — BE-02 attempt storage, unique key/fingerprint, private transactional placement boundary and explicit permissions. Confirm unused timestamp with Lead.
3. Reserve `20261209122000_checkout_attempt_cutover.sql` — deploy coordinated frontend/server attempt-key contract, then revoke/remove the legacy keyless entry point. Verify the rollout plan has no active caller depending on the old signature before cutover.
4. Reserve `20261209123000_expiry_lock_recheck.sql` — BE-03 replace expiry function, retain service-only grants. This task may be implemented independently but migration timestamps stay coordinated.

Generate types only in the later authorized development workflow if BE-02 changes schema/RPC signatures. Run offline gates, then QA-01-approved serialized integration and concurrency checks before any release claim. Lead owns integration; no production deployment or new spending is implied.
