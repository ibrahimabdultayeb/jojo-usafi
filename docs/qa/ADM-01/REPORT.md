# ADM-01 — offline admin workflow audit
Date: 10 December 2026. Code candidate: `0c40a34`; setup baseline: `b7d66eb`.
Scope: [135 workflow rows and full evidence](WORKFLOWS.md), checked against Lead's saved schema; no database/API/Vault access, deployments or servers.
Counts (final code): **OK 40 / BROKEN 2 / RISK 15 / NEEDS-LIVE-TEST 78**. OK means static/local wiring, not authenticated acceptance.
All supplied RPC names/argument keys and checked columns exist. No admin session writes bypass the new orders/inventory lifecycle boundary.
Snapshot lacks RLS predicates, service table grants, trigger bodies, RPC defaults and Auth configuration; SQL-source inference is labelled separately.

## Remaining BROKEN — static proof
- **Use Sheet value / Keep shop value (2 rows, F7):** [actions.ts](../../../src/lib/sheets/actions.ts) updates the product (line 98), closes the conflict (110), then saves its base (141).
- [run.ts](../../../src/lib/sheets/run.ts) writes the base event (908) and sync state (930) separately. A later failure leaves a closed conflict without a durable agreement; a competing loser can already have changed the product.
- Errors now report the partial outcome, but atomicity is not fixed. QA acceptance of these two actions remains blocked pending Lead's migration decision.

## Fixes and checkpoints
- `b653823`: product/zone zero-row refusals, honest audit failure, order/stock/product cache refresh.
- `ae4a416`, `0b7bc2d`, `6841aee`: unavailable reports, sync, settings, profile and customer history reach recovery; sync role checked before reads.
- `35a3634`: failed Auth creation cannot insert an unlinked staff profile; internal homepage links validated.
- `0e62836`: failed media replacement preserves old primary link; media read/audit failures surfaced.
- `0ad3c19`: sync errors no longer claim rollback; decision/base/history/job errors checked.
- `1a95d2c`: logout errors stop false redirects; password transport failures recover.
- `68cb602`, `cca7381`: invalid reservation drafts preserved; synchronous duplicate-submit guards.
- `0c40a34`: sales use Tanzania collection day, separately from order placement day.
Changed files: admin actions/readers/forms, sheets actions/run/status, auth/sync routes, regression tests; exact list is `git diff --name-only b7d66eb..0c40a34`.
Matrix checkpoint `6153218` precedes fixes. Every fix was committed; no new/modified task file exceeds 300 KB.

## Proposed DB work / remaining risks
- Propose one atomic conflict-resolution RPC: session identity, active Owner/Manager check, locked conflict/product, whitelisted field, expected-value check, base/state/decision/audit in one transaction; revoke PUBLIC/anon EXECUTE. **No SQL or migration file created.**
- Consider transaction-owned product/media audit writes; Storage/Auth still need compensating recovery. Do not restore direct lifecycle grants.
- R1–R6 in the matrix cover row-cap truncation, cross-account invitation sessions, partial Auth/media/Sheets writes, concurrent editors and permission/rendering limits.
- Staff-note editing has no control/action despite its allowed column; no standalone payment editor, logo upload, customer editor or physical media purge exists.
- Admin is English-first; customer-facing website fields remain EN/SW pairs. Some product/sync descriptive copy is stale.

## Verification
PASS: `npm run lint`; `npx tsc --noEmit -p .`; `npx vitest run` (**694 tests / 60 files**); `npm run i18n:check`; `npm run schema:check`; `git diff --check`.
npx used `--no-install` to guarantee local tooling. [Gate commands/results](gates.json); [runner](gates.mjs); six adjacent gate logs.
Initial full test run caught an unused legacy RPC literal in the new audit test; removed, rerun passed. Lint is clean; Vitest has its existing config-loader advisory.
Not run: build (may fetch Supabase), browser/screenshots, authenticated tests, shared-data QA, SQL or deployment. React checklist reviewed in source; no visual pass claimed.

## NEEDS-LIVE-TEST — run in this order
The [full 24-step role-specific QA script](WORKFLOWS.md#needs-live-test--ordered-qa-handoff) gives exact inputs, failures and read-backs; only use the gated, leased development harness and owned fixtures.
1. Signed-out/disabled/nonstaff route denial; each role's sign-in, logout and outage recovery.
2. Owner invite → fresh and already-signed-in acceptance → set password; password-reset PKCE/hash/expired/transport cases.
3. Existing-owner setup rejection; successful bootstrap only on a separately approved disposable unowned target.
4. All-role dashboard/order filters; Order staff full cash lifecycle, digital/reference, double-submit and RPC failures.
5. Order staff amend quantities/items/reason; cancel; returned versus written-off delivery failure and retry restrictions.
6. All-role customer history/contact/activity; absent staff-note editor recorded, no WhatsApp message sent.
7. Manager/Owner prices/offers/badges/archive and storefront read-back; stock receipts/counts/ledger; Order staff negative calls.
8. Manager inventory/media filters and photo upload/replace/remove, duplicate/invalid bytes, failed attachment/audit/cleanup.
9. Manager delivery-zone add/edit/free/active/order; checkout/contact EN/SW and historical fee invariance.
10. Owner staff role/active/self/last-owner guards; other roles denied, existing sessions rechecked.
11. Owner every website EN/SW field and section switch; every business setting and invalid/empty reservation input; outage retention.
12. Manager check-only/live sync and partial failures; **both conflict choices blocked for acceptance until F7 is fixed**, then rollback/race/replay.
13. Owner/Manager payment-day reports and >API-limit fixtures; every read failure must remain distinguishable from zero.
14. Keyboard/focus, slow/pending/empty/error/retry/success/reduced motion and relevant 390–3440 widths; screenshots and assertions reported separately.
Next: Lead reviews commits and the atomic RPC proposal, then hands the ordered matrix to QA; no release approval implied.
