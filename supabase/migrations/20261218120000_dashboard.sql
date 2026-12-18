-- D1. No backfill: today's cost cannot reconstruct a historical sale.
create table public.product_costs (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  unit_cost_tzs integer not null check (unit_cost_tzs >= 0),
  effective_from timestamptz not null default now(),
  set_by uuid default auth.uid() references auth.users(id),
  note text,
  created_at timestamptz not null default clock_timestamp()
);
create index product_costs_latest on public.product_costs
  (product_id, effective_from desc, created_at desc, id desc);
alter table public.product_costs enable row level security;
revoke all on public.product_costs from public, anon, authenticated;
grant select, insert (product_id, unit_cost_tzs, effective_from, set_by, note)
  on public.product_costs to authenticated;
grant select, insert on public.product_costs to service_role;
create policy costs_read on public.product_costs for select to authenticated
  using ((select public.jojo_admin_role()) in ('owner','manager'));
create policy costs_append on public.product_costs for insert to authenticated
  with check ((select public.jojo_admin_role()) in ('owner','manager') and set_by = (select auth.uid()));

alter table public.order_items add column unit_cost_tzs integer check (unit_cost_tzs >= 0);
-- A table-level SELECT would override column restrictions even with RLS.
revoke select, update on public.order_items from public, anon, authenticated;
revoke update (unit_cost_tzs) on public.order_items from public, anon, authenticated;
grant select (id, order_id, product_id, sku, product_name, variant_label, pack_size_label,
  brand_name, quantity, unit_price_tzs, line_total_tzs, position, created_at)
  on public.order_items to authenticated;

create function public.jojo_capture_item_cost() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select c.unit_cost_tzs into new.unit_cost_tzs
  from public.product_costs c
  where c.product_id = new.product_id and c.effective_from <= now()
  order by c.effective_from desc, c.created_at desc, c.id desc limit 1;
  return new;
end;
$$;
revoke execute on function public.jojo_capture_item_cost() from public, anon, authenticated;
create trigger capture_item_cost before insert on public.order_items
  for each row execute function public.jojo_capture_item_cost();

-- Private to the definer. Differences of rounded cumulative discounts allocate
-- whole shillings and preserve the exact order discount, including remainders.
create view public.jojo_dashboard_lines with (security_invoker = on) as
with lines as (
  select o.completed_at, i.product_id, i.sku, i.product_name, i.quantity,
    i.quantity::bigint * i.unit_cost_tzs as cost, i.line_total_tzs as amount,
    o.discount_tzs::numeric / nullif(o.subtotal_tzs,0) as rate,
    sum(i.line_total_tzs) over (partition by o.completed_at, o.id order by i.position, i.id) as running
  from public.orders o join public.order_items i on i.order_id = o.id
  where o.state = 'completed'
)
select completed_at, product_id, sku, product_name, quantity, cost,
  amount - coalesce(round(rate * running) - round(rate * (running - amount)),0) as sales
from lines;
revoke all on public.jojo_dashboard_lines from public, anon, authenticated;

create function public.jojo_dashboard_summary(p_from timestamptz, p_to timestamptz)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  staff public.admin_role := public.jojo_admin_role();
  finance boolean := staff in ('owner','manager');
  result jsonb;
  lo timestamptz;
  hi timestamptz;
  period text;
