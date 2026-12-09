# First serialized development run - Lead checklist

**STOP today:** BE-09 is UNAPPLIED and all mutation gates remain quarantined.
This is an ordered operator checklist, not authorisation to apply SQL or run data
mutations. QA-01e and QA-01f performed none of these live steps.

1. **Review and freeze the candidate.** Review QA-01e plus BE-09 and the narrow
   leaf scenario to be registered separately. Stop all runners; ensure no active
   SQL run or held Storage project.json. Expected: one operator, no in-flight
   requests, no residue requiring recovery. STOP on any unknown/held lease.
   Do not clear, retrofit, expire or adopt an old object or fixture.

2. **Independently verify the development project.** In Supabase Dashboard select
   dyjhacbbedytcstxxjzl and compare its API origin with the recorded DEV_PROJECT_REF
   in scripts/lib/target-verify.mjs and the intended app server configuration.
   Expected: exact development identity. STOP on any mismatch or uncertainty.
   Database marker settings alone are not proof of project identity.

3. **Set development-only administrative markers.** Only in that verified
   project's SQL Editor, as database owner, follow BE-09 design.md:
   `ALTER DATABASE postgres SET app.settings.jojo_qa_environment = 'development';`
   and
   `ALTER DATABASE postgres SET app.settings.jojo_qa_project_ref = 'dyjhacbbedytcstxxjzl';`
   Reconnect; verify current_setting for both names returns those exact values.
   Expected: both defaults visible in refreshed connections. STOP otherwise.
   Never set these markers or install dev-only objects in production.

4. **Apply the reviewed BE-02 expansion first**, via the separately authorised
   migration workflow: supabase/migrations/20261209121000_checkout_attempts.sql,
   after all reviewed prerequisites. Expected: keyed service-only RPC and private
   attempt store installed. Keep supabase/deferred/checkout_attempt_cutover.sql
   deferred; do not promote it for QA-01e. STOP on missing prerequisites, unknown
   migration state, or an unexpected plan. No hosted reset.

5. **Apply reviewed dev-only scripts 01, 02, 03 in that order** in the verified
   development owner's SQL Editor:
   - supabase/dev-only/01_qa_owned_cleanup.sql
   - supabase/dev-only/02_qa_storage_policy_inspector.sql
   - supabase/dev-only/03_qa_customer_binding.sql
   Expected: each installs once. STOP on any failure, duplicate installation or
   old QA order residue. Never delete residue to force installation. These files
   must remain outside normal migration/deployment discovery and production.

6. **Run docs/qa/BE-09/verify-installation.sql read-only** in the same verified
   SQL Editor. Expected: exact markers; private tables with RLS and no direct
   service/browser grants; public qa_* RPC execution only for service_role/owner;
   no PUBLIC execution; private functions not callable by service/browser roles;
   five enabled triggers; zero runs/receipts on a fresh installation.
   Inspector must report exact project/bucket, status proven and numeric zeros.
   STOP on any missing or unexpected result, permission leak or unprovable policy.
   Check privileges using has_function_privilege/ACLs, never canary writes.
   Existing media policies may make proof unprovable: do not weaken them.

7. **Reload the PostgREST schema cache through the approved workflow and refresh
   pooled connections.** Expected: installed RPCs visible, development defaults
   present in service connections. STOP on a missing RPC, stale connection or
   absent marker; no fallback RPC, bypass or automatic install.

8. **Configure Granular's project-scoped Vault.** Required names:
   SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL,
   NEXT_PUBLIC_SUPABASE_ANON_KEY, APP_ENV, BASE_URL, QA_APP_ORIGIN.
   APP_ENV is staging; for this copy both origins are http://localhost:3003.
   If NEXT_PUBLIC_SITE_URL exists, its origin must agree. No .env files, printed
   values or renamed keys. Expected: correct injected names and target binding.
   STOP on missing service credential (credentials.service) or target mismatch.
   No CLI link is required by these HTTP adapters.

