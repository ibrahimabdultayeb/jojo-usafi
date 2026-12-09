# QA-01c - Jojo QA

Agent identity: Jojo QA (Codex specialist), own worktree, port 3003.

## Status

Needs review; live registration BLOCKED. QA-01 and QA-01c are not fully complete.
Attestation integration and isolated adapter/worker proofs are complete.
Bucket policy verification and concrete cleanup execution need Backend contracts;
full DB fixture preparation and lifecycle wiring also remain unfinished.

Original HEAD: 0106c01b5cc7d4beeaf3197153da32283ef03756.
Permitted sync: fast-forward to 1a4dc89a13b6fe775d745d10a7bc3a6041544780, no conflicts.
Branch: granular/jojo-qa-902893.
Checkpoints: ebd5eb7 (attestation), ada23d0 (adapters/worker handshake).
The final documentation/test commit is the commit containing this report.

## Observed problem and resulting behaviour

HTTP preflight previously required a nonexistent local CLI link despite using
no CLI. It now explicitly opts into CLI checks only for CLI execution, and
successfully verifies the merged real attestation route on this worktree's server.

Concrete PostgREST fixtures produce confirmed exact-ID receipts for insert-only
products, customers and delivery zones. Orders use jojo_place_order with the run
marker in p_customer_note and require owned customer/product/zone dependencies;
the returned order is reread and confirmed. There are no upserts in the fixture
adapter. Errors never print credentials or full server responses.

The Auth adapter creates unique run emails for requested manager/order_staff
roles, with qa_fixture, qa_project_ref and qa_run_id app metadata. Passwords are
random and memory-only. It never resets an existing account. Deletion requires
an ID held by this adapter, reread metadata and confirmed absence after deletion.
**These are Auth identities only**: actual admin_profiles assignment and audited
profile cleanup are not wired. Returning a requested role is not a claim that
the account has staff permissions. Existing designated-account validation remains
separate; browser gates stay refused.

Vitest global setup now has a provide/inject handshake and lifecycle that holds
runMutationSession until worker teardown. The session capability is passed in
memory to a localhost broker, with no token or credentials on disk. Every client
request verifies the original session/lease; the broker acquires no extra lease.
The real global setup still refuses readiness and fixture preparation. The
isolated Vitest proof supplies its own fake lease/setup and makes no Supabase call.

## Changed paths

- scripts/lib/target-verify.mjs and prove-attestation.mjs.
- scripts/lib/service-client.mjs, concrete-fixtures.mjs, cleanup-executor.mjs.
- scripts/lib/provision-lease-bucket.mjs, worker-session.mjs.
- tests/db/global-setup.ts, support.ts, worker-context.ts (non-scenario helpers).
- tests/qa/safety.test.mjs, adapters.test.mjs, worker-vitest.test.mjs.
- docs/qa/QA-01/README.md, attestation-proof.md and this report.

No src, migrations, Backend scenario tests or package gate registration changes.

## Cleanup route proposal - Backend migration requested, not written

Choose a service_role-only SECURITY DEFINER qa_owned_cleanup(jsonb) RPC.
It reuses SUPABASE_SERVICE_ROLE_KEY already required by fixtures and Storage.
A direct connection adds SUPABASE_DB_URL and its database password; a CLI executor
adds login/link requirements and has no verified db-query contract here.
The current cleanup executor validates receipts with renderOwnedCleanup and
then explicitly refuses. It does not call a nonexistent RPC or execute SQL.

Required Backend contract before implementation/registration:

1. Revoke PUBLIC/anon/authenticated execution; grant service_role only. Fix the
   search_path, allowlist tables/columns, validate UUIDs/run markers, and verify
   the development-only installation. Never accept arbitrary SQL identifiers.
2. Require lease owner + project ref + run marker with confirmed exact-ID
   receipts; compare the currently held lease server-side. Reject absent,
   changed, duplicate or cross-run receipts.
