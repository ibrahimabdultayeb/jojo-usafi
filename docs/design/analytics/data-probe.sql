-- Read-only probes used to size docs/design/analytics/PLAN.md.
-- Run ONLY against the LOCAL database, inside a read-only session, e.g.
--   Get-Content -Raw docs/design/analytics/data-probe.sql |
--     docker exec -i -e PGOPTIONS="-c default_transaction_read_only=on"
--     supabase_db_jojo-usafi psql -U postgres -d postgres -At -F " | "
-- Nothing here writes. Local orders are sample data, not the shop's real trading.

\echo '== 1 orders by channel and state'
select channel, state, count(*) from public.orders group by 1,2 order by 1,2;

\echo '== 2 orders by month (EAT): placed / completed'
select to_char(placed_at at time zone 'Africa/Dar_es_Salaam','YYYY-MM') m, count(*),
  count(*) filter (where state='completed') completed
from public.orders group by 1 order by 1;

\echo '== 3 orders placed per day since 12 Dec (EAT) by channel'
select (placed_at at time zone 'Africa/Dar_es_Salaam')::date d, channel, count(*)
from public.orders where placed_at >= '2026-12-12' group by 1,2 order by 1,2;

\echo '== 4 completed: payment preference vs actual method'
select payment_preference, payment_method, count(*) from public.orders
where state='completed' group by 1,2 order by 1,2;

\echo '== 5 order_events by kind / to_state'
select kind, coalesce(to_state::text,'-'), count(*) from public.order_events group by 1,2 order by 3 desc;

\echo '== 6 failed-delivery event payload sample'
select left(payload::text,200), left(coalesce(summary,''),120) from public.order_events
where to_state='delivery_failed' limit 3;

\echo '== 7 delivery failures (events) by zone and current reason'
select o.delivery_zone_name, coalesce(o.delivery_failure_reason,'(cleared)'), count(*)
from public.order_events e join public.orders o on o.id=e.order_id
where e.to_state='delivery_failed' group by 1,2 order by 3 desc limit 15;

\echo '== 8 cancellation reasons'
select cancellation_reason, count(*) from public.orders where state='cancelled' group by 1 order by 2 desc;

\echo '== 9 zones: orders, completed, ever failed'
select z.slug, z.active, count(o.id), count(o.id) filter (where o.state='completed'),
  count(o.id) filter (where o.failed_at is not null)
from public.delivery_zones z left join public.orders o on o.delivery_zone_id=z.id
group by 1,2 order by 3 desc;

\echo '== 10 stage medians in minutes (all time) and sample sizes'
select count(confirmed_at) n_conf,
  round(extract(epoch from percentile_cont(0.5) within group (order by confirmed_at-placed_at))/60) conf_min,
  count(preparing_at) n_prep,
  round(extract(epoch from percentile_cont(0.5) within group (order by preparing_at-confirmed_at))/60) prep_min,
  count(dispatched_at) n_disp,
  round(extract(epoch from percentile_cont(0.5) within group (order by dispatched_at-preparing_at))/60) disp_min,
  count(completed_at) n_done,
  round(extract(epoch from percentile_cont(0.5) within group (order by completed_at-dispatched_at))/60) deliver_min,
  round(extract(epoch from percentile_cont(0.5) within group (order by completed_at-placed_at))/60) total_min
from public.orders;

\echo '== 11 orders placed by weekday (1=Mon) EAT'
select extract(isodow from placed_at at time zone 'Africa/Dar_es_Salaam') dow, count(*)
from public.orders group by 1 order by 1;

\echo '== 12 orders placed by hour EAT'
select extract(hour from placed_at at time zone 'Africa/Dar_es_Salaam') h, count(*)
from public.orders group by 1 order by 1;

\echo '== 13 repeat buyers (completed + paid, by phone)'
with c as (select customer_phone_e164 p, count(*) n from public.orders
  where state='completed' and payment_status='paid' group by 1)
select count(*) buyers, count(*) filter (where n>=2) repeaters, round(avg(n),2) avg_orders, max(n) from c;

\echo '== 14 days between consecutive completed orders per phone (p25 / median / p75)'
with s as (select completed_at t, lag(completed_at) over (partition by customer_phone_e164 order by completed_at) prev
  from public.orders where state='completed' and payment_status='paid')
select count(*) gaps,
  round(extract(epoch from percentile_cont(0.25) within group (order by t-prev))/86400,1) p25,
  round(extract(epoch from percentile_cont(0.5) within group (order by t-prev))/86400,1) median,
  round(extract(epoch from percentile_cont(0.75) within group (order by t-prev))/86400,1) p75
from s where prev is not null;

\echo '== 15 stock: products, out, low, no threshold set'
select count(*) products, count(*) filter (where coalesce(i.available,0)<=0) out_of_stock,
  count(*) filter (where i.available>0 and i.available<=p.low_stock_threshold) low,
  count(*) filter (where p.low_stock_threshold=0) no_threshold
from public.products p left join public.inventory i on i.product_id=p.id and i.location_code='main';

\echo '== 16 stock movements by kind'
select kind, count(*), sum(on_hand_delta) from public.inventory_movements group by 1 order by 2 desc;

\echo '== 17 products with a cost price'
select count(distinct product_id) from public.product_costs;

\echo '== 18 activity log actions'
select action, count(*) from public.audit_events group by 1 order by 2 desc;

\echo '== 19 order issues'
select kind, status, count(*) from public.order_issues group by 1,2 order by 3 desc;

\echo '== 20 web events by type'
select event, count(*) from public.web_events group by 1 order by 2 desc;

