-- BE-09 / UNAPPLIED. DEVELOPMENT ONLY. Requires reviewed 01 installation.
begin;
select jojo_qa.assert_dev();

create function public.qa_inspect_lease_policies() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  policy record;
  public_count integer := 0;
  write_count integer := 0;
  unprovable boolean := false;
  evidence jsonb := '[]'::jsonb;
  public_applies boolean;
  browser_applies boolean;
begin
  perform jojo_qa.assert_dev();
  -- RLS disabled, browser bypass/ownership or missing tables cannot be a zero proof.
  if (select count(*) from pg_catalog.pg_class c
      join pg_catalog.pg_namespace n on n.oid=c.relnamespace
      where n.nspname='storage' and c.relname in ('objects','buckets')
        and c.relrowsecurity and c.relkind='r') <> 2
     or exists (select 1 from pg_catalog.pg_roles
       where rolname in ('anon','authenticated') and (rolsuper or rolbypassrls))
     or exists (select 1 from pg_catalog.pg_class c
       join pg_catalog.pg_namespace n on n.oid=c.relnamespace
       where n.nspname='storage' and c.relname in ('objects','buckets')
         and (pg_has_role('anon',c.relowner,'USAGE')
           or pg_has_role('authenticated',c.relowner,'USAGE'))) then
    unprovable := true;
  end if;
  for policy in
    select p.polname,p.polcmd,p.polroles,c.relname
    from pg_catalog.pg_policy p
    join pg_catalog.pg_class c on c.oid=p.polrelid
    join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    where n.nspname='storage' and c.relname in ('objects','buckets')
    order by c.relname,p.polname
  loop
    public_applies := 0::oid = any(policy.polroles)
      or exists (select 1 from unnest(policy.polroles) role_id
        where role_id <> 0 and pg_has_role('anon',role_id,'USAGE'));
    browser_applies := public_applies
      or exists (select 1 from unnest(policy.polroles) role_id
        where role_id <> 0 and pg_has_role('authenticated',role_id,'USAGE'));
    if public_applies then public_count := public_count + 1; end if;
    if browser_applies and policy.polcmd in ('*','a','w','d') then
      write_count := write_count + 1;
    end if;
    if public_applies or (browser_applies and policy.polcmd in ('*','a','w','d')) then
      -- Deliberately no bucket substring filter or expression evaluation.
      -- Even a policy that appears limited to another bucket is unprovable here.
      unprovable := true;
      evidence := evidence || jsonb_build_array(jsonb_build_object(
        'table',policy.relname,'policy',policy.polname,'command',policy.polcmd));
    end if;
  end loop;
  return jsonb_build_object(
    'projectRef','dyjhacbbedytcstxxjzl','bucket','qa-mutation-leases',
    'publicPolicies',case when unprovable then to_jsonb('unprovable'::text) else to_jsonb(public_count) end,
    'browserWritePolicies',case when unprovable then to_jsonb('unprovable'::text) else to_jsonb(write_count) end,
    'status',case when unprovable then 'unprovable' else 'proven' end,
    'candidatePublicPolicies',public_count,'candidateBrowserWritePolicies',write_count,
    'evidence',evidence);
end;
$$;
revoke all on function public.qa_inspect_lease_policies() from public, anon, authenticated;
grant execute on function public.qa_inspect_lease_policies() to service_role;
commit;
