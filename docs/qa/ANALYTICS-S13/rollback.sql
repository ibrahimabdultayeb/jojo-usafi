-- Rehearsal on the disposable S13 stack only. Restore S2, S5 and S9 before
-- removing helpers. ROLLBACK preserves the timetable and the Activity Log.
begin;
create or replace function jojo_private.progress_rows(p_count integer, p_step integer)
returns setof jsonb language plpgsql stable set search_path = '' as $$
declare
  staff public.admin_role := public.jojo_admin_role();
  finance boolean := staff in ('owner','manager');
  zone_name constant text := 'Africa/Dar_es_Salaam';
  as_of constant timestamptz := now();
  retained constant timestamptz := as_of - interval '13 months';
  anchor date := (as_of at time zone zone_name)::date;
  trade date;
  clean date;
  tracked timestamptz;
  demos boolean;
begin
  if staff is null then raise insufficient_privilege using message = 'Active staff required'; end if;
  if p_count is null or p_count < 1 or p_count > (case when p_step=7 then 104 else 730 end)
    then raise invalid_parameter_value using message = 'Invalid period count'; end if;
  if p_step=7 then anchor := date_trunc('week',anchor::timestamp)::date; end if;

  select coalesce(s.trading_since, (
    select (min(o.completed_at) at time zone zone_name)::date from public.orders o
    where o.channel <> 'demo' and o.state='completed' and o.payment_status='paid'
  )), s.web_counts_from into strict trade, clean from public.progress_settings s;
  select started into tracked from jojo_private.web_coverage;
  select exists(select 1 from public.orders where channel='demo') into demos;

  return query
  with periods as (
    select anchor - i*p_step as d from generate_series(0,p_count-1) i
  ), bounds as (
    select d, d::timestamp at time zone zone_name as lo,
      (d+p_step)::timestamp at time zone zone_name as ending,
      least(as_of,(d+p_step)::timestamp at time zone zone_name) as hi,
      greatest(d,trade)::timestamp at time zone zone_name as sale_lo,
      greatest(greatest(d,clean)::timestamp at time zone zone_name,tracked,retained) as web_lo
    from periods
  ), windows as (
    select b.*, x.exclusions,
      coalesce((select sum(upper(r)-lower(r)) from unnest(x.spans) r), interval '0') as erased
    from bounds b cross join lateral (
      select jsonb_agg(jsonb_build_object('startsAt',e.starts_at,'endsAt',e.ends_at)
               order by e.starts_at,e.ends_at) as exclusions,
        range_agg(tstzrange(e.starts_at,e.ends_at) *
          tstzrange(least(b.web_lo,b.hi),b.hi)) as spans
      from jojo_private.web_exclusions e where e.starts_at < b.hi and e.ends_at > b.lo
    ) x
  ), coverage as (
    select w.*,
      case when trade is null or sale_lo >= hi then 'notTrading'
           when sale_lo > lo or ending > as_of then 'partial' else 'covered' end as trading_state,
      case when clean is null or tracked is null or clean >= d+p_step or tracked >= ending then 'untracked'
           when retained >= ending then 'expired'
           when web_lo >= hi or erased >= hi-web_lo then 'untracked'
           when web_lo > lo or ending > as_of or erased > interval '3 hours' then 'partial'
           else 'covered' end as web_state
    from windows w
  ), real_orders as not materialized (
    select * from public.orders where channel <> 'demo'
  ), completed as (
    select id,completed_at,placed_at,subtotal_tzs,discount_tzs,
      row_number() over (partition by customer_phone_e164 order by completed_at,id) as purchase
    from real_orders where state='completed' and payment_status='paid' and completed_at < as_of
  ), sales as (
    select b.d, count(*) as n, sum(c.subtotal_tzs-c.discount_tzs) as amount,
      count(*) filter (where purchase=1) as buyers,
      percentile_cont(0.5) within group (order by extract(epoch from c.completed_at-c.placed_at)/60)
        filter (where c.completed_at>=c.placed_at) as minutes,
      count(*) filter (where c.completed_at>=c.placed_at) as timed
    from coverage b join completed c on c.completed_at>=b.sale_lo and c.completed_at<b.hi
    group by b.d
  ), placements as (
    select b.d, count(*) as n, count(*) filter (where o.state='cancelled') as cancelled
    from coverage b join real_orders o on o.placed_at>=b.sale_lo and o.placed_at<b.hi group by b.d
  ), receipts as (
    select b.d,sum(o.total_tzs) as revenue, count(*) as n
    from coverage b join real_orders o on o.paid_at>=b.sale_lo and o.paid_at<b.hi
    where finance and o.payment_status='paid' and o.state<>'cancelled' group by b.d
  ), issues as (
    select b.d,count(*) as n from coverage b join public.order_issues i
      on i.created_at>=b.sale_lo and i.created_at<b.hi join real_orders o on o.id=i.order_id
    group by b.d
  ), dispatches as (
    select order_id,min(occurred_at) filter (where kind='state_changed') as first_sent,
      bool_or(kind='delivery_failed') as failed
    from public.order_events
    where (kind='state_changed' and to_state='out_for_delivery') or kind='delivery_failed'
    group by order_id
  ), delivery as (
    select b.d,count(*) as n,
      count(*) filter(where o.state='completed' and o.payment_status='paid' and not e.failed) as first_time
    from coverage b join dispatches e on e.first_sent>=b.sale_lo and e.first_sent<b.hi
      join real_orders o on o.id=e.order_id group by b.d
  ), confirmations as (
    -- D6 provisional opening hours, until the F11 setting exists.
    select placed_at,extract(epoch from confirmed_at-placed_at)/60 as minutes
    from real_orders where confirmed_at>=placed_at and confirmed_at<=as_of
      and extract(isodow from placed_at at time zone zone_name) <= 6
      and (placed_at at time zone zone_name)::time >= time '08:00'
      and (placed_at at time zone zone_name)::time < time '18:00'
  ), timings as (
    select b.d,count(*) as n,percentile_cont(0.5) within group(order by c.minutes) as minutes
    from coverage b join confirmations c on c.placed_at>=b.sale_lo and c.placed_at<b.hi group by b.d
  ), wide as (
    -- S1 cannot pool medians. Supply the actual preceding four weeks including this one.
    select b.d,
      (select jsonb_build_object('n',count(*),'minutes',percentile_cont(0.5) within group(order by c.minutes))
       from confirmations c where c.placed_at>=b.lo-interval '21 days' and c.placed_at<b.hi) as confirm_time,
      (select jsonb_build_object('n',count(*),'minutes',percentile_cont(0.5) within group
        (order by extract(epoch from c.completed_at-c.placed_at)/60))
       from completed c where c.completed_at>=b.lo-interval '21 days' and c.completed_at<b.hi
         and c.completed_at>=c.placed_at) as delivery_time
    from coverage b where p_step=7 and b.trading_state='covered'
      and trade<=b.d-21
  ), -- The dashboard view has no order ID. Apply its cumulative discount
  -- allocation to eligible lines here, so a simultaneous demo cannot leak in.
  lines as (
    select c.completed_at,i.product_id,i.quantity,i.line_total_tzs as amount,
      i.quantity::bigint*i.unit_cost_tzs as cost,
      c.discount_tzs::numeric/nullif(c.subtotal_tzs,0) as rate,
      sum(i.line_total_tzs) over (partition by c.id order by i.position,i.id) as running
    from completed c join public.order_items i on i.order_id=c.id
    where c.completed_at >= (select min(sale_lo) from coverage) - interval '28 days'
  ), costs as (
    select b.d, sum(l.cost) as cost,
      sum(l.amount-coalesce(round(l.rate*l.running)-round(l.rate*(l.running-l.amount)),0)) as known
    from coverage b join lines l on l.completed_at>=b.sale_lo and l.completed_at<b.hi
    where finance and l.cost is not null group by b.d
  ), leaders as (
    select b.d, top_sku.product_id from coverage b cross join lateral (
      select l.product_id from lines l
      where l.completed_at>=b.hi-interval '28 days' and l.completed_at<b.hi and l.product_id is not null
      group by l.product_id order by sum(l.quantity) desc,l.product_id limit 20
    ) top_sku where b.trading_state<>'notTrading'
  ), movements as (
    -- Rebuild available stock, subtracting any demo's contribution to balances.
    select m.product_id,m.occurred_at,
      lead(m.occurred_at,1,as_of) over timeline as until_at,
      m.on_hand_after-m.reserved_after-coalesce(sum(m.on_hand_delta-m.reserved_delta)
        filter(where o.channel='demo') over timeline,0) as available
    from public.inventory_movements m left join public.orders o on o.id=m.order_id
    where m.product_id in (select product_id from leaders) and m.location_code='main'
      and m.occurred_at<as_of
    window timeline as (partition by m.product_id order by m.occurred_at,m.created_at,m.id)
  ), stock as (
    select b.d,count(distinct (l.product_id,n)) as dry_days
    from coverage b join leaders l using(d) join movements m on m.product_id=l.product_id
      and m.occurred_at<b.hi and m.until_at>b.sale_lo and m.available<=0 and m.until_at>m.occurred_at
    cross join generate_series(0,p_step-1) n
    where greatest(m.occurred_at,b.sale_lo)<((b.d+n+1)::timestamp at time zone zone_name)
      and least(m.until_at,b.hi)>((b.d+n)::timestamp at time zone zone_name)
    group by b.d
  ), events as (
    select b.d, (e.occurred_at at time zone zone_name)::date as day,
      e.session_id,e.event,e.search_results
    from coverage b join public.web_events e on e.occurred_at>=b.web_lo and e.occurred_at<b.hi
    where b.web_state in ('covered','partial')
      and not exists (select from jojo_private.web_exclusions x
        where x.starts_at<=e.occurred_at and x.ends_at>e.occurred_at)
      and not exists (select from public.orders o where o.id=e.order_id and o.channel='demo')
  ), sessions as (
    select d, session_id, bool_or(event='order_placed') as ordered,
      bool_or(event='product_view') as viewed, bool_or(event='cart_add') as added,
      bool_or(event='checkout_start') as checkout,
      count(search_results) as searches, count(*) filter(where search_results=0) as misses
    from events group by d,session_id
  ), website as (
    select d,count(*) as visits,count(*) filter(where ordered) as converted,
      count(*) filter(where viewed) as viewers, count(*) filter(where viewed and added) as adds,
      count(*) filter(where checkout) as checkouts, count(*) filter(where checkout and ordered) as finished,
      sum(searches) as searches,sum(misses) as misses
    from sessions group by d
  ), daily as (
    -- Only day-level evidence can flag a missing Tuesday inside a busy week.
    select day,count(distinct session_id) as visits from events group by day
  ), arrivals as (
    select (o.placed_at at time zone zone_name)::date as day,count(*) as arrivals_count
    from real_orders o where o.placed_at>=(select min(web_lo) from coverage) and o.placed_at<as_of
      and o.channel='storefront' and not exists (select from jojo_private.web_exclusions x
        where x.starts_at<=o.placed_at and x.ends_at>o.placed_at)
    group by 1
  ), evidence as (
    select b.d,jsonb_agg(jsonb_build_object('day',b.d+n,'visits',coalesce(v.visits,0),
      'storefrontOrders',coalesce(a.arrivals_count,0)) order by n) as days
    from coverage b cross join generate_series(0,p_step-1) n
    left join daily v on v.day=b.d+n left join arrivals a on a.day=b.d+n
    where b.web_state in ('covered','partial') and (b.d+n)::timestamp at time zone zone_name >= b.web_lo
      and (b.d+n+1)::timestamp at time zone zone_name <= b.hi
      and not exists (select from jojo_private.web_exclusions x
        where x.starts_at < (b.d+n+1)::timestamp at time zone zone_name
          and x.ends_at > (b.d+n)::timestamp at time zone zone_name)
    group by b.d
  )
  select jsonb_build_object(
    'start',b.d,'end',b.d+p_step,'hasDemoOrders',demos,
    'settings',jsonb_build_object('now',as_of,'tradingSince',trade,'webCountsFrom',clean,
      'trackingSince',tracked,'retainedFrom',retained,'exclusions',coalesce(b.exclusions,'[]'::jsonb)),
    'webCoverage',b.web_state,'tradingCoverage',b.trading_state,
    'web',case when b.web_state in ('covered','partial') then jsonb_build_object(
      'visits',coalesce(w.visits,0),'converted',coalesce(w.converted,0),
      'viewers',coalesce(w.viewers,0),'adds',coalesce(w.adds,0),
      'checkouts',coalesce(w.checkouts,0),'finished',coalesce(w.finished,0),
      'searches',coalesce(w.searches,0),'misses',coalesce(w.misses,0),
      'days',coalesce(ev.days,'[]'::jsonb)) end,
    'trading',case when b.trading_state<>'notTrading' then jsonb_build_object(
      'placed',coalesce(p.n,0),'cancelled',coalesce(p.cancelled,0),
      'completed',coalesce(s.n,0),'newBuyers',coalesce(s.buyers,0),
      'confirmed',coalesce(t.n,0),'confirmMinutes',t.minutes,
      'timed',coalesce(s.timed,0),'deliveryMinutes',s.minutes,
      'dispatched',coalesce(y.n,0),'firstTime',coalesce(y.first_time,0),
      'issues',coalesce(i.n,0),'stockOutDays',coalesce(st.dry_days,0),
      'fourWeeks',case when m.d is not null then jsonb_build_object(
        'confirm',m.confirm_time,'delivery',m.delivery_time) end) end
  ) || case when finance then jsonb_build_object('money',
    case when b.trading_state<>'notTrading' then jsonb_build_object(
      'productSales',coalesce(s.amount,0),'revenue',coalesce(r.revenue,0),'payments',coalesce(r.n,0),
      'averageOrder',round(s.amount/nullif(s.n,0)),
      'costCoverage',coalesce(c.known,0)/nullif(s.amount,0),
      'grossProfit',case when s.amount>0 and c.known>=0.8*s.amount then c.known-c.cost end
    ) end) else '{}'::jsonb end
  from coverage b left join sales s using(d) left join placements p using(d)
  left join receipts r using(d) left join issues i using(d) left join delivery y using(d)
  left join timings t using(d) left join wide m using(d) left join costs c using(d)
  left join stock st using(d) left join website w using(d) left join evidence ev using(d)
  order by b.d;