\echo '== 21 web sessions per EAT day'
select (occurred_at at time zone 'Africa/Dar_es_Salaam')::date d, count(distinct session_id), count(*)
from public.web_events group by 1 order by 1;

\echo '== 22 first-touch sessions by source / device / locale'
with f as (select distinct on (session_id) session_id, source, device, locale
  from public.web_events order by session_id, occurred_at, id)
select 'source', source, count(*) from f group by 2
union all select 'device', device, count(*) from f group by 2
union all select 'locale', locale, count(*) from f group by 2 order by 1,3 desc;

\echo '== 23 session funnel (reached each step at any point)'
with s as (select session_id, bool_or(event='product_view') v, bool_or(event='cart_add') a,
  bool_or(event='checkout_start') c, bool_or(event='order_placed') o,
  count(*) filter (where event='page_view') pv from public.web_events group by 1)
select count(*) sessions, count(*) filter (where v) viewed, count(*) filter (where a) added,
  count(*) filter (where c) checkout, count(*) filter (where o) ordered,
  count(*) filter (where c and not o) abandoned_checkout, count(*) filter (where pv<=1) one_page
from s;

\echo '== 24 events per session: median / max'
select percentile_cont(0.5) within group (order by n), max(n)
from (select count(*) n from public.web_events group by session_id) x;

\echo '== 25 searches: total / unlabelled / zero-result / zero-result unlabelled'
select count(*), count(*) filter (where search_query is null), count(*) filter (where search_results=0),
  count(*) filter (where search_results=0 and search_query is null)
from public.web_events where event='search';

\echo '== 26 top labelled zero-result searches'
select search_query, count(*) from public.web_events
where event='search' and search_results=0 and search_query is not null group by 1 order by 2 desc limit 10;

\echo '== 27 most viewed products: views / adds'
select sku, count(*) filter (where event='product_view') views, count(*) filter (where event='cart_add') adds
from public.web_events where sku is not null group by 1 order by 2 desc limit 10;

\echo '== 28 viewed while out of stock now'
select e.sku, count(*) views, max(i.available) available from public.web_events e
join public.inventory i on i.product_id=e.product_id and i.location_code='main'
where e.event='product_view' and i.available<=0 group by 1 order by 2 desc limit 10;

\echo '== 29 tracked order_placed vs storefront orders since tracking began'
select (select count(*) from public.web_events where event='order_placed') tracked,
  (select count(*) from public.orders where channel='storefront'
     and placed_at >= (select started from jojo_private.web_coverage)) storefront_since;

\echo '== 30 landing pages (first page_view)'
with f as (select distinct on (session_id) session_id, path, locale from public.web_events
  where event='page_view' order by session_id, occurred_at, id)
select locale, path, count(*) from f group by 1,2 order by 3 desc limit 10;

\echo '== 31 web sessions by EAT hour (all tracked days)'
select extract(hour from occurred_at at time zone 'Africa/Dar_es_Salaam') h, count(distinct session_id)
from public.web_events where event='session_start' group by 1 order by 1;

\echo '== 32 names of the most viewed SKUs'
select p.sku, p.display_name, coalesce(i.available,0) from public.products p
left join public.inventory i on i.product_id=p.id and i.location_code='main'
where p.sku in ('EP01-C06','EP01-C02','EP02-B02','EP05-A02','EP01-A02','EP16-A02','EP01-D02') order by 1;

\echo '== 33 strict funnel: view, then add, then checkout, then order (same session)'
with t as (select session_id,
  min(occurred_at) filter (where event='product_view') v,
  min(occurred_at) filter (where event='cart_add') a0,
  min(occurred_at) filter (where event='checkout_start') c0,
  min(occurred_at) filter (where event='order_placed') o0
  from public.web_events group by 1)
select count(*) filter (where v is not null) viewed,
  count(*) filter (where a0 > v) added_after_view,
  count(*) filter (where a0 is not null) added_any,
  count(*) filter (where a0 is not null and c0 > a0) checkout_after_add,
  count(*) filter (where c0 is not null and a0 is null) checkout_without_add,
  count(*) filter (where o0 is not null) ordered
from t;

\echo '== 34 abandoned checkout: cart add, then checkout, no order in session'
with t as (select session_id, bool_or(event='order_placed') o,
  min(occurred_at) filter (where event='cart_add') a0,
  max(occurred_at) filter (where event='checkout_start') c1
  from public.web_events group by 1)
select count(*) filter (where c1 > a0) reached_checkout_with_cart,
  count(*) filter (where c1 > a0 and not o) abandoned from t;

\echo '== 35 exit page of sessions without an order (last page_view)'
with s as (select session_id from public.web_events group by 1 having not bool_or(event='order_placed')),
l as (select distinct on (e.session_id) e.session_id, e.path from public.web_events e
  join s using (session_id) where e.event='page_view' order by e.session_id, e.occurred_at desc, e.id desc)
select case when path like '/product/%' then '/product/*' else path end, count(*) from l group by 1 order by 2 desc limit 8;

\echo '== 36 most removed from cart'
select sku, count(*) from public.web_events where event='cart_remove' group by 1 order by 2 desc limit 5;

\echo '== 37 orders by order language (locale) and channel'
select channel, locale, count(*) from public.orders group by 1,2 order by 1,2;

\echo '== 38 customers who ticked marketing opt-in'
select marketing_opt_in, count(*) from public.customers group by 1;

\echo '== 39 first-attempt delivery success (non-demo and demo), dispatched orders'
select channel, count(*) filter (where dispatched_at is not null) dispatched,
  count(*) filter (where state='completed' and failed_at is null) first_time_ok,
  count(*) filter (where failed_at is not null) ever_failed
from public.orders group by 1;
