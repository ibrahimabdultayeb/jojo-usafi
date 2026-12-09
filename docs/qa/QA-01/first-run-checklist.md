# First serialized development run - Lead checklist

**STOP today:** BE-09 is UNAPPLIED and all mutation gates remain quarantined.
This is an ordered operator checklist, not authorisation to apply SQL or run data
mutations. QA-01e performed none of these live steps.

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
    **Current expected result is BLOCKED** after target verification, before
    policy RPC/Storage acquisition: no live adapter is registered. STOP there.
    Lead must separately review/register a narrow unchanged, receipt-backed
    leaf-only scenario before authorising this command to mutate data.
    Do not substitute `npm run test:db`, remove readiness checks, or invoke
    helpers directly. The full DB suite remains refused.

    Once separately registered, success must show this sequence: fresh redacted
    manifest -> policy/private-bucket checks -> insert-only Storage body/metadata
    with the same run -> verified bind -> exact fixture insert receipts ->
    JSON-only cleanup with the exact deleted set/count -> empty inventory ->
    verified end -> owner/ID/version-checked removal. Anything else is STOP.
    No work or new writes may start after ending begins.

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