3. In one transaction, lock parents and child rows, compare exact markers and
   dependency sets, delete only confirmed owned IDs, and fail on unexpected
   dependencies. Never restore snapshots or edit unrelated rows.
4. Preserve the conservative SQL generator's dependency checks. Require an
   explicit reviewed treatment of order_items, inventory, media, profiles,
   analytics and audit dependencies before those fixture types become runnable.
5. order_events/inventory_movements are append-only. Do not disable triggers.
   Backend must review a narrowly scoped exception or choose an isolated database
   strategy. The child adapter currently returns exact observed IDs for the run's
   confirmed orders, including order_items. Observation alone cannot distinguish
   a concurrent staff event from a creation event, so it DOES NOT authorise deletion.
   Prefer transactional creation receipts from the placement/transition RPCs.
6. Return exact deleted IDs/counts for the whole transaction; clients must match
   them against the submitted journal before releasing the lease. Partial/unknown
   outcomes retain the lease and require manual recovery.

The placement RPC upserts the customer by phone. Client rereads do not eliminate
the race between ownership validation and that RPC. Backend must add an atomic
run-owned customer binding or an equivalent reviewed isolation guarantee before
live registration. A shared cooperative lease alone does not exclude real users.

## Lease bucket policy evidence - additional Backend prerequisite

Storage getBucket reports public/private, not pg_policies. Provisioning therefore
requires a reviewed service-role-only catalogue reader. Proposed inspector response:
projectRef, bucket, publicPolicies: 0, browserWritePolicies: 0. Backend must inspect
applicable storage.objects AND storage.buckets policies, including broad policies
without literal bucket matches, and conservatively refuse policies it cannot prove
safe. No anonymous canary writes are allowed as a substitute.

The provisioning algorithm is concrete and isolated-tested, but its default
policy inspector refuses before any bucket mutation. Credentials alone do not
make it runnable. Lead should run it once only after that adapter is implemented.

## Checks actually run

- git merge --no-edit setup/granular-workspace-2026-12-09 - fast-forward, no conflict.
- npm ci - PASS; npm reported 16 dependency advisories; no dependency upgrades made.
- npm test after sync - PASS, 311 tests / 26 files.
- npx next dev -p 3003 - started in this copy, GET-only proof.
- node scripts/lib/prove-attestation.mjs - PASS, live server binding plus negatives.
- node --test tests/qa/worker-vitest.test.mjs - PASS, real isolated Vitest workers.
- node --test tests/qa/*.test.mjs - PASS, 34 isolated tests.
- npm run typecheck - PASS after fixing an implicit session parameter type.
- npm run lint - PASS before final documentation; final repeat recorded below.

Evidence: source + isolated fixtures + live unauthenticated attestation GET.
The redirect test runs a real localhost redirect server; non-staging uses a fake.
No screenshots, browser assertions, authenticated E2E, hosted database queries,
Auth operations, Storage provisioning, shared-data suites, migrations or deployment.

## Limitations and next useful task

No service credential present, no CLI link, no deployed cleanup/policy RPC.
No gate is ready pending credentials. No mutation gate was run.
The broker and adapters are tested building blocks; test:db still has explicit
preparation/cleanup refusals and needs storage/fixture/manifest wiring once
Backend contracts are reviewed. Durable redacted receipt journaling and full
scenario receipts remain prerequisites for recovery and registration.

Next: Lead reviews the contracts above and Backend BE-07; Backend proposes the
narrow cleanup and policy-inspection migration and atomic placement ownership.
QA then integrates those reviewed contracts, safe manifest/journal and fixtures,
removes only resolved refusals, and validates the complete runner in isolation
before Lead authorises the first shared-data run.

Final verification: npm test 311/311 (26 files), npm run typecheck PASS,
npm run lint PASS. git diff --check initially identified trailing blank lines;
those were removed and the check rerun before commit. No further code changes.
