-- S5 / F3. No persisted alert rows. Helpers run only inside the staff RPC.
begin;

-- S1 holidays.ts: the fixed dates and the two Easter offsets. No moon
-- dates are confirmed yet. Keep this calendar in sync when they are.
create function jojo_private.alert_holiday(d date)
returns boolean language plpgsql immutable strict set search_path = '' as $$
declare
  y int := extract(year from d);
  a int := y%19; b int := y/100; c int := y%100;
  h int := (19*a+b-b/4-(b-(b+8)/25+1)/3+15)%30;
  l int := (32+2*(b%4)+2*(c/4)-h-c%4)%7;
  n int := h+l-7*((a+11*h+22*l)/451)+114;
  easter date := make_date(y,n/31,n%31+1);
begin
  return extract(month from d)*100+extract(day from d) in
    (101,112,407,426,501,707,808,1014,1209,1225,1226)
    or d in (easter-2,easter+1);
end;
$$;

-- S2 supplies only complete days outside exclusions. Walk forward like
-- progress.ts: a gap is never evidence for a later typical weekday.
create function jojo_private.alert_gaps()
returns date[] language plpgsql stable set search_path = '' as $$
declare
  r record;
  history jsonb := '[]';
  gaps date[] := '{}';
  typical float8;
begin
  for r in
    select (day->>'day')::date d, (day->>'visits')::int visits,
      (day->>'storefrontOrders')::int arrivals
    from jojo_private.progress_rows(13,7) w
    cross join lateral jsonb_array_elements(w->'web'->'days') day
    order by 1
  loop
    if r.visits = 0 then
      with recent as (
        select visits, jojo_private.alert_holiday(d) holiday
        from jsonb_to_recordset(history) as v(d date, visits int)
        where (r.d - d)%7 = 0 order by d desc limit 4
      ), sample as (
        select * from recent where not holiday or (select count(*) from recent where not holiday)<2
      )
      select percentile_cont(0.5) within group(order by visits)
        into typical from sample having count(*) >= 2;
      if r.arrivals > 0 or typical >= 20 then
        gaps := array_append(gaps,r.d);
        continue;
      end if;
    end if;
    history := history || jsonb_build_array(jsonb_build_object('d',r.d,'visits',r.visits));
  end loop;
  return gaps;
end;
$$;

-- Cap the lookback: even across Sunday, three prior days contain at least
-- one full opening day. Count actual elapsed open time, not overnight hours.
create function jojo_private.alert_overdue(placed timestamptz, as_of timestamptz)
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

