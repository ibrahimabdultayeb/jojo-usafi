# BE-09 authored contracts

Status: AUTHOR ONLY / UNAPPLIED. No shared-data gate is cleared.

## Cleanup design

01_qa_owned_cleanup.sql lives in supabase/dev-only, never migrations. It installs
insertion receipts in the private jojo_qa schema created by 00, server-side run binding and three
service-only RPCs: qa_bind_lease(p jsonb), qa_owned_cleanup(p jsonb), qa_end_lease(p jsonb).
All definer functions have search_path=''. No direct browser/service table grants.

The held Storage object body is not available to SQL. QA must first mint runId,
then upload project.json with identical body AND user metadata containing owner,
runId, marker, projectRef. Upload remains insert-only. qa_bind_lease verifies that
metadata server-side and binds the exact object UUID/version and full metadata.
The private registry permits one active run, no expiry, takeover or reuse. Every
fixture insertion and cleanup verifies and locks that binding and the Storage row.
Missing metadata/version or a replaced/changed object fails closed. No SQL writes
to the storage schema are performed.

Cleanup request:
{owner: UUIDv4, projectRef: "dyjhacbbedytcstxxjzl", runId: UUIDv4,
 marker: "QA-RUN:<runId>", receipts: [{table,id,column,marker,confirmed:true}]}.
UUIDs use lowercase canonical UUIDv4. Tables/columns are exactly products/sku,
customers/notes, delivery_zones/notes, orders/customer_note. Products accept only
the current QA generator's ZZ<uppercase run hex>-P1 SKU. No prefix deletion.
Confirmed means the client received the exact insert ID and marker, not a later
observation. Database AFTER INSERT triggers independently record full snapshots.
Preexisting rows cannot be adopted. Any changed row, duplicate/absent/extra receipt,
wrong marker, or incomplete outstanding journal refuses the entire transaction.
Only unmodified leaf fixtures are currently cleanable.

All parent tables are locked in fixed order; exact parent rows are locked and
compared before any deletion. Incoming foreign keys come from pg_catalog, not
caller identifiers. Child tables and matching rows are locked. Any dependency,
including cascade/SET NULL, composite key or unsupported target key, refuses.
The required dependency set is EMPTY for each deletable row. Any deletion-count
mismatch rolls back all changes. Result: {projectRef,runId,deleted:[{table,id,count:1}],count}.
Receipts remain as private tombstones. Repeated cleanup is refused, not fabricated
success. Errors/unknown responses retain both leases for reviewed recovery.

Orders use jojo_private.checkout_attempts as transactional creation provenance:
the AFTER INSERT trigger captures the bound order and attempt_key. The cleanup
request must include attemptKey, which must match the still-existing binding.
A binding does NOT prove ownership of later staff history. Order cleanup therefore
always raises BLOCKED: cleanup.order-ledger-treatment-required. No ledger deletion
exception, disabled trigger or snapshot restore is introduced. Fixture orders,
inventory-bearing products, media/profile/audit/analytics dependencies remain
UNRUNNABLE on shared development until separately reviewed cleanup or an isolated
target exists. This contract does not resolve QA-01's complete-commerce blocker.

## Development installation and Lead procedure

Never apply any file in supabase/dev-only to production. Do not include this
directory in db push, migration discovery, rehearsal, schema dumps promoted to
production, or production restore inputs. No automatic installation is provided.

Lead must independently select and verify development project dyjhacbbedytcstxxjzl
in the Supabase Dashboard (compare the existing target-verify constant and URL),
with all runners stopped and no held lease. Only in that verified project's SQL
Editor, as the database owner, run supabase/dev-only/00_qa_dev_marker.sql once.
BE-13 replaces the unsupported ALTER DATABASE SET route with the existing
jojo_qa.installation table, created in 00 before 01. No superuser is needed.
Expected: one row (singleton=true, environment=development,
project_ref=dyjhacbbedytcstxxjzl), RLS enabled, no PUBLIC/anon/authenticated/service_role
schema or table grants, no policies or callable marker functions. Plain CREATE
and INSERT in one transaction refuse duplicate installation without adopting data.
No reconnect or connection defaults are needed.

The owner-only installer and SECURITY DEFINER runtime guard require exactly one
matching row. Missing schema/table raises an error; missing/wrong/extra rows refuse.
Constraints reject null/wrong values and a second row. Marker values are
administrative assertions, not independent project identity: privileged operators
can copy or forge them. Dev-only placement, independent Dashboard verification
and production absence checks remain mandatory. Never copy the private schema,
triggers or public qa_* functions into a production restore.

Apply reviewed BE-02 expansion first; cutover stays deferred. Then paste the exact
reviewed 01_qa_owned_cleanup.sql into that development SQL Editor and execute once.
No credentials go in source/chat. Duplicate installation intentionally fails.
Verify jojo_qa tables have RLS enabled and no anon/authenticated/service_role grants;
verify qa_* public functions are SECURITY DEFINER with search_path="" and only
service_role (plus owner) can execute. Verify all four capture triggers exist.
Check public/anon/authenticated EXECUTE using has_function_privilege and ACL
expansion; do not invoke cleanup as a permission canary. Confirm no rows in runs
or receipts. Missing schema/Storage metadata support is BLOCKED, not a bypass.
Notify PostgREST to reload its schema after the reviewed installation.

QA then integrates the metadata and bind/end RPC adapters; integration is not
authored in scripts here. After checked cleanup compare exact deleted set AND count
to the journal, call qa_end_lease with the same binding, confirm ended=true and
matching runId, then release project.json through Storage. Never release either
side after ambiguity. No automatic recovery/lease deletion endpoint is supplied.

Production verification (read-only by Lead in its normal release workflow):
to_regnamespace('jojo_qa') must be NULL; no public qa_* functions or qa_*
triggers may exist; the development marker table must be absent; no dev-only files in
the deployment SQL list. Any presence blocks release and requires reviewed removal.

## Contracts and evidence

Policy inspector and customer binding are authored in separate commits; see policy-design.md, customer-design.md and qa-integration.md. Offline source
tests check invariants, not PostgreSQL behavior. sql-check.mjs feeds dev SQL into
the existing schema checker/BE-01 diagnostic in memory: these are lexical/static
checks, not full PostgreSQL or PL/pgSQL compilation. No SQL executes.
