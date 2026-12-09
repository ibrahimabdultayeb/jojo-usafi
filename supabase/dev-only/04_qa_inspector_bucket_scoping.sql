-- BE-14 / UNAPPLIED. DEVELOPMENT ONLY. Upgrade after reviewed 00, 01, 02, 03.
-- Never install in production or include in migrations. Storage policies are read-only.
begin;
select jojo_qa.assert_dev();

-- Refuse missing function or a different installer; CREATE OR REPLACE preserves owner.
do $
begin
  if not exists (select 1 from pg_catalog.pg_proc p
      join pg_catalog.pg_namespace n on n.oid=p.pronamespace
      where n.nspname='public' and p.proname='qa_inspect_lease_policies'
        and p.pronargs=0 and pg_catalog.pg_get_userbyid(p.proowner)=current_user) then
    raise exception 'BLOCKED: inspector.owner-or-installation';
  end if;
end;
$;

create or replace function public.qa_inspect_lease_policies() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  policy record;
  public_count integer := 0;
  write_count integer := 0;
  unprovable boolean := false;
  evidence jsonb := '[]'::jsonb;
  public_applies boolean;
  browser_applies boolean;
  excluded boolean;
  expression text;
  -- Deliberately narrow deparser grammar, not arbitrary SQL evaluation.
  -- Literal bucket names only; no quoting escapes, casts, operators or subqueries
  -- inside the guard. The only accepted tails are the two known permission checks.
  simple_pattern constant text := '^\(bucket_id = (ANY \(ARRAY\[''[A-Za-z0-9_-]+''::text(, ''[A-Za-z0-9_-]+''::text)*\]\)|''[A-Za-z0-9_-]+''::text)\)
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
    select p.polname,p.polcmd,p.polroles,p.polpermissive,c.relname,
      pg_catalog.pg_get_expr(p.polqual,p.polrelid,false) as using_expr,
      pg_catalog.pg_get_expr(p.polwithcheck,p.polrelid,false) as check_expr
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
      -- Do not treat restrictive policies, storage.buckets (id, not bucket_id),
      -- ALL commands or unexpected/missing clause combinations as exclusions.
      excluded := policy.polpermissive and policy.relname='objects' and
        case policy.polcmd
          when 'r' then policy.using_expr is not null and policy.check_expr is null
          when 'a' then policy.using_expr is null and policy.check_expr is not null
          when 'w' then policy.using_expr is not null and policy.check_expr is not null
          when 'd' then policy.using_expr is not null and policy.check_expr is null
          else false
        end;
      foreach expression in array array[policy.using_expr,policy.check_expr] loop
        if expression is not null then
          expression := btrim(regexp_replace(expression,'[[:space:]]+',' ','g'));
          if not (expression ~ simple_pattern or expression ~ conjunction_pattern)
             or exists (select 1 from regexp_matches(expression,
               '''([A-Za-z0-9_-]+)''::text','g') as literal where literal[1]='qa-mutation-leases') then
            excluded := false;
          end if;
        end if;
      end loop;
      if not excluded then unprovable := true; end if;
      evidence := evidence || jsonb_build_array(jsonb_build_object(
        'table',policy.relname,'policy',policy.polname,'command',policy.polcmd,
        'permissive',policy.polpermissive,
        'result',case when excluded then 'excluded' else 'unprovable' end,
        'reason',case when excluded then 'every-clause-has-leading-literal-bucket-guard-excluding-lease'
          else 'unsupported-policy-or-expression-or-lease-bucket-present' end,
        'using',policy.using_expr,'withCheck',policy.check_expr));
    end if;
  end loop;
  return jsonb_build_object(
    'projectRef','dyjhacbbedytcstxxjzl','bucket','qa-mutation-leases',
    'publicPolicies',case when unprovable then to_jsonb('unprovable'::text) else to_jsonb(0) end,
    'browserWritePolicies',case when unprovable then to_jsonb('unprovable'::text) else to_jsonb(0) end,
    'status',case when unprovable then 'unprovable' else 'proven' end,
    'candidatePublicPolicies',public_count,'candidateBrowserWritePolicies',write_count,
    'evidence',evidence);
end;
$$;
revoke all on function public.qa_inspect_lease_policies() from public, anon, authenticated;
grant execute on function public.qa_inspect_lease_policies() to service_role;
commit;
;
  conjunction_pattern constant text := '^\(\(bucket_id = (ANY \(ARRAY\[''[A-Za-z0-9_-]+''::text(, ''[A-Za-z0-9_-]+''::text)*\]\)|''[A-Za-z0-9_-]+''::text)\) AND \( SELECT (public\.)?(jojo_manages_catalogue|jojo_is_owner)\(\) AS (jojo_manages_catalogue|jojo_is_owner)\)\)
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
;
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
