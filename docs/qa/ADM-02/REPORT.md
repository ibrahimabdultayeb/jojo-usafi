# ADM-02 — atomic Sheet conflict settlement
Candidate commits: `2e8c782` migration/action; `d149b3d` tests; `65b2c66` fingerprint compatibility.
Authored only: Lead must review/apply `20261210100000_sheet_conflict_resolve_atomic.sql`; ADM-01 F7's two rows remain unverified against a database.
Signature: `public.jojo_resolve_sheet_conflict(p_conflict_id uuid, p_choice text, p_expected_value jsonb) returns jsonb`; choices `sheet|database`.
Session client; authorize first; RPC derives actor from auth.uid(), rechecks active Owner/Manager, locks profile/conflict/product and relevant content/reference rows.
One transaction writes the chosen product value, preserved per-field agreement, sync state, audit and closed decision; errors abort all writes. UI sends its displayed raw current value.
Whitelist matches planner comparables (16 fields; excludes variantLabel); existing brand/category names and English descriptions supported; SW unchanged.
Refusals: SC001 forbidden; SC002 closed; SC003 stale; SC004 unsupported field/entity; SC005 invalid choice/value; SC006 missing/invalid agreement; SC007 missing conflict/product.
P0002/P0003 unknown/ambiguous relation and 23514/22P02 invalid values have UI messages; unknown/network failures say outcome unconfirmed, never claim rollback or auto-retry.
SECURITY DEFINER, empty search_path, qualified objects; PUBLIC/anon/service_role EXECUTE revoked, authenticated granted. No other function/grant or lifecycle boundary changed.
Agreements preserve earlier keep-shop decisions. Event fingerprint matches TypeScript FNV/UTF-16; nullable state fingerprints invalidate echo shortcuts until normal sync recomputes them.
PASS: lint, TypeScript, Vitest (712 tests / 61 files), schema:check, diff check and build; [commands/logs](gates.json). No authenticated/browser/SQL tests ran.
db:types:check was not run: its script invokes hosted generation. RPC type is explicitly authored/pending; snapshot unchanged; schema gate checks the new migration and type.
No database/API work beyond the explicitly allowed public reads during build; no Vault access, deployment or server started.
Lead: apply in reviewed development target, regenerate types and run db:types:check; then execute these exact read-only checks:
```sql
select p.oid::regprocedure as signature, p.prosecdef, p.proconfig, pg_get_userbyid(p.proowner) as owner from pg_proc p where p.oid = 'public.jojo_resolve_sheet_conflict(uuid,text,jsonb)'::regprocedure;
select r.role_name, has_function_privilege(r.role_name, 'public.jojo_resolve_sheet_conflict(uuid,text,jsonb)', 'EXECUTE') as can_execute from (values ('anon'),('authenticated'),('service_role')) r(role_name);
select case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end as grantee, a.privilege_type from pg_proc p cross join lateral aclexplode(coalesce(p.proacl, acldefault('f',p.proowner))) a where p.oid='public.jojo_resolve_sheet_conflict(uuid,text,jsonb)'::regprocedure;
```
Expect definer=true, proconfig contains `search_path=""`, trusted migration owner (normally postgres); authenticated=true, anon/service_role=false, no PUBLIC EXECUTE. Review any differing owner before acceptance.
QA, in order: run authored [20-sheet-conflict-atomic.test.ts](../../../tests/db/20-sheet-conflict-atomic.test.ts) through approved gated harness: role/disabled denial, both choices, stale refresh, concurrent opposite choices, two-field decisions, rollback on late agreement failure, invalid values/fields/base, relation/EN and Unicode fingerprint parity.
Then Manager UI: both buttons, slow/double-submit, stale refresh, closed race and lost-response notices; verify product/base/state/audit, next sync write-back and a second no-op sync. Inject an audit-write failure on owned fixtures to confirm full rollback.
run.ts proposal (NOT implemented): recordAgreement and recordResolvedBase still split event/state/pruning commits; normal runs also race decisions. Move per-SKU agreement persistence to a version-checked transaction taking the same product lock; couple it to mutation decisions, retain failed-run recovery, and serialize against conflict settlement.
Google Sheets remains outside PostgreSQL transactions: propose durable write-back/outbox acknowledgement and retry reconciliation before claiming agreement; never claim distributed atomicity. Do not run normal sync concurrently with settlement until that follow-up is reviewed.