9. **Check the app attestation and deployed Storage mapping.** Start this copy's
   server with `npx next dev -p 3003` if needed, then run
   `node scripts/lib/prove-attestation.mjs`. Expected: verified staging server
   binding. Separately verify the deployed Storage version supports upload
   metadata and maps info().data.metadata to the same storage.objects.user_metadata
   checked by qa_bind_lease, with nonempty object ID/version. This mapping is
   source-based and fake-tested, not yet deployed-verified. STOP if unavailable
   or different; never skip the metadata check or retrofit an existing lease.

10. **Provision/verify the private lease bucket**, once the above is authorised:
    `node scripts/lib/provision-lease-bucket.mjs`.
    Expected: pre-policy proof, existing private bucket or creation only after an
    explicit 404, private reread, post-policy proof; PASS result label.
    STOP on errors, non-private bucket, missing evidence, nonnumeric zeros or
    unprovable status. No policy rewrites, anonymous probe writes or blind retries.

11. **Run offline checks on the exact candidate:**
    `node --test tests/qa/*.test.mjs`, `npm test`,
    `npm run typecheck`, `npm run lint`, `git diff --check`.
    Expected: all pass. STOP on any failure or unreviewed code changes.

12. **First serialized leaf run - reserved exact command:**
    `node scripts/qa-leaf-smoke.mjs`.

    **QA-01f checkpoint: KEEP BLOCKED.** The adapter is wired but the live customer
    test-phone contract is unresolved. Do NOT register/run it yet. The database
    constraint in `supabase/migrations/20260909090300_customers_and_delivery.sql`
    accepts only `^\+255[67][0-9]{8}$`. No reserved test-only range is documented
    in this repository. Choosing a random compliant phone cannot guarantee that
    it does not belong to a real Tanzanian customer. A +000 identifier would
    avoid Tanzanian mobile collisions but fail this constraint; it is NOT an
    approved range or implemented solution. No SQL/schema change was made.
    Lead must resolve this with Backend before a complete adapter can be reviewed.

    Current expected output after successful target verification (exit 2):
    `BLOCKED: BE-09 is unapplied; Lead runtime review and isolated leaf scenario registration required`
    It occurs before journal creation, policy RPCs or Storage acquisition.
    A target preflight failure instead prints its redacted BLOCKED reason.
    No real invocation was used to test this checkpoint.

    Once the phone contract is implemented and all prerequisites above are
    independently verified, Lead reviews the final adapter, then removes ONLY
    this single entry from `scripts/lib/gate-policy.mjs`:
    `"qa:leaf-smoke": "BE-09 is unapplied; Lead runtime review and isolated leaf scenario registration required",`
    The adjacent LEAD REGISTRATION comment identifies it. The adapter dispatch
    and leaf-only readiness allowlist are already wired; all other gates remain
    refused. The tests asserting this checkpoint is blocked must be deliberately
    revised in the separate registration review, not removed in QA-01f.
    Removing the entry today is insufficient: the default customer planner
    still throws `BLOCKED: leaf.test-phone-contract-unresolved` before fixture
    inserts. Do not bypass it with a made-up mobile or a runtime option.

    On the fully reviewed candidate, run exactly
    `node scripts/qa-leaf-smoke.mjs`, once, serialized. Never substitute
    `npm run test:db`, remove target/readiness checks, or invoke helpers directly.
    Full DB, browser and order suites remain refused.

    Expected success output, line by line (only the isolated fake demonstrates
    this lifecycle today; this is NOT live/schema compatibility evidence):

    ```text
    leaf: manifest created
    leaf: policy/private-bucket checks verified
    leaf: insert-only Storage body/metadata verified
    leaf: bind verified
    leaf: delivery_zones exact insert receipt confirmed
    leaf: delivery_zones exact ID/marker reread verified
    leaf: customers exact insert receipt confirmed
    leaf: customers exact ID/marker reread verified
    leaf: cleanup exact set/count verified (2)
    leaf: inventory empty
    leaf: end verified
    leaf: owner/ID/version-checked Storage removal verified
    PASS: qa:leaf-smoke
    ```

    Scope: one inactive, uniquely named/sluggified run-owned delivery zone using
    the existing schema fee default; one run-owned customer after its safe phone
    contract is resolved. Both use exact UUID receipts and notes=run marker.
    One JSON qa_owned_cleanup request must confirm BOTH exact table/ID pairs,
    count=2 and each deleted count=1. Inventory means the durable local fixture
    journal, not the product inventory table. No orders, media or profiles.

    Products are OUT of this first scenario: no automatic dependency cleanup is
    authorised by BE-09. No product insert or child discovery is performed, and
    this checkpoint does not claim a deployed trigger/dependency audit. Any
    unexpected dependency must be refused by the existing server cleanup
    contract; a fake dependency refusal proves the client stops, not the SQL.

    STOP on a missing/out-of-order success line, any BLOCKED/nonzero exit,
    missing/mismatched insert ID or marker, unreadable/changed reread, unexpected
    dependency, partial/extra/duplicate/foreign deletion, nonnumeric/mismatched
    count, ambiguous reply, nonempty inventory, unverified end, changed Storage
    owner/ID/version or removal failure. No retry, fallback cleanup, upsert,
    dependency adoption or release on failure. No new work after ending begins.
    A failure after verified end can retain only Storage: never claim the DB
    lease is still active then. Ambiguous removal may already have removed it.

