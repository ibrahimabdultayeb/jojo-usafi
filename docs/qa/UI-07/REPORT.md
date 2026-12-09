# UI-07: Keyed checkout client

## Outcome and stages
Main setup/granular-workspace-2026-12-09 merged by fast-forward to f1ee53d; working tree clean before and after merge. Read BE-02/client-contract.md in full and used state.ts response types. No server action, migrations, state.ts or cart hook changed.

1. **3ab6a6c — persistence and keyed submission:** src/lib/commerce/attempt-client.ts and CheckoutView.tsx. Mint crypto.randomUUID only in the submit path for a new attempt; persist and read back versioned JSON before dispatch. Include hidden attemptKey and explicitly construct the outgoing FormData from the persisted snapshot. A synchronous ref blocks double-click dispatches.
2. **7a378f2 — outcomes and localisation:** pure outcome/payload selection, finite 20-second uncertainty deadline, thrown/malformed-response handling, and 15 checkout.attempt keys in each dictionary. No client fingerprint or price identity.
3. **55a2f36 — recovery and explicit conflict choice:** separate recovery panel bypasses new-order quote/cart gates. Original locale is retained. Conflict offers recovery or an intentional separate order; choosing new ends the active attempt, and the subsequent normal submit mints/persists the new key.
4. **This report's commit — tests and hardening:** 32 unit tests, mocked browser harness, six JPGs and final safeguards. Missing/corrupt records block automatic key replacement. Late responses cannot overwrite a separately chosen new key. Known success still renders if storage becomes unavailable after the response. Refresh focuses recovery; returned confirmation is focused/rendered before active-attempt/cart cleanup.

## Changed paths and behavior
- src/views/CheckoutView.tsx:84 — guarded submission, persist-before-dispatch and response handling.
- src/views/CheckoutView.tsx:110 — explicit new-order choice, no automatic dispatch/key rotation.
- src/views/CheckoutView.tsx:172 — returned confirmation rendering/focus before cleanup.
- src/views/CheckoutView.tsx:197 — quote gating retained for new orders and corrected drafts.
- src/views/CheckoutView.tsx:226 — recovery panel independent of current quote, stock and cart count.
- src/views/CheckoutView.tsx:258 — hidden attempt key; optional landmark/note preserved.
- src/lib/commerce/attempt-client.ts:21 — intent capture; :28 storage validation; :48 payload/key selection; :78 transport deadline; :98 outcomes; :112 response validation.
- src/lib/commerce/attempt-client.test.ts — pure persistence, identity, outcome and transport regression tests.
- src/lib/i18n/dictionaries/en.ts:227 and sw.ts:238 — checkout.attempt messages.
- docs/qa/UI-07/ — isolated harness, evidence and report only; render/ is ignored.

Stored record: version, UUID key, last submitted intent, original recovery intent and outcome status. Intent includes SKU/quantity lines, fullName, phone, email, zoneSlug, address, landmark, instructions, note, paymentPreference and original locale. No prices, totals, client fingerprints, age expiry or silent key rotation.

Pending, timeout, rejection of the fetch and uncertain results keep the last submitted payload. Validation/rejection allows corrected data with the same key; a correction preserves the previous snapshot for conflict recovery. A conflict restores that original snapshot only through the recovery action. ATTEMPT_KEY_INVALID never replaces the stored key with the response's missing key. Storage probe/read/write/corruption failures disable dispatch.

Success uses the returned PlacedOrderSummary directly through the existing OrderReceived component, including replayed success. It is not reconstructed from today's quote. Cleanup runs after this confirmation renders; a failed storage cleanup leaves the old recovery record rather than risking a new identity.

## Fresh verification
9 December 2026, against the staged final source and harness:
- npm run lint — PASS.
- npx tsc --noEmit -p . — PASS.
- npx vitest run — PASS: 520 tests, 38 files; 32 new client-attempt tests.
- npm run i18n:check — PASS: 358 keys.
- git diff --check and staged diff check — PASS.
- node docs/qa/UI-07/build-fixture.mjs — PASS.
- node docs/qa/UI-07/check.mjs — PASS: 20 scenarios (10 in each language).

