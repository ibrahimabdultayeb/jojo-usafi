-- AUTHOR ONLY / UNRUN. Lead read-only inspection on VERIFIED DEVELOPMENT only.
-- Apply 00, then 01, then 02, then 03, then 04 separately BEFORE this verification.
begin read only;
-- Expected: marker_valid=true, then exactly one row with the exact values.
-- Missing schema/table is an error; missing/wrong/extra rows must STOP review.
select count(*) = 1 and coalesce(bool_and(singleton
       and project_ref = 'dyjhacbbedytcstxxjzl'
       and environment = 'development'), false) as marker_valid
from jojo_qa.installation;
select singleton, project_ref, environment from jojo_qa.installation;
-- Expected: zero policies and zero PUBLIC/browser/service schema/table ACL rows.
select * from pg_catalog.pg_policies where schemaname='jojo_qa'
  and tablename='installation';
select 'schema' as object_kind, a.grantee, a.privilege_type
from pg_catalog.pg_namespace n
cross join lateral aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) a
where n.nspname='jojo_qa' and (a.grantee=0 or a.grantee in
  (select oid from pg_catalog.pg_roles where rolname in ('anon','authenticated','service_role')))
union all
select 'table', a.grantee, a.privilege_type
from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
cross join lateral aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a
where n.nspname='jojo_qa' and c.relname='installation' and (a.grantee=0 or a.grantee in
  (select oid from pg_catalog.pg_roles where rolname in ('anon','authenticated','service_role')));
select n.nspname,c.relname,c.relrowsecurity,c.relacl
from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
where n.nspname='jojo_qa' order by c.relname;
select n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef,p.provolatile,p.proconfig,p.proacl,
       has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute,
       has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute,
       has_function_privilege('service_role',p.oid,'EXECUTE') as service_execute
from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
where n.nspname='jojo_qa' or (n.nspname='public' and p.proname like 'qa_%')
order by n.nspname,p.proname;
-- PUBLIC grants: expected no EXECUTE rows with grantee=0.
select p.proname,a.privilege_type,a.grantee
from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
cross join lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
where (n.nspname='jojo_qa' or (n.nspname='public' and p.proname like 'qa_%'))
  and a.grantee=0;
select t.tgname,t.tgenabled,pg_get_triggerdef(t.oid) as definition
from pg_catalog.pg_trigger t where t.tgname like 'qa_%' order by t.tgname;
select count(*) as runs_expected_zero from jojo_qa.runs;
select count(*) as receipts_expected_zero from jojo_qa.receipts;
-- After 04, supplied four media policies: proven, numeric zeros, candidates 1/3,
-- four excluded evidence entries. Unknown expressions remain BLOCKED.
-- Read-only proof only. unprovable is BLOCKED, never convert it to zero.
select public.qa_inspect_lease_policies();
rollback;
