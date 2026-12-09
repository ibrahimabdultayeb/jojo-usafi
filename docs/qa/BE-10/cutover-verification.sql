-- AUTHORED ONLY / UNRUN. Lead's read-only post-cutover catalog assertion.
-- Use only the verified target under the authorized runtime verification workflow.
-- Replaces scenario 10's obsolete RPC call; no order/fixture is created here.
begin read only;
do $$
begin
  if exists (
    select 1 from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname ~ '^jojo_place_order$'
  ) then
    raise exception 'BLOCKED: public legacy placement function still exists';
  end if;
  if to_regprocedure('public.jojo_place_order_attempt(uuid,jsonb)') is null then
    raise exception 'FAIL: keyed placement function absent';
  end if;
end;
$$;
rollback;
-- This proves catalog absence, not PostgREST cache freshness or keyed runtime
-- behavior. Lead must separately verify those after schema-cache refresh.
