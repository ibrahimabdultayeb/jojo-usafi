# First serialized development run - Lead checklist

QA-01h, 10 December: Lead reports steps 2-10 complete on the development project, except the step 9b deployed metadata mapping. This supersedes the earlier unapplied-04 warning. Step 9b is STOPPED: the integrated candidate still blocks the leaf gate and has no registered metadata-only probe. Steps 11 and 12 were not run. See [FIRST-RUN-REPORT.md](FIRST-RUN-REPORT.md) for evidence and the registration/order ambiguity. Historical QA-01g refusal instructions below remain unchanged pending review.

1. **Review and freeze the candidate.** Review QA-01e plus BE-09 and the narrow
   leaf scenario to be registered separately. Stop all runners; ensure no active
   SQL run or held Storage project.json. Expected: one operator, no in-flight
   requests, no residue requiring recovery. STOP on any unknown/held lease.
   Do not clear, retrofit, expire or adopt an old object or fixture.

2. **Independently verify the development project.** In Supabase Dashboard select
   dyjhacbbedytcstxxjzl and compare its API origin with the recorded DEV_PROJECT_REF
   in scripts/lib/target-verify.mjs and the intended app server configuration.
   Expected: exact development identity. STOP on any mismatch or uncertainty.
   Database markers alone are not proof of project identity.

3. **Install the development-only administrative marker.** Only in that verified
   project's SQL Editor, as database owner, run
   `supabase/dev-only/00_qa_dev_marker.sql` once.
   Expected: successful transaction; private `jojo_qa.installation` contains exactly
   one row: singleton=true, environment=development, project_ref=dyjhacbbedytcstxxjzl.
   RLS is enabled; PUBLIC, anon, authenticated and service_role have no schema/table
   grants. Duplicate installation must fail; STOP, never drop/adopt/overwrite it.
   No superuser, ALTER DATABASE SET, reconnect or connection defaults are required.
   Never install this marker or any dev-only objects in production.

4. **Apply the reviewed BE-02 expansion first**, via the separately authorised
   migration workflow: supabase/migrations/20261209121000_checkout_attempts.sql,
   after all reviewed prerequisites. Expected: keyed service-only RPC and private
   attempt store installed. Keep supabase/deferred/checkout_attempt_cutover.sql
   deferred; do not promote it for QA-01e. STOP on missing prerequisites, unknown
   migration state, or an unexpected plan. No hosted reset.

5. **Apply reviewed dev-only scripts 01, 02, 03, then 04** in the verified
   development owner's SQL Editor:
   - supabase/dev-only/01_qa_owned_cleanup.sql
   - supabase/dev-only/02_qa_storage_policy_inspector.sql
   - supabase/dev-only/03_qa_customer_binding.sql
   - supabase/dev-only/04_qa_inspector_bucket_scoping.sql
   For the existing development install (00–03 already applied), run ONLY 04
   after reviewing it; do not rerun 00–03. Fresh installs use 00 in step 3, then
   01–04 here. 04 requires the existing inspector and its original owner; it
   replaces only that function and preserves ownership, signature and privileges.
   Expected: each base script installs once; 04 upgrades the inspector. STOP on failure or
   old QA order residue. Never delete residue to force installation. These files
   must remain outside normal migration/deployment discovery and production.

6. **Run docs/qa/BE-09/verify-installation.sql read-only** in the same verified
   SQL Editor. Expected: marker_valid=true and exactly one matching installation row;
   private tables with RLS and no direct
   service/browser grants; public qa_* RPC execution only for service_role/owner;
   no PUBLIC execution; private functions not callable by service/browser roles;
   five enabled triggers; zero runs/receipts on a fresh installation.
   Inspector must report exact project/bucket, status proven and numeric zeros.
   STOP on any missing or unexpected result, permission leak or unprovable policy.
   Check privileges using has_function_privilege/ACLs, never canary writes.
   For the four supplied media policies, expect status=proven, numeric zeros,
   candidatePublicPolicies=1, candidateBrowserWritePolicies=3, and four evidence
   entries marked excluded with leading-literal-bucket-guard reasons. Unknown
   expressions still mean STOP; never weaken or modify storage policies.

