-- ANALYTICS S12 (plan F10, DQ6): delivery success by zone and reason.
--
-- One row per Monday week touching [p_from, p_to], Dar es Salaam days, counted
-- from the trading start exactly as jojo_progress_weeks counts it:
--   attempts     every dispatch (state_changed -> out_for_delivery), on its own day
--   retries      dispatches after an order's first
--   failed       every delivery_failed event: a retried order counts EACH failed attempt
--   notReturned  failed attempts whose items did not come back (payload items_returned = false)
--   sent         orders first sent out that week (S2's "dispatched")
--   firstTime    of those, completed and paid with no failed attempt ever (S2's rule)
-- Reasons come from free English text (DQ6): known picklist texts map to codes,
-- everything else to 'other'. A zone's first-time rate is returned only with 20
-- or more orders sent that week; below that the caller gets counts only.
-- No money of any kind, for any role. Demo orders never count.
begin;

-- The picklist in src/lib/admin/model.ts (DELIVERY_FAILURE_REASONS). The stored
-- text is "Delivery failed: <reason>", and "Other" may carry a note ("Other: …").
create function jojo_private.delivery_reason(p_summary text)
returns text language sql immutable set search_path = '' as $$
  select case lower(btrim(split_part(
      regexp_replace(coalesce(p_summary, ''), '^\s*Delivery failed:\s*', '', 'i'), ': ', 1)))
    when 'nobody at the address' then 'nobody'
    when 'customer postponed' then 'postponed'
    when 'wrong or unclear address' then 'address'
    when 'customer refused the order' then 'refused'
    else 'other' end
$$;
revoke all on function jojo_private.delivery_reason(text) from public, anon, authenticated, service_role;

create function public.jojo_delivery_performance(p_from date, p_to date)
returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  staff public.admin_role := public.jojo_admin_role();
  zone_name constant text := 'Africa/Dar_es_Salaam';
  as_of constant timestamptz := now();
  first_week date;
  last_week date;
  trade date;
begin
  if staff is null then raise insufficient_privilege using message = 'Active staff required'; end if;
  if p_from is null or p_to is null or p_to < p_from then
    raise invalid_parameter_value using message = 'Invalid period';
  end if;
  first_week := date_trunc('week', p_from::timestamp)::date;
  last_week := date_trunc('week', p_to::timestamp)::date;
  if last_week - first_week > 7 * 103 then
    raise invalid_parameter_value using message = 'At most 104 weeks';
  end if;

  -- The same trading start as jojo_progress_weeks.
  select coalesce(s.trading_since, (
    select (min(o.completed_at) at time zone zone_name)::date from public.orders o
    where o.channel <> 'demo' and o.state = 'completed' and o.payment_status = 'paid'
  )) into strict trade from public.progress_settings s;

  return query
  with weeks as (
    -- Before any trading start nothing counts (lo is null), as in S2.
    select w::date as d,
      least(as_of, (w::date + 7)::timestamp at time zone zone_name) as hi,
      case when trade is not null then greatest(w::date, trade)::timestamp at time zone zone_name end as lo
    from generate_series(first_week::timestamp, last_week::timestamp, interval '7 days') w
  ), real_orders as materialized (
    -- Zones are keyed by text so an order without a zone ('') still joins.
    select o.id, coalesce(o.delivery_zone_id::text, '') as zone, o.state, o.payment_status,
      o.dispatched_at, o.completed_at
    from public.orders o where o.channel <> 'demo'
  ), names as (
    -- The zone's name from the latest order snapshot, as staff saw it.
    select o.delivery_zone_id::text as zone,
      (array_agg(o.delivery_zone_name order by o.placed_at desc, o.id desc))[1] as name
    from public.orders o where o.channel <> 'demo' and o.delivery_zone_id is not null
    group by 1
  ), sends as materialized (
    select e.order_id, o.zone, e.occurred_at,
      row_number() over (partition by e.order_id order by e.occurred_at, e.id) as attempt
    from public.order_events e join real_orders o on o.id = e.order_id
    where e.kind = 'state_changed' and e.to_state = 'out_for_delivery'
  ), failures as materialized (
    select e.order_id, o.zone, e.occurred_at, jojo_private.delivery_reason(e.summary) as reason,
      (e.payload ->> 'items_returned') = 'false' as lost
    from public.order_events e join real_orders o on o.id = e.order_id
    where e.kind = 'delivery_failed'
  ), firsts as (
    select s.order_id, s.zone, s.occurred_at,
      o.state = 'completed' and o.payment_status = 'paid'
        and not exists (select 1 from failures f where f.order_id = s.order_id) as first_time
    from sends s join real_orders o on o.id = s.order_id where s.attempt = 1
  ), trips as (
    select o.zone, o.completed_at, extract(epoch from o.completed_at - o.dispatched_at) / 60 as minutes
    from real_orders o
    where o.state = 'completed' and o.payment_status = 'paid' and o.completed_at < as_of
      and o.dispatched_at is not null and o.completed_at >= o.dispatched_at
  ), facts as (
    -- One row per zone, week and kind of thing that happened.
    select w.d, s.zone, 1 as attempts, (s.attempt > 1)::int as retries,
      0 as failed, 0 as lost, 0 as sent, 0 as first_time, null::text as reason
    from weeks w join sends s on s.occurred_at >= w.lo and s.occurred_at < w.hi
    union all
    select w.d, f.zone, 0, 0, 1, f.lost::int, 0, 0, f.reason
    from weeks w join failures f on f.occurred_at >= w.lo and f.occurred_at < w.hi
    union all
    select w.d, f.zone, 0, 0, 0, 0, 1, f.first_time::int, null
    from weeks w join firsts f on f.occurred_at >= w.lo and f.occurred_at < w.hi
  ), zone_reasons as (
    select d, zone, jsonb_object_agg(reason, n order by reason) as reasons
    from (select d, zone, reason, count(*) as n from facts where failed = 1 group by 1, 2, 3) r
    group by 1, 2
  ), zone_trips as (
    select w.d, t.zone, count(*) as n,
      percentile_cont(0.5) within group (order by t.minutes) as minutes
    from weeks w join trips t on t.completed_at >= w.lo and t.completed_at < w.hi
    group by 1, 2
  ), zones as (
    select coalesce(f.d, t.d) as d, coalesce(f.zone, t.zone) as zone,
      coalesce(f.sent, 0) as sent, coalesce(f.first_time, 0) as first_time,
      coalesce(f.attempts, 0) as attempts, coalesce(f.retries, 0) as retries,
      coalesce(f.failed, 0) as failed, coalesce(f.lost, 0) as lost,
      coalesce(t.n, 0) as trips, t.minutes
    from (
      select d, zone, sum(sent) as sent, sum(first_time) as first_time, sum(attempts) as attempts,
        sum(retries) as retries, sum(failed) as failed, sum(lost) as lost
      from facts group by 1, 2
    ) f full join zone_trips t on t.d = f.d and t.zone = f.zone
  ), totals as (
    select d, sum(sent) as sent, sum(first_time) as first_time, sum(attempts) as attempts,
      sum(retries) as retries, sum(failed) as failed, sum(lost) as lost
    from zones group by 1
  ), reasons as (
    select d, reason, sum(failed) as failed, sum(lost) as lost
    from facts where failed = 1 group by 1, 2
  )
  select jsonb_build_object(
    'start', w.d, 'end', w.d + 7,
    'sent', coalesce(t.sent, 0), 'firstTime', coalesce(t.first_time, 0),
    'attempts', coalesce(t.attempts, 0), 'retries', coalesce(t.retries, 0),
    'failed', coalesce(t.failed, 0), 'notReturned', coalesce(t.lost, 0),
    'reasons', (
      select jsonb_agg(jsonb_build_object('reason', k.code,
          'failed', coalesce(r.failed, 0), 'notReturned', coalesce(r.lost, 0)) order by k.position)
      from (values ('nobody', 1), ('postponed', 2), ('address', 3), ('refused', 4), ('other', 5)) k(code, position)
      left join reasons r on r.d = w.d and r.reason = k.code
    ),
    'zones', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', nullif(z.zone, ''), 'name', n.name,
          'sent', z.sent, 'firstTime', z.first_time,
          -- F10: a rate only with 20 or more orders sent; below that, counts only.
          'rate', case when z.sent >= 20 then round(z.first_time::numeric / z.sent, 6) end,
          'attempts', z.attempts, 'retries', z.retries, 'failed', z.failed, 'notReturned', z.lost,
          'trips', z.trips, 'tripMinutes', round(z.minutes::numeric, 1),
          'reasons', coalesce(zr.reasons, '{}'::jsonb))
        order by z.sent desc, z.attempts desc, n.name nulls last, z.zone)
      from zones z
      left join names n on n.zone = z.zone
      left join zone_reasons zr on zr.d = z.d and zr.zone = z.zone
      where z.d = w.d
    ), '[]'::jsonb)
  )
  from weeks w left join totals t on t.d = w.d
  order by w.d;
end;
$$;

revoke all on function public.jojo_delivery_performance(date, date) from public, anon, authenticated, service_role;
grant execute on function public.jojo_delivery_performance(date, date) to authenticated;
notify pgrst, 'reload schema';
commit;