begin
  if staff is null then
    raise insufficient_privilege using message = 'Active staff required';
  end if;
  if p_from is null or p_to is null or not isfinite(p_from) or not isfinite(p_to) or p_from >= p_to then
    raise invalid_parameter_value using message = 'Expected a finite, increasing date range';
  end if;
  select jsonb_build_object('now', jsonb_build_object(
    'new', count(*) filter(where state='new'),
    'awaiting_confirmation', count(*) filter(where state='awaiting_confirmation'),
    'confirmed', count(*) filter(where state='confirmed'),
    'preparing', count(*) filter(where state='preparing'),
    'dispatched', count(*) filter(where state='out_for_delivery'),
    'failed', count(*) filter(where state='delivery_failed')
  ) || case when finance then jsonb_build_object(
    -- Checkout stores only a preferred clock time. No scheduled date exists.
    'to_collect_today', coalesce(sum(total_tzs) filter(
      where payment_status='unpaid' and state='out_for_delivery'),0)
  ) else '{}'::jsonb end) into result from public.orders;

  foreach period in array array['current','previous'] loop
    hi := case when period='current' then p_to else p_from end;
    lo := hi - (p_to - p_from);
    with activity as (
      select count(*) filter(where placed_at >= lo and placed_at < hi and state <> 'cancelled') as orders,
        count(*) filter(where completed_at >= lo and completed_at < hi and state='completed') as completed_orders,
        count(*) filter(where cancelled_at >= lo and cancelled_at < hi and state='cancelled') as cancelled,
        count(*) filter(where failed_at >= lo and failed_at < hi and state='delivery_failed') as failed,
        coalesce(sum(total_tzs) filter(where paid_at >= lo and paid_at < hi and state <> 'cancelled'),0) as revenue,
        coalesce(sum(delivery_fee_tzs) filter(where paid_at >= lo and paid_at < hi and state <> 'cancelled'),0) as fees
      from public.orders
    ), stages as (
      select jsonb_build_object(
        'new', percentile_cont(0.5) within group (order by extract(epoch from (confirmed_at - placed_at))),
        'confirmed', percentile_cont(0.5) within group (order by extract(epoch from (preparing_at - confirmed_at))),
        'preparing', percentile_cont(0.5) within group (order by extract(epoch from (dispatched_at - preparing_at))),
        'dispatched', percentile_cont(0.5) within group (order by extract(epoch from (completed_at - dispatched_at)))
      ) as median_stage_seconds
      from public.orders where placed_at >= lo and placed_at < hi
    ), sales as (
      select coalesce(sum(quantity),0) as units_sold, coalesce(sum(sales),0) as total,
        sum(cost) as cogs, sum(sales) filter(where cost is not null) as covered
      from public.jojo_dashboard_lines where completed_at >= lo and completed_at < hi
    )
    select result || jsonb_build_object(period,
      jsonb_build_object('orders', orders, 'completed_orders', completed_orders,
        'cancelled', cancelled, 'failed', failed, 'units_sold', units_sold,
        'median_stage_seconds', median_stage_seconds)
      || case when finance then jsonb_build_object(
        'revenue_collected', revenue, 'delivery_fees', fees, 'product_sales', total,
        'avg_order', coalesce(round(total/nullif(completed_orders,0)),0),
        'cogs', case when units_sold=0 then 0 else cogs end,
        'gross_profit', case when units_sold=0 then 0 else covered-cogs end,
        'margin_pct', round(100*(covered-cogs)/nullif(covered,0),2),
        'cost_coverage_pct', coalesce(round(100*covered/nullif(total,0),2),0)
      ) else '{}'::jsonb end)
    into result from activity cross join stages cross join sales;
  end loop;
  return result;
end;
$$;
revoke execute on function public.jojo_dashboard_summary(timestamptz,timestamptz) from public, anon, service_role;
grant execute on function public.jojo_dashboard_summary(timestamptz,timestamptz) to authenticated;

create function public.jojo_dashboard_timeseries(p_from timestamptz, p_to timestamptz)
returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  staff public.admin_role := public.jojo_admin_role();
  finance boolean := staff in ('owner','manager');