Unit coverage: mint-once/read-back persistence; complete request round-trip; no fingerprint/price fields; immutable saved snapshot despite changed draft; same-key validation/rejection corrections; original-locale preservation; conflict recovery; uncertainty after a correction; invalid-key restoration; explicit clearing/new key; corrupt JSON/version/key; quota and dropped writes; denied reads; storage probe; replay confirmation; thrown transport; timeout/late response; malformed/mismatched response; stable response codes; recovery without a saved record refuses minting.

Browser scenarios, each EN and SW:
1. Double-click plus rapid repeated submit events dispatch once; refresh after mock commit resends identical key and every field even with an empty cart.
2. Lost response after mock commit, changed draft and switched locale; zero-stock replay returns the saved confirmation.
3. Validation allows edited data with the same key; conflict does not auto-dispatch or mint; original recovery sends the first payload.
4. Explicit new-order choice clears the old attempt; no UUID until the next submit, which uses a different key.
5. Denied sessionStorage disables submit without dispatch or UUID mint.
6. Failed fresh quote with a populated cart still allows keyboard recovery (Enter).
7. Storage write failure after a successful startup probe blocks dispatch.
8. 20-second timeout after mock commit preserves the key and replays successfully.
9. Invalid-key response preserves/reuses the saved identity.
10. Recovery/conflict choices fit 390, 430, 768, 1024, 1440, 1920 and 3440 px and accept keyboard focus.

The mock journals requests and order snapshots in isolated browser storage. It asserts persistence before dispatch, one key/order for retry scenarios, replayed=true, identical request payloads and cleanup after confirmation. Confirmation asserts saved TSh 12,345, not the current quote's TSh 99,999. No browser page errors or document horizontal overflow observed. Reduced motion enabled.

Initial harness issues (missing environment shim and fixture-only TypeScript declarations) were corrected; the final commands above are fresh passes.

## Images
Six 390 × 900 JPGs, quality 70, all below 150 KB, visually inspected. The longer SW panel copy wraps without clipping. The focus ring on the recovery heading is intentional.

| State | English | Kiswahili |
| --- | --- | --- |
| Refresh recovery | [JPG](recovery-en.jpg) — 38,739 B | [JPG](recovery-sw.jpg) — 40,017 B |
| Conflict choices | [JPG](conflict-en.jpg) — 45,657 B | [JPG](conflict-sw.jpg) — 48,046 B |
| Returned confirmation | [JPG](confirmation-en.jpg) — 29,512 B | [JPG](confirmation-sw.jpg) — 31,373 B |

Preview rejected the Windows image path. Images were inspected directly and are linked here. No logs or build output committed.

## Evidence level and limitations
Offline unit/static checks plus the real CheckoutView, attempt module, dictionaries and OrderReceived rendered in an isolated browser. Server actions, cart provider, contact link, motion preference, Next navigation and the delivery selector are mocked. This proves client recovery behavior, not live database idempotency, authenticated end-to-end checkout, production availability or payment behavior.

No real orders, database reads/writes, migration application, production deployment or production build. Chromium closes in finally and no server/background process remains. Session storage is deliberately per-tab and survives refresh, not closing the tab or deleting browser storage. Corrupt/unavailable storage fails closed and is never silently erased.

All new Kiswahili copy needs native-speaker review before release. No screen-reader audit or normal-motion animation check is claimed.

Contract caveat: the contract header still says migrations unapplied and authenticated verification pending. Client success here does not establish the backend's deployment readiness. No contract change was required.

Next useful task: Lead reviews/integrates the four staged commits and validates the keyed client/server together through the authorised development migration and QA-01 lease workflow. Follow BE-02's expansion, caller migration and deferred cutover order; do not deploy the server alone or treat these mocks as a database gate.
