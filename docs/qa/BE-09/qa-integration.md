# Required QA changes (not implemented here)

Do not edit away the existing refusal until this integration is reviewed.

1. Mint runId BEFORE acquiring Storage lease. Add runId/marker to project.json
body and upload user metadata alongside owner/projectRef. Use identical values.
Confirm the body and metadata and keep insert-only upload. Existing object means
busy; never retrofit metadata onto an existing lease or adopt prior fixtures.
The expected metadata property must be verified against the deployed Storage
version; missing metadata/version is BLOCKED, not a reason to skip binding.
2. After target/policy checks and Storage acquisition, invoke qa_bind_lease({p:
{owner,projectRef,runId,marker}}). The RPC derives object id/version itself.
Any unknown/error result retains Storage lease. Confirm matching runId and
bound===true. Do not automatically retry an ambiguous binding.
3. In concrete-fixtures.mjs retain confirmed insert IDs and markers. Supply
confirmed:true only for a successful exact insert response. The DB independently
requires a matching transactional receipt. Existing files need no service key
rename. Credentials, when later authorized, stay in Granular Vault.
4. Migrate placeOrder to jojo_place_order_attempt with the persisted attempt UUID
and canonical customer intent including note=marker. Store attemptKey with the
order receipt. An observed child list is NOT a creation receipt.
5. In cleanup-executor.mjs keep renderOwnedCleanup as a local sanity check, but
never execute its SQL. Invoke client.rpc("qa_owned_cleanup",{p:request}).
receipt-contract.mjs is a pure reference builder/result validator; QA should
review/import or port it explicitly. Validate exact project, run, count and
unique table/ID set, with each count===1. Errors, malformed/partial/unknown replies
throw and keep the lease. No automatic retry after ambiguous deletion.
6. On verified success invoke qa_end_lease({p:binding}); require matching runId
and ended===true, then remove only the held Storage project.json via its existing
owner-checked release. No new writes after end. Failed work still retains leases
even if cleanup succeeded, per current policy; only a successful lifecycle ends.
7. Policy adapter is described in policy-design.md. Keep pre- and post-bucket
checks, private flag validation, explicit 404-only creation and strict zeros.
8. Complete durable redacted journals, fixture inventory and manifests in QA's
owned paths. Receipt tombstones contain full fixture snapshots; access is private
and retention needs a separate reviewed decision. Never expose them to browsers.

The SQL lease registry supplements Storage, not a replacement local lease. All
workers use the SAME binding and run marker. Losing either side is BLOCKED.
The helper does not release anything; successful local validation is not proof
of remote deletion. No server receipt list/adoption endpoint is supplied.

## Remaining refusal matrix

- Leaf, unchanged, receipt-backed customer/zone/product: cleanup contract authored,
  not live verified. Products with automatically created dependencies fail closed.
- Orders, inventory, order_items/events/movements, media, profiles, analytics,
  audit or any other FK dependency: BLOCKED. No child deletion contract exists.
- Other-run, changed, missing, ambiguous or pre-install fixtures: BLOCKED.
- Customer guard installed but order history cleanup missing: still BLOCKED.
- Inspector unprovable: provisioning BLOCKED; never weaken existing media policies.
- Existing BE-07 last-Owner/shared-settings refusals remain in force.

Do not register the full database suite merely because these functions exist.

## Lead apply and verify order

Use the exact independently verified development project and administrative
marker procedure in design.md; no service key or SQL is used during BE-09 authoring.
BE-02 expansion must already be applied, cutover must remain deferred. Apply:
1. supabase/dev-only/01_qa_owned_cleanup.sql
2. supabase/dev-only/02_qa_storage_policy_inspector.sql
3. supabase/dev-only/03_qa_customer_binding.sql

All THREE must NEVER reach production. Then run the read-only
docs/qa/BE-09/verify-installation.sql in that verified development SQL Editor.
Expected: exact development markers; private tables with RLS and no direct
service/browser grants; public RPCs executable by service_role only; private
functions not directly executable by service/browser roles; all five triggers
enabled; zero runs/receipts on a fresh installation. Check ACLs for PUBLIC too.
Inspector status may be unprovable: record BLOCKED rather than changing policies.
Validate anon/authenticated inability via has_function_privilege, not canary writes.

Reload the PostgREST schema cache through the approved workflow. Existing pooled
connections may not have new database GUC defaults: ensure the verified dev
connections have refreshed before runtime testing; absent settings must refuse.
No CLI command or credential setup is invented here. Lead's explicit manual
SQL Editor application is separate from normal migration deployment.

Only AFTER review, QA adapter integration and isolation/cleanup prerequisites can
Lead authorize a serialized test. None is authorized by this document.