create function public.jojo_alerts()
returns table(kind text, severity text, subject text, figures jsonb, since timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  tz constant text := 'Africa/Dar_es_Salaam';
  stamp constant timestamptz := now();
  today constant date := (stamp at time zone tz)::date;
  midnight constant timestamptz := today::timestamp at time zone tz;
  monday constant date := date_trunc('week',today::timestamp)::date;
  week_end constant timestamptz := monday::timestamp at time zone tz;
  week_lo constant timestamptz := (monday-7)::timestamp at time zone tz;
  recent constant timestamptz := stamp - interval '168 hours';
  stock_lo constant timestamptz := stamp - interval '672 hours';
  -- Plan D8, pending F4 supplier settings.
  lead_days constant int := 3;
  clean_from timestamptz;
  gaps date[] := '{}';
begin
  if auth.uid() is null or public.jojo_admin_role() is null then
    raise insufficient_privilege using message = 'Active staff required';
  end if;

  select greatest(s.web_counts_from::timestamp at time zone tz,c.started)
    into clean_from from public.progress_settings s cross join jojo_private.web_coverage c
    where s.web_counts_from is not null and c.started is not null;
  if clean_from < midnight then gaps := jojo_private.alert_gaps(); end if;

  return query
  with real_orders as not materialized (
    select * from public.orders o where o.channel <> 'demo'
  ), recent_web as materialized (
    select e.occurred_at,e.event,e.product_id,e.search_query,e.search_results
    from public.web_events e
    where e.occurred_at>=recent and e.occurred_at>=clean_from and e.occurred_at<stamp
      and e.event in ('product_view','search')
      and not exists (select from jojo_private.web_exclusions x
        where x.starts_at<=e.occurred_at and x.ends_at>e.occurred_at)
  ), views as (
    select product_id,count(*) n,count(*) filter(where occurred_at>=midnight) n_today,
      min(occurred_at) first_at
    from recent_web where event='product_view' group by product_id
    having count(*)>=10 or count(*) filter(where occurred_at>=midnight)>=3
  ), sales as (
    select i.product_id,sum(i.quantity) units,min(o.completed_at) first_at
    from real_orders o join public.order_items i on i.order_id=o.id
    where o.state='completed' and o.payment_status='paid'
      and o.completed_at>=stock_lo and o.completed_at<stamp
    group by i.product_id having sum(i.quantity)>=5
  ), candidates as (
    select product_id from views union select product_id from sales
  ), movements as (
    -- Reconstruct non-demo availability just like S2. Only rank relevant SKUs.
    select m.product_id,m.occurred_at,
      lead(m.occurred_at,1,stamp) over timeline until_at,
      sum(case when o.channel='demo' then m.on_hand_delta-m.reserved_delta else 0 end)
        over timeline demo_delta, m.on_hand_after-m.reserved_after balance
    from public.inventory_movements m join candidates p using(product_id)
    left join public.orders o on o.id=m.order_id
    where m.location_code='main' and m.occurred_at<stamp
    window timeline as (partition by m.product_id order by m.occurred_at,m.created_at,m.id)
  ), pace as (
    select product_id, max(demo_delta) filter(where until_at=stamp) as demo_delta,
      sum(extract(epoch from until_at-greatest(occurred_at,stock_lo)))
        filter (where until_at>stock_lo and balance>demo_delta)/86400.0 as stocked
    from movements group by product_id
  ), stock as (
    select p.id,p.sku,p.display_name,i.available-coalesce(v.demo_delta,0) available,v.stocked
    from candidates c join public.products p on p.id=c.product_id
    join public.inventory i on i.product_id=p.id and i.location_code='main'
    left join pace v on v.product_id=p.id
  ), waiting as (
    select o.placed_at from real_orders o where o.state in ('new','awaiting_confirmation')
      and o.placed_at<stamp-interval '60 minutes'
      and jojo_private.alert_overdue(o.placed_at,stamp)
  ), attempts as (
    select o.delivery_zone_name zone, e.occurred_at
    from public.order_events e join real_orders o on o.id=e.order_id
    where e.kind='delivery_failed' and e.occurred_at>=recent and e.occurred_at<stamp
  ), arrivals as (
    select o.id,o.placed_at,not exists (
      select from public.web_events e where e.order_id=o.id and e.event='order_placed' and e.occurred_at<stamp
    ) missing
    from real_orders o where o.channel='storefront' and week_lo>=clean_from
      and o.placed_at>=week_lo and o.placed_at<week_end
      and not exists (select from jojo_private.web_exclusions x
        where x.starts_at<=o.placed_at and x.ends_at>o.placed_at)
  ), lost as (
    select count(*) total,count(*) filter(where missing) missing from arrivals
    having count(*)>=5 and 10*count(*) filter(where missing)>3*count(*)
  ), gap as (
    select max(d) d from unnest(gaps) d where d>=today-7 and d<today
  ), blocks as (
    -- Last seven CLOSED EAT days vs up to four prior covered seven-day
    -- windows. Distinct sessions per window, never the sum of daily visits.
    select i,(today-7*(i+1))::timestamp at time zone tz lo,
      (today-7*i)::timestamp at time zone tz hi,
      exists(select from generate_series(1,7) d
        where jojo_private.alert_holiday(today-7*i-d)) holiday
    from generate_series(0,12) i
    where not exists(select from unnest(gaps) g where g>=today-7*(i+1) and g<today-7*i)
  ), covered as (
    select b.* from blocks b where b.lo>=clean_from and (
      select coalesce(sum(upper(span)-lower(span)),interval '0') from unnest((
        select range_agg(tstzrange(x.starts_at,x.ends_at)*tstzrange(b.lo,b.hi))
        from jojo_private.web_exclusions x where x.starts_at<b.hi and x.ends_at>b.lo
      )) span
    ) <= interval '3 hours'
  ), sessions as (
    select b.i,b.holiday,e.session_id,bool_or(e.event='order_placed') bought
    from covered b join public.web_events e on e.occurred_at>=b.lo and e.occurred_at<b.hi
    where not exists(select from jojo_private.web_exclusions x
      where x.starts_at<=e.occurred_at and x.ends_at>e.occurred_at)
      and not exists(select from public.orders o where o.id=e.order_id and o.channel='demo')
    group by b.i,b.holiday,e.session_id
  ), rates as (
    select i,holiday,count(*) n,count(*) filter(where bought) hits,
      avg(bought::int)::float8 rate from sessions group by i,holiday
  ), past as (
    select * from rates where i>0 order by i limit 4
  ), typical as (
    select percentile_cont(0.5) within group(order by rate) rate,
      percentile_cont(0.5) within group(order by n) n
    from past where not holiday or (select count(*) from past where not holiday)<2
    having count(*)>=2
  ), comparison as (
    select r.n,r.rate,t.n base_n,t.rate base,(r.hits+t.rate*t.n)/(r.n+t.n) pooled
    from rates r cross join typical t
    where r.i=0 and r.n>=300 and t.n>=30 and r.rate<t.rate
  ), alerts(k,level,subject_key,details,first_at) as (
    select 'out_of_stock','urgent',p.sku,
      jsonb_build_object('name',p.display_name,'count',v.n,'today',v.n_today),v.first_at
    from views v join stock p on p.id=v.product_id where p.available<=0
    union all
    select 'running_out','warning',p.sku,
      jsonb_build_object('name',p.display_name,'days',p.available*p.stocked/s.units,'units',s.units),s.first_at
    from sales s join stock p on p.id=s.product_id
    where p.available>0 and p.stocked>=7 and p.available*p.stocked/s.units<lead_days+2
    union all
    select 'waiting','urgent','confirmation',jsonb_build_object('count',count(*)),min(placed_at)
    from waiting having count(*)>0
    union all
    -- S1 rate: pooled expected rarer outcomes >=5, two-proportion z >=2,
    -- relative drop >=10%. No widening or previous-week fallback for F3.
    select 'conversion','warning','conversion',
      jsonb_build_object('visits',n,'rate',rate,'typical',base),midnight-interval '168 hours'
    from comparison where least(n,base_n)*least(pooled,1-pooled)>=5
      and (base-rate)/nullif(base,0)>=0.1-1e-9
      and (base-rate)/nullif(sqrt(pooled*(1-pooled)*(1.0/n+1.0/base_n)),0)>=2-1e-9
    union all
    select 'zone','warning',zone,jsonb_build_object('count',count(*)),min(occurred_at)
    from attempts group by zone having count(*)>=2
    union all
    select 'issue','urgent',o.order_number,jsonb_build_object('count',count(*)),min(i.created_at)
    from public.order_issues i join real_orders o on o.id=i.order_id
    where i.status='open' and i.created_at<stamp-interval '24 hours' group by o.order_number
    union all
    select 'search','warning',search_query,jsonb_build_object('count',count(*)),min(occurred_at)
    from recent_web where event='search' and search_results=0 and nullif(btrim(search_query),'') is not null
    group by search_query having count(*)>=5
    union all
    select 'tracking','urgent','tracking',
      jsonb_strip_nulls(jsonb_build_object('missing',l.missing,'total',l.total,'gap',g.d)),
      case when l.missing is not null then week_lo else g.d::timestamp at time zone tz end
    from gap g left join lost l on true where l.missing is not null or g.d is not null
  )
  select k,level,subject_key,details,first_at from alerts
  order by (level='urgent') desc, first_at,k,subject_key;
end;
$$;

revoke all on function jojo_private.alert_holiday(date),
  jojo_private.alert_gaps(),jojo_private.alert_overdue(timestamptz,timestamptz),
  public.jojo_alerts() from public,anon,authenticated,service_role;
grant execute on function public.jojo_alerts() to authenticated;
notify pgrst, 'reload schema';
commit;