begin
  if staff is null then
    raise insufficient_privilege using message = 'Active staff required';
  end if;
  if p_from is null or p_to is null or not isfinite(p_from) or not isfinite(p_to) or p_from >= p_to then
    raise invalid_parameter_value using message = 'Expected a finite, increasing date range';
  end if;
  return query
  with days as (
    select (p_from at time zone 'Africa/Dar_es_Salaam')::date + n as day
    from generate_series(0,
      ((p_to - interval '1 microsecond') at time zone 'Africa/Dar_es_Salaam')::date
      - (p_from at time zone 'Africa/Dar_es_Salaam')::date) n
  ), placed as (
    select (placed_at at time zone 'Africa/Dar_es_Salaam')::date as day, count(*) as orders
    from public.orders where state <> 'cancelled' and placed_at >= p_from and placed_at < p_to group by 1
  ), paid as (
    select (paid_at at time zone 'Africa/Dar_es_Salaam')::date as day, sum(total_tzs) as revenue
    from public.orders where state <> 'cancelled' and paid_at >= p_from and paid_at < p_to group by 1
  ), sold as (
    select (completed_at at time zone 'Africa/Dar_es_Salaam')::date as day,
      sum(sales) as total, sum(sales-cost) as profit
    from public.jojo_dashboard_lines where completed_at >= p_from and completed_at < p_to group by 1
  )
  select jsonb_build_object('day', day, 'orders', coalesce(orders,0))
    || case when finance then jsonb_build_object(
      'revenue', coalesce(revenue,0), 'product_sales', coalesce(total,0),
      'gross_profit', case when total is null then 0 else profit end
    ) else '{}'::jsonb end
  from days left join placed using(day) left join paid using(day) left join sold using(day)
  order by day;
end;
$$;
revoke execute on function public.jojo_dashboard_timeseries(timestamptz,timestamptz) from public, anon, service_role;
grant execute on function public.jojo_dashboard_timeseries(timestamptz,timestamptz) to authenticated;

create function public.jojo_dashboard_best_sellers(p_from timestamptz, p_to timestamptz, p_by text default 'units', p_limit int default 10)
returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  staff public.admin_role := public.jojo_admin_role();
  finance boolean := staff in ('owner','manager');
begin
  if staff is null then
    raise insufficient_privilege using message = 'Active staff required';
  end if;
  if p_from is null or p_to is null or not isfinite(p_from) or not isfinite(p_to) or p_from >= p_to then
    raise invalid_parameter_value using message = 'Expected a finite, increasing date range';
  end if;
  if not finance then p_by := 'units'; end if;
  if p_by is null or p_by not in ('units','revenue','profit') or p_limit is null or p_limit < 1 then
    raise invalid_parameter_value using message = 'Invalid ranking or limit';
  end if;
  return query
  with sold as (
    select product_id, sku, (array_agg(product_name order by completed_at desc, product_name))[1] as name,
      sum(quantity) as units, sum(sales) as revenue, sum(sales-cost) as profit
    from public.jojo_dashboard_lines where completed_at >= p_from and completed_at < p_to
    group by product_id, sku
  ), velocity as (
    select i.product_id, sum(i.quantity) as units30
    from public.order_items i join public.orders o on o.id=i.order_id
    where o.state='completed' and o.completed_at >= now()-interval '30 days' and o.completed_at < now()
    group by i.product_id
  ), ranked as (
    select s.*, case p_by when 'units' then units when 'revenue' then revenue else profit end as metric
    from sold s
  )
  select jsonb_build_object('product_id', r.product_id, 'sku', r.sku, 'name', r.name, 'units', r.units,
    'share_pct', round(100*metric/nullif(sum(metric) over (),0),2),
    'available', coalesce(i.available,0),
    'days_of_cover', round(30.0 * coalesce(i.available,0)/nullif(v.units30,0),2))
    || case when finance then jsonb_build_object('revenue', r.revenue, 'profit', r.profit)
       else '{}'::jsonb end
  from ranked r left join velocity v using(product_id)
  left join public.inventory i on i.product_id=r.product_id and i.location_code='main'
  order by metric desc nulls last, r.sku, r.product_id limit p_limit;
end;
$$;
revoke execute on function public.jojo_dashboard_best_sellers(timestamptz,timestamptz,text,int) from public, anon, service_role;
grant execute on function public.jojo_dashboard_best_sellers(timestamptz,timestamptz,text,int) to authenticated;