7. **Reload the PostgREST schema cache through the approved workflow.**
   Expected: installed RPCs visible; the owner-installed marker was verified in
   step 6. No per-connection defaults are required. STOP on missing RPCs or marker;
   no fallback RPC, bypass or automatic install.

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

    **QA-01g: KEEP BLOCKED.** The default adapter now plans exactly ONE run-owned,
    INACTIVE delivery zone. It needs no customer phone and never reads the
    customer Vault variable. No customers, products, orders, media or profiles.
    The gate's single blocked entry remains committed. Nothing here authorises
    a live run, SQL application or customer-plan activation.

    Current expected output after successful target verification (exit 2):
    `BLOCKED: BE-09 is unapplied; Lead runtime review and isolated leaf scenario registration required`
    It occurs before journal creation, policy RPCs or Storage acquisition.
    A target preflight failure instead prints its redacted BLOCKED reason.
    This checkpoint tests refusal with fakes, not a live command invocation.

    After review and independent verification of steps 1-11, Lead registers
    ONLY the zone-only run by removing this single entry from
    `scripts/lib/gate-policy.mjs`:
    `"qa:leaf-smoke": "BE-09 is unapplied; Lead runtime review and isolated leaf scenario registration required",`
    The adjacent LEAD REGISTRATION comment identifies it. All other gates stay
    refused. Deliberately revise the blocked-checkpoint tests in that separate
    registration review; do not remove them in QA-01g. No phone is required for
    registration. Do not select `zone-and-customer`.

    On that reviewed candidate, run exactly
    `node scripts/qa-leaf-smoke.mjs`, once, serialized. Never substitute
    `npm run test:db`, bypass checks or invoke helpers directly.

    Expected success output, line by line (fake-tested only today):

    ```text
    leaf: manifest created
    leaf: policy/private-bucket checks verified
    leaf: insert-only Storage body/metadata verified
    leaf: bind verified
    leaf: delivery_zones exact insert receipt confirmed
    leaf: delivery_zones exact ID/marker reread verified
    leaf: cleanup exact set/count verified (1)
    leaf: inventory empty
    leaf: end verified
    leaf: owner/ID/version-checked Storage removal verified
    PASS: qa:leaf-smoke
    ```

    The name is `QA TEST ONLY <run marker>`; the slug is the lowercased run
    marker with its colon replaced by a hyphen. The insert helper supplies a
    fresh UUID and `notes=<run marker>`. Only `active=false` overrides a
    schema default; fee, free-delivery, priority and timestamps use defaults.
    Both insert response and exact-ID reread must confirm the inactive flag,
    expected name/slug and marker. Cleanup sends one JSON `qa_owned_cleanup`
    request for exactly that confirmed table/ID, total count=1, deleted count=1.
    Inventory means the durable local fixture journal, not product inventory.

    **Why the zone cannot be offered at checkout while inactive (source review):**
    - `supabase/migrations/20260909090300_customers_and_delivery.sql:68`
      defines the unique slug; :69 the unique name; :71-75 the defaults;
      :74 defines `active`, and :76 supplies `notes`. The schema alone does
      NOT enforce checkout exclusion.
    - `src/lib/commerce/checkout.ts:180` explicitly filters `active=true`.
    - `supabase/migrations/20260909130100_rls_policies.sql:474-476`
      limits public zone reads with `using (active)`.
    - `supabase/migrations/20260909140000_commerce.sql:225` rejects an inactive
      zone in quotes; :303-304 rejects it during placement. The keyed wrapper
      in `supabase/migrations/20261209121000_checkout_attempts.sql:175` calls
      the same private placement function. Staff may still see inactive zones
      in admin; that does not make them checkout choices.

    STOP on any BLOCKED/nonzero exit, missing/out-of-order output, unexpected
    fixture/table, unconfirmed insert ID/marker, active or changed zone,
    unreadable/mismatched reread, unexpected dependency, partial/extra/duplicate/
    foreign deletion, wrong or nonnumeric count, ambiguous reply, nonempty
    journal inventory, unverified end or changed Storage owner/ID/version.
    Removal failure is STOP. No retries, fallback cleanup, upserts, dependency
    adoption or release on failure; no new work after ending begins.
    After verified end, a failure can retain only Storage; do not claim the DB
    lease remains active then. Ambiguous removal can have an unknown outcome.
    Product dependencies and all other refusal-matrix exclusions stay blocked.

### Deferred: test customers

The Owner must supply a number the Owner's business actually controls through
Granular's project-scoped Vault under **QA_TEST_CUSTOMER_PHONE**. Never choose,
guess, hard-code, commit, print or paste a phone number into this checklist.
A separate Lead-reviewed code change must explicitly select
`plan: "zone-and-customer"`; setting the Vault variable alone cannot enable it.
The planner requires a string matching the schema regex
`^\+255[67][0-9]{8}$` at
`supabase/migrations/20260909090300_customers_and_delivery.sql:26` and exactly
13 characters. Missing/malformed input throws
`BLOCKED: leaf.test-phone-contract-unresolved` before any fixture insert.
Format validation is not proof of ownership; Owner confirmation is required.
Insert-only creation still refuses an existing customer rather than adopting it.

Only `customer-phone` status `present` or `absent` may enter the local journal;
the value never enters logs, journals or manifests. Zone-only does not read it
or create that event. Customer success with an Owner-supplied number remains
deferred, not part of QA-01g's test evidence.

## QA-01g offline checkpoint

- Started from clean `6276e2e` (reviewed QA-01f checkpoint).
- Step 1: `65a9437`, zone-only default and deferred customer presence journaling.
- Step 2: `68d007d`, inactive-zone confirmation/reread and source citations.
- Step 3: `963ed60`, fake lifecycle, refusal and privacy tests.
- Changed: `scripts/lib/leaf-smoke.mjs`, `scripts/lib/run-journal.mjs`,
  `tests/qa/leaf-smoke.test.mjs` and this checklist.
- QA-01f's unresolved phone dependency is superseded for the first run by the
  Lead's zone-only decision. Its earlier test counts are historical.
- Fresh verification on the step-3 code candidate: `node --test tests/qa/*.test.mjs`
  **94/94**; `npm test` **563/563** across 43 files; `npm run typecheck`,
  `npm run lint` and `git diff --check` passed. Step 4 changes documentation only.
- No Supabase calls, service key, SQL execution, browser screenshots or
  authenticated live checks. Fake tests exercise the real JS session, concrete
  insert helper, cleanup response validator, durable journal and Storage checks.
  Dependency refusal is simulated; deployed database behavior is not proven.
- Next useful action: Lead reviews this candidate and separately decides whether
  prerequisites permit removing the single blocked gate entry.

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