end;
$$;

create or replace function public.jojo_progress_goals()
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

create or replace function jojo_private.alert_overdue(placed timestamptz, as_of timestamptz)
returns boolean language sql immutable strict set search_path = '' as $$
  with clock as (
    select placed at time zone 'Africa/Dar_es_Salaam' as first_at,
           as_of at time zone 'Africa/Dar_es_Salaam' as last_at
  )
  select coalesce(sum(greatest(interval '0',
    least(last_at, (last_at::date-i)+time '18:00') -
    greatest(first_at, (last_at::date-i)+time '08:00'))),interval '0') > interval '60 minutes'
  from clock cross join generate_series(0,3) i
  where extract(isodow from last_at::date-i) <= 6;
$$;
drop function public.jojo_order_speed(date),public.jojo_set_opening_hours(jsonb,timestamptz);
drop trigger opening_hours_audit on public.shop_settings;
drop function jojo_private.record_opening_hours(),jojo_private.open_at(timestamptz,jsonb),
  jojo_private.first_open_hour(timestamptz,jsonb,boolean);
alter table public.shop_settings drop column opening_hours;
do $$ begin
  if to_regprocedure('public.jojo_order_speed(date)') is not null
    or exists(select from information_schema.columns where table_schema='public' and table_name='shop_settings'
      and column_name='opening_hours') then raise exception 'S13 still installed'; end if;
  perform jojo_private.alert_overdue(now()-interval '1 hour',now());
  perform set_config('request.jwt.claim.sub',auth_user_id::text,true)
    from public.admin_profiles where active and role='owner' limit 1;
  if found then
    perform public.jojo_progress_weeks(2);
    perform public.jojo_progress_days(2);
    perform public.jojo_progress_goals();
  end if;
end $$;
rollback;
