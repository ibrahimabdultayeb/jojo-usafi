-- S9. A goal repeats until replaced for the same metric and cadence.
-- Its effective end is the next start, or the next revision at the same start.
begin;
create table public.progress_goals (
  id uuid primary key default gen_random_uuid(),
  metric text not null check (metric in ('completedOrders','timeToConfirm','productSales',
    'newBuyers','conversion','firstTimeDelivery')),
  period text not null check (period in ('week','month')),
  starts_on date not null check (isfinite(starts_on)
    and starts_on = date_trunc(period,starts_on::timestamp)::date),
  -- Whole orders, buyers, shillings or minutes. Rates use basis points.
  target integer not null check (target > 0 and
    (metric not in ('conversion','firstTimeDelivery') or target <= 10000)),
  set_by uuid not null default public.jojo_admin_id() references public.admin_profiles(id),
  created_at timestamptz not null default clock_timestamp()
);
create index progress_goals_versions on public.progress_goals
  (metric,period,starts_on desc,created_at desc,id desc);

alter table public.progress_goals enable row level security;
revoke all on public.progress_goals from public, anon, authenticated, service_role;
grant select, insert (metric, period, starts_on, target) on public.progress_goals to authenticated;
create policy goals_owner_history on public.progress_goals for select to authenticated
  using ((select public.jojo_admin_role()) = 'owner');
create policy goals_owner_insert on public.progress_goals for insert to authenticated
  with check ((select public.jojo_admin_role()) = 'owner'
    and set_by = (select public.jojo_admin_id())
    and starts_on >= date_trunc(period,now() at time zone 'Africa/Dar_es_Salaam')::date);

create trigger progress_goals_append_only before update or delete on public.progress_goals
  for each row execute function public.jojo_forbid_mutation();

-- Column grants protect the actor and timestamps. Audit even a direct REST
-- insert in the same transaction. An exact retry creates no extra revision.
create function jojo_private.record_goal() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  actor public.admin_profiles;
  prior public.progress_goals;
  amount text := case when new.metric='productSales' then 'target_tzs'
    when new.metric in ('conversion','firstTimeDelivery') then 'target_percent' else 'target' end;
  scale_by integer := case when amount='target_percent' then 100 else 1 end;
begin
  select * into actor from public.admin_profiles
    where auth_user_id=auth.uid() and active and role='owner';
  if not found or new.set_by is distinct from actor.id then
    raise insufficient_privilege using message='Owner required';
  end if;
  perform pg_advisory_xact_lock(hashtext('progress_goals'),hashtext(new.metric || '/' || new.period));
  select * into prior from public.progress_goals
    where metric=new.metric and period=new.period and starts_on<=new.starts_on
    order by starts_on desc,created_at desc,id desc limit 1;
  if prior.starts_on=new.starts_on and prior.target=new.target then return null; end if;
  new.created_at := greatest(clock_timestamp(),prior.created_at + interval '1 microsecond');
  insert into public.audit_events (action,entity_table,entity_id,entity_key,actor_type,
    actor_admin_id,actor_label,source,changed_fields,before_data,after_data)
  values ('goal.set','progress_goals',new.id,new.metric || '/' || new.period,'staff',
    actor.id,actor.full_name,'admin',
    case when prior.starts_on=new.starts_on then array[amount] else array[amount,'starts_on'] end,
    jsonb_build_object(amount,1.0*prior.target/scale_by,'starts_on',prior.starts_on),
    jsonb_build_object(amount,1.0*new.target/scale_by,'starts_on',new.starts_on));
  return new;
end;
$$;
revoke all on function jojo_private.record_goal() from public,anon,authenticated,service_role;
create trigger progress_goals_record before insert on public.progress_goals
  for each row execute function jojo_private.record_goal();

create function public.jojo_progress_goals()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  staff public.admin_role := public.jojo_admin_role();
  zone_name constant text := 'Africa/Dar_es_Salaam';
  today constant date := (now() at time zone zone_name)::date;
  goals jsonb;
  months jsonb := '[]'::jsonb;
begin
  if staff is null then raise insufficient_privilege using message='Active staff required'; end if;
  -- Keep only the latest effective revision plus the latest revision for
  -- each scheduled start. Raw history and staff identities stay private.
  select coalesce(jsonb_agg(jsonb_build_object('metric',metric,'period',period,
    'startsOn',starts_on,'target',target) order by starts_on,metric,period),'[]'::jsonb)
  into goals from (
    select distinct on (metric,period,greatest(starts_on,today)) *
    from public.progress_goals
    where metric<>'productSales' or staff in ('owner','manager')
    order by metric,period,greatest(starts_on,today),starts_on desc,created_at desc,id desc
  ) latest;

  -- Daily S2 totals are additive except for distinct sessions and medians.
  -- Compute those from the underlying events, using S2's opening hours
  -- and exclusions. Coverage is checked against S2 again before display.
  if staff='owner' or exists (select 1 from jsonb_array_elements(goals) g
      where g->>'period'='month' and g->>'metric' in ('timeToConfirm','conversion')) then
    with bounds as (
      select d::date as first_day, d at time zone zone_name as lo,
        least((d+interval '1 month') at time zone zone_name,now()) as hi
      from generate_series(date_trunc('month',today::timestamp)
        - case when staff='owner' then interval '3 months' else interval '0 months' end,
        date_trunc('month',today::timestamp),interval '1 month') d
    )
    select jsonb_agg(jsonb_build_object('start',first_day,'confirm',c.minutes,'confirmed',c.n,
      'visits',w.n,'converted',w.hits) order by first_day)
    into months from bounds b cross join public.progress_settings s
    cross join lateral (
      select count(*) n,percentile_cont(0.5) within group
        (order by extract(epoch from confirmed_at-placed_at)/60) minutes
      from public.orders where channel<>'demo' and placed_at>=b.lo and placed_at<b.hi
        and confirmed_at>=placed_at and confirmed_at<=now()
        and extract(isodow from placed_at at time zone zone_name)<=6
        and (placed_at at time zone zone_name)::time>=time '08:00'
        and (placed_at at time zone zone_name)::time<time '18:00'
        and (s.trading_since is null or b.first_day>=s.trading_since)
    ) c cross join lateral (
      select count(distinct e.session_id) n,
        count(distinct e.session_id) filter(where e.event='order_placed') hits
      from public.web_events e where e.occurred_at>=b.lo and e.occurred_at<b.hi
        and s.web_counts_from<=b.first_day
        and (select started from jojo_private.web_coverage)<=b.lo
        and not exists(select from jojo_private.web_exclusions x
          where x.starts_at<=e.occurred_at and x.ends_at>e.occurred_at)
        and not exists(select from public.orders o where o.id=e.order_id and o.channel='demo')
    ) w;
  end if;
  return jsonb_build_object('today',today,'goals',goals,'months',months);
end;
$$;
revoke all on function public.jojo_progress_goals() from public,anon,authenticated,service_role;
grant execute on function public.jojo_progress_goals() to authenticated;
notify pgrst,'reload schema';
commit;
