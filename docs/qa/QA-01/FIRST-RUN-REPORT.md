# QA-01h first-run report
Date: 2026-12-10. Result: STOP at step 9b (registration/probe ambiguity).
Candidate: 084e94fca0bd28fa879bbff719e80de79f62e5cb.
Setup branch merged by fast-forward from d4131bf; working tree was clean.

## Prerequisites
Lead reports steps 2-10 complete on dev dyjhacbbedytcstxxjzl, except 9b.
These are supplied results, not new live verification by this worker.
The checklist's prior unapplied-04 warning is superseded by that report.

## Ordered results
- 9b BLOCKED: deployed upload-metadata mapping remains unverified.
- scripts/lib/gate-policy.mjs still refuses qa:leaf-smoke before acquisition.
- gate-session.mjs invokes readiness before journal, policies, upload and bind.
- project-lease.mjs checks info metadata/ID/version; SQL qa_bind_lease checks user_metadata.
- Existing evidence is source/fake-only; it cannot establish the deployed mapping.
- No standalone metadata-only live entry is registered in this candidate.
- Checklist step 12 requires separate registration review and prohibits invoking helpers directly.
- Resolving that sequencing ambiguity by bypassing readiness would weaken a check.
- Per the task's first-ambiguity STOP rule, no probe, registration edit or live command ran.
- 11 NOT RUN: stopped at 9b; no new offline-suite pass is claimed.
- 12 NOT RUN: no leaf fixture, identity, journal or lease was created.

## Data and cleanup
| Real rows | Before | After |
| --- | --- | --- |
| orders | Not queried | Not queried |
| customers | Not queried | Not queried |
| products | Not queried | Not queried |
| inventory | Not queried | Not queried |
No remote requests were made; no real data was changed by this attempt.
runs/receipts consistency and orphan absence were not independently queried.
No task-created residue or IDs; remote residue state is not newly verified.
No server started. Port 3003 has no listening TCP endpoint at final check.
No deployments, schema changes or Storage-policy changes.

## Gated-script readiness
All remain blocked independently of a future leaf pass:
- test:db: safe SQL/settings scenarios 02/13/14 and fixture-journal integration.
- qa:staff: independently designated, run-owned staff lifecycle adapter.
- qa:screenshots: deterministic run-owned order-state adapter.
Each needs reviewed registration, target/lease/cleanup proof and Lead serialization.
Next: Lead resolves the metadata-only harness registration/order, then resume 9b.
