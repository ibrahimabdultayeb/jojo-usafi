# QA-03c - local lifecycle and private staff notes

Verified 14 December 2026. **22 PASS, 0 FAIL, 0 BLOCKED** across 22 scenarios. The QA-03b order-page failure and all three blocked groups are resolved on this candidate.

## Candidate and safety

- Merged setup/granular-workspace-2026-12-09 to 44117e9. Early checkpoints: b0071dd (scope) and 5f60e5f (runner). Application source was not changed by this QA task.
- Local stack healthy at 127.0.0.1:54321 (API), 54322 (database). All 26 migration versions match this worktree; ADM-04 private-note columns, RLS and four policies match. No schema mismatch observed in these checks, so no reset or new test:db:local baseline run was needed or claimed.
- No hosted Supabase, Vault credentials, Sheets, deploys or schema writes. Local credentials supplied only by sanitized Supabase CLI status. HTTP clients and browser routes reject nonlocal targets; Next uses the existing local-only fetch guard.
- Port 3003 was already served by this same worktree. An attempted duplicate launch returned EADDRINUSE; process inspection confirmed the existing worktree server, which was reused with Next hot reload.
- Chromium at 1440 x 1000, reduced motion, English. Real browser form sign-in and checkout; SKU-only cart fixture seeded in localStorage. Unique synthetic local customer phone, staff accounts and product. Price, image and delivery zone came from existing local fixtures.

## Results

| Scenario | Status |
| --- | --- |
| Manager signed-in inventory access | PASS |
| Receipt +20: one row, Manager actor, reconciled balance | PASS |
| Stock count 18: delta -2, one row, correct actor | PASS |
| Damage count 5: delta -13, reason and actor preserved | PASS |
| Low stock filter displays fixture at 5 units | PASS |
| Keyed customer checkout + replay: one reservation of 2 | PASS |
| Confirm, prepare and dispatch retain reservation without deduction | PASS |
| Cash payment and fulfil: exactly one sale and payment | PASS |
| Cancel second checkout: one reservation, one release, no deduction | PASS |
| Repeated completion request: no extra payment, sale or events | PASS |
| Repeated cancellation request: no extra release or events | PASS |
| Manager adds private note through browser; persisted author and reload | PASS |
| Order staff reads and edits private note through browser | PASS |
| Stale browser edit refused without losing draft or newer note | PASS |
| Customer own-order read excludes note; private note read/write denied | PASS |
| Signed-out replay of note server action refused | PASS |
| Cancel note edit retains persisted value; clear deletes private row | PASS |
| Order staff denied inventory and product editor | PASS |
| Order list loads for signed-in Order staff | PASS |
| Manager denied Owner settings | PASS |
| Signed-out inventory redirects to sign-in | PASS |
| Direct RPC stock denials: Order staff and anonymous; ledger unchanged | PASS |

## Exactly-once and ledger evidence

- Two customer orders created through keyed checkout, each exact checkout request replayed once. Exactly two reservation rows total: +2 and +1 units.
- First order: confirm -> prepare -> dispatch retained on hand 5, reserved 2, available 3 at each stage. Cash fulfilment produced exactly one sale (-2 on hand, -2 reserved), one payment event, paid/cash state and the correct Manager actor.
- Second order: cancellation produced exactly one reservation release (-1 reserved), no stock deduction, cancelled/unpaid state and the correct Manager actor.
- Captured completion and cancellation browser server-action requests were each repeated once with the authorized session. Both returned success; complete ledger snapshots and order-event IDs remained unchanged: zero duplicate movements, payments or events.
- Final inventory: **3 on hand, 0 reserved, 3 available**. Seven movement rows: receipt +20, stock count -2, damage count -13, reservation +2, sale -2/-2, reservation +1, release -1. Sums reconcile to both inventory balances.
- Final direct verification: 1 payment event; 1 sale; 1 cancellation release; 0 retained private-note rows after clear.
- Fixture SKU QA03C-6C46EC75; product 2cf67458-9703-4e7a-8d04-561021711dac. Order IDs and final states are in final-check.json; full actor/delta evidence is in results.json.

## Private staff-note evidence

- Manager added a note in the browser; reload showed it and updated_by matched the Manager Auth user.
- Order staff read and edited it in the browser; reload showed the edit and updated_by matched the staff Auth user.
- A stale browser edit was refused, preserving the draft and the newer stored note.
- A signed-in customer could read their own order but received no staff_note property and no private-note text. Private-table read returned no rows, forged insert was refused, and anonymous private-table read was denied.
- Signed-out replay was stopped by middleware with HTTP 307 to /admin/sign-in; the private row was unchanged. This is middleware denial evidence, not a claim of direct authorize() execution.
- Cancelling an edit preserved the stored value. Clearing through the UI deleted the private row; reload showed No staff note yet.

## Findings and test corrections

No new application bug reproduced. QA03B-01 is resolved: the merged app reads the new private-note relation, and both order list and detail render.

Initial run: 21 PASS, 1 test-harness FAIL, 0 BLOCKED (initial-results.json). The signed-out replay helper followed the middleware redirect and then compared an origin-rejection HTTP 500 to an expected action response. The corrected focused test disables redirect-following, verifies the actual 307/sign-in boundary and asserts unchanged note data. denial-recheck.json records its PASS; results.json combines those 21 original passes and that focused recheck. The two runs are not counted twice.

The first completion screenshot caught the streamed loading screen despite successful database assertions. final-check.mjs recaptured completed/cancelled/list screenshots after visible headings and status checks. No lifecycle writes were repeated for those screenshots.

## Files, checks and handoff

- Evidence: [results.json](results.json), [preflight.json](preflight.json), [denial-recheck.json](denial-recheck.json), [final-check.json](final-check.json). Reproducible runners are alongside them.
- 9 small JPEGs total 571435 bytes (under 3 MB): [cancelled.jpg](cancelled.jpg), [checkout.jpg](checkout.jpg), [completed.jpg](completed.jpg), [inventory.jpg](inventory.jpg), [note-conflict.jpg](note-conflict.jpg), [notes-cleared.jpg](notes-cleared.jpg), [order-detail.jpg](order-detail.jpg), [orders-list.jpg](orders-list.jpg), [staff-denied.jpg](staff-denied.jpg).
- Node syntax checks for added/updated QA scripts and git diff --check passed. No new app build, unit-test suite, typecheck or lint claim; no app source changed.
- Local fixture data retained for inspection. Note-probe rows were cleared through the UI. Browser contexts closed; existing development server and local stack remain running. No broad cleanup.
- Limitations: local acceptance only, not production release approval. No new multi-width, Kiswahili, keyboard-only, digital-payment, refund or delivery-failure/writeoff coverage.
- Next useful action: lead integrates these QA artifacts and uses the passing local lifecycle/private-note evidence in the current launch checklist. The wider launch gates still apply.