## QA-01f offline checkpoint

- Adapter checkpoint: `7120b2d`; based on clean `2cb3a011c949b4f2a15f2bc7f0a293b850d2e14e`.
- `tests/qa/leaf-smoke.test.mjs` exercises the real JS session, concrete insert
  helper, JSON cleanup validator, durable journal and Storage ownership checks
  against isolated fakes. Its `FAKE-NOT-A-PHONE:<runId>` value is deliberately
  invalid and exists ONLY in tests. It is not a reserved live phone range.
- Tests cover the complete fake success order plus insert/read/cleanup/end
  ambiguity, ID/marker mismatch, dependency refusal, partial/duplicate/foreign/
  extra deletions, count mismatches, retained leases and no retry.
- The one-line gate removal is exercised only on an in-memory policy module.
  The committed entry remains present.
- Verification on this checkpoint: `node --test tests/qa/*.test.mjs` 86/86;
  `npm test` 563/563 across 43 files; `npm run typecheck`, `npm run lint` and
  `git diff --check` passed. No Supabase requests, service key, SQL execution,
  browser screenshots or authenticated live checks were used.
- QA-01f is incomplete pending the phone/schema decision. Next useful action:
  Lead/Backend define an explicitly reserved synthetic customer identifier
  supported by a reviewed development-only contract. Do not weaken production
  customer validation or silently turn this into a real-mobile fixture.

## Refusal matrix remains binding

Only unchanged, receipt-backed leaf customer/zone/product cleanup is represented.
Products with automatic dependencies fail closed server-side. Orders and any
inventory, order item/event/movement, media, profile, analytics, audit or other FK
dependency remain BLOCKED. Observed children are never creation receipts.
Changed, missing, cross-run, ambiguous or pre-install fixtures refuse. Customer
binding does not make order history cleanable. BE-07 Owner/settings refusals remain.

## Stop and recovery

Do not retry an ambiguous bind, cleanup or end. Failed work retains both leases
even when its cleanup succeeded. A valid end reply must precede Storage removal.
A Storage removal error may have an unknown remote outcome: do not claim release.

Preserve tests/qa/.runs/<runId>/ locally. Its immutable manifest/events contain
only allowlisted identifiers and statuses, never private DB receipt snapshots,
credentials, customer details or raw errors. Full server tombstones remain private
and require a separate retention decision. Do not publish these files or expose
them through a browser. Separate order-attempt intent journals are private run
state for retries, not server receipt snapshots.

After failure, stop runners and have Lead review exact owned IDs, both lease
states, object ID/version and incomplete events. No automatic expiry, adoption,
snapshot restore, prefix sweep, trigger disabling or cleanup retry is supplied.
Review any removal/recovery separately; never clear a lease just to rerun a test.
