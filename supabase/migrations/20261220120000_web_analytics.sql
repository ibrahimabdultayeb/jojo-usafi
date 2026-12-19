-- First-party storefront measurements. No grants on raw events, even to staff.
begin;
create table public.web_events (
  id bigserial primary key,
  occurred_at timestamptz not null default statement_timestamp(),
  session_id text not null check (session_id ~ '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$'),
  event text not null check (event in ('session_start','page_view','product_view','search',
    'cart_add','cart_remove','checkout_start','order_placed')),
  path text not null check (path ~ '^/(shop|contact|track-order|cart|checkout|product(/[a-z0-9-]+)?)?$'),
  locale text not null check (locale in ('en','sw')),
  product_id uuid,
  sku text,
  category text,
  quantity integer check (quantity between 1 and 99),
  search_query text check (length(search_query) between 1 and 100 and search_query ~ '^[a-z0-9 ]+$'),
  search_results integer check (search_results between 0 and 1000000),
  source text not null check (source in ('direct','search','social','referral','campaign')),
  device text not null check (device in ('mobile','tablet','desktop')),
  order_id uuid references public.orders(id) on delete cascade,
  check ((event='order_placed') = (order_id is not null)),
  check ((event='search') = (search_results is not null) and (event='search' or search_query is null)),
  check ((event in ('cart_add','cart_remove')) = (quantity is not null)),
  check (event not in ('product_view','cart_add','cart_remove') or product_id is not null)
);
alter table public.web_events enable row level security;
revoke all on public.web_events from public, anon, authenticated, service_role;
revoke all on sequence public.web_events_id_seq from public, anon, authenticated, service_role;
create unique index web_one_order on public.web_events(order_id) where order_id is not null;
create unique index web_one_start on public.web_events(session_id) where event='session_start';
create index web_time on public.web_events(occurred_at, id);
create index web_session on public.web_events(session_id, occurred_at, id);
create index web_completed_phone on public.orders(customer_phone_e164,completed_at)
  where state='completed' and payment_status='paid';

-- Counter per minute like issue_attempts. The global budget bounds the number
-- of session keys even if the caller continually chooses new IDs.
create table jojo_private.web_limits (
  bucket timestamptz not null, token text not null, hits integer not null,
  primary key(bucket,token)
);
alter table jojo_private.web_limits enable row level security;
revoke all on jojo_private.web_limits from public, anon, authenticated, service_role;
create table jojo_private.web_coverage (
  singleton boolean primary key default true check(singleton),
  started timestamptz not null
);
alter table jojo_private.web_coverage enable row level security;
revoke all on jojo_private.web_coverage from public, anon, authenticated, service_role;

create function public.jojo_ingest_web_events(p_session_id text, p_source text, p_device text, p_events jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare
  minute_start timestamptz := date_trunc('minute',clock_timestamp());
  n integer;
  used integer;
begin
  if jsonb_typeof(p_events) is distinct from 'array' then return; end if;
  n := jsonb_array_length(p_events);
  if n not between 1 and 20 or p_session_id is null or
    p_session_id !~ '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$'
    then return; end if;
  insert into jojo_private.web_limits as b values(minute_start,'global',n)
    on conflict(bucket,token) do update set hits=least(6001,b.hits+n) returning hits into used;
  if used>6000 then return; end if;
  if used=n then delete from jojo_private.web_limits where bucket<minute_start-interval '1 minute'; end if;
  insert into jojo_private.web_limits as b values(minute_start,p_session_id,n)
    on conflict(bucket,token) do update set hits=least(121,b.hits+n) returning hits into used;
  if used>120 then return; end if;

  -- Trust only the published SKU lookup, never a submitted slug, ID or category.
  -- An order must already exist on the storefront. No checkout side effects.
  insert into public.web_events(session_id,source,device,event,path,locale,product_id,sku,
    category,quantity,search_query,search_results,order_id)
  select p_session_id,p_source,p_device,x->>'event',
    case when x->>'path'='/product' and x->>'event' in ('page_view','product_view')
      and s.id is not null then '/product/'||s.slug else x->>'path' end,
    x->>'locale',s.id,s.sku,s.category_slug,(x->>'quantity')::int,
    left(lower(x->>'search_query'),100),(x->>'search_results')::int,o.id
  from jsonb_array_elements(p_events) with ordinality as batch(x,pos)
  left join public.product_shelf s on s.sku=x->>'sku'
  left join public.orders o on x->>'event'='order_placed' and o.id=(x->>'order_id')::uuid
    and o.channel='storefront'
  where (x->>'event'<>'order_placed' or o.id is not null)
    and (x->>'sku' is null or s.id is not null)
  order by pos on conflict do nothing;
  if found then
    insert into jojo_private.web_coverage(started) values(statement_timestamp()) on conflict do nothing;
  end if;
end;
$$;
revoke execute on function public.jojo_ingest_web_events(text,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.jojo_ingest_web_events(text,text,text,jsonb) to service_role;

-- Run daily as postgres or service_role. Never deletes order history.
create function public.jojo_cleanup_web_events() returns bigint
language plpgsql security definer set search_path='' as $$
declare removed bigint;
begin
  delete from public.web_events where occurred_at<now()-interval '13 months';
  get diagnostics removed = row_count;
  delete from jojo_private.web_limits where bucket<now()-interval '2 minutes';
  return removed;
end;
$$;
revoke execute on function public.jojo_cleanup_web_events() from public, anon, authenticated;
grant execute on function public.jojo_cleanup_web_events() to service_role;
comment on table public.web_events is 'Storefront events. Retain 13 months with daily jojo_cleanup_web_events().';

-- Only the seven aggregate functions below expose results to authenticated users.
create function jojo_private.web_context(p_from timestamptz,p_to timestamptz)
returns jsonb language plpgsql stable set search_path='' as $$
begin
  if public.jojo_admin_role() is null then raise insufficient_privilege; end if;
  if p_from is null or p_to is null or not isfinite(p_from) or not isfinite(p_to) or p_from>=p_to
    then raise invalid_parameter_value using message='Invalid analytics range'; end if;
  return jsonb_build_object('tracking_since',(select started from jojo_private.web_coverage),
    'retained_from',now()-interval '13 months','refreshed_at',now(),
    'from',p_from,'to',p_to,'time_zone','Africa/Dar_es_Salaam');
end;
$$;
revoke all on function jojo_private.web_context(timestamptz,timestamptz) from public,anon,authenticated,service_role;

-- Category and zone select a session cohort, keeping earlier funnel steps.
-- If both filters are set, the matching order itself must contain the category.
create function jojo_private.web_cohort(
  p_from timestamptz,p_to timestamptz,p_category text,p_zone text,p_source text,p_device text
) returns setof public.web_events language sql stable set search_path='' as $$
  with events as materialized (
    select e.* from public.web_events e where e.occurred_at>=p_from and e.occurred_at<p_to
      and (p_source is null or e.source=p_source) and (p_device is null or e.device=p_device)
  ), qualified as (
    select e.session_id from events e
    where p_zone is null and (p_category is null or e.category=p_category)
    union all
    select e.session_id from events e join public.orders o on o.id=e.order_id
      left join public.delivery_zones z on z.id=o.delivery_zone_id
    where (p_zone is null or z.slug=p_zone)
      and (p_category is null or exists(
        select from public.order_items i join public.products p on p.id=i.product_id
        join public.categories c on c.id=p.category_id where i.order_id=o.id and c.slug=p_category))
  )
  select e.* from events e where (p_category is null and p_zone is null)
    or e.session_id in (select session_id from qualified)
$$;

-- Purchases are authoritative paid completions. No joins to customer profiles.
create function jojo_private.web_sales(
  p_from timestamptz,p_to timestamptz,p_category text,p_zone text,p_source text,p_device text
) returns table(order_id uuid,phone text,completed timestamptz,net integer)
language sql stable set search_path='' as $$
  select o.id,o.customer_phone_e164,o.completed_at,o.subtotal_tzs-o.discount_tzs
  from public.orders o left join public.delivery_zones z on z.id=o.delivery_zone_id
  left join public.web_events e on e.order_id=o.id
  where o.state='completed' and o.payment_status='paid'
    and o.completed_at>=p_from and o.completed_at<p_to
    and (p_zone is null or z.slug=p_zone)
    and (p_source is null or e.source=p_source) and (p_device is null or e.device=p_device)
    and (p_category is null or exists(
      select from public.order_items i join public.products p on p.id=i.product_id
      join public.categories c on c.id=p.category_id where i.order_id=o.id and c.slug=p_category))
$$;

create function jojo_private.web_period(
  p_from timestamptz,p_to timestamptz,p_category text,p_zone text,p_source text,p_device text
) returns jsonb language sql stable set search_path='' as $$
  with traffic as (
    select count(distinct session_id) as sessions,
      count(distinct session_id) filter(where event='order_placed') as converted
    from jojo_private.web_cohort(p_from,p_to,p_category,p_zone,p_source,p_device)
  ), sales as (
    select count(*) as completed_orders,round(avg(net)) as aov
    from jojo_private.web_sales(p_from,p_to,p_category,p_zone,p_source,p_device)
  )
  select jsonb_build_object('sessions',sessions,'sessions_with_order',converted,
    'conversion',converted::numeric/nullif(sessions,0),'completed_orders',completed_orders)
    || case when public.jojo_admin_role() in ('owner','manager') then jsonb_build_object('aov_tzs',aov)
       else '{}'::jsonb end from traffic cross join sales
$$;
revoke all on function jojo_private.web_cohort(timestamptz,timestamptz,text,text,text,text) from public,anon,authenticated,service_role;
revoke all on function jojo_private.web_sales(timestamptz,timestamptz,text,text,text,text) from public,anon,authenticated,service_role;
revoke all on function jojo_private.web_period(timestamptz,timestamptz,text,text,text,text) from public,anon,authenticated,service_role;

create function public.jojo_analytics_overview(
  p_from timestamptz,p_to timestamptz,p_category text default null,p_zone text default null,
  p_source text default null,p_device text default null
) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  context jsonb := jojo_private.web_context(p_from,p_to);
  result jsonb;
begin
  result := jsonb_build_object(
    'current',jojo_private.web_period(p_from,p_to,p_category,p_zone,p_source,p_device),
    'previous',jojo_private.web_period(p_from-(p_to-p_from),p_from,p_category,p_zone,p_source,p_device));
  return context || result;
end;
$$;
revoke execute on function public.jojo_analytics_overview(timestamptz,timestamptz,text,text,text,text) from public,anon,service_role;
grant execute on function public.jojo_analytics_overview(timestamptz,timestamptz,text,text,text,text) to authenticated;

create function public.jojo_analytics_sources_devices(
  p_from timestamptz,p_to timestamptz,p_category text default null,p_zone text default null,
  p_source text default null,p_device text default null
) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  context jsonb := jojo_private.web_context(p_from,p_to);
  result jsonb;
begin
  with first_touch as (
    select distinct on (session_id) session_id,source,device
    from jojo_private.web_cohort(p_from,p_to,p_category,p_zone,p_source,p_device)
    order by session_id,occurred_at,id
  ), grouped as (
    select source,device,count(*) as sessions from first_touch group by grouping sets ((source),(device))
  )
  select jsonb_build_object(
    'sources',coalesce(jsonb_agg(jsonb_build_object('source',source,'sessions',sessions)
      order by sessions desc,source) filter(where source is not null),'[]'),
    'devices',coalesce(jsonb_agg(jsonb_build_object('device',device,'sessions',sessions)
      order by sessions desc,device) filter(where device is not null),'[]'))
  into result from grouped;
  return context || result;
end;
$$;
revoke execute on function public.jojo_analytics_sources_devices(timestamptz,timestamptz,text,text,text,text) from public,anon,service_role;
grant execute on function public.jojo_analytics_sources_devices(timestamptz,timestamptz,text,text,text,text) to authenticated;

create function public.jojo_analytics_top_pages(
  p_from timestamptz,p_to timestamptz,p_category text default null,p_zone text default null,
  p_source text default null,p_device text default null
) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  context jsonb := jojo_private.web_context(p_from,p_to);
  result jsonb;
begin
  -- Only genuine landings: a page view before the range disqualifies a
  -- later view from becoming a new landing at midnight.
  with active as (
    select distinct session_id from jojo_private.web_cohort(p_from,p_to,p_category,p_zone,p_source,p_device)
  ), ranked as (
    select first_page.path,first_page.locale,count(*) as sessions from active a
    cross join lateral (
      select e.path,e.locale,e.occurred_at from public.web_events e
      where e.session_id=a.session_id and e.event='page_view' order by e.occurred_at,e.id limit 1
    ) first_page
    where first_page.occurred_at>=p_from and first_page.occurred_at<p_to
    group by first_page.path,first_page.locale order by sessions desc,path,locale limit 20
  )
  select jsonb_build_object('pages',coalesce(jsonb_agg(to_jsonb(r) order by sessions desc,path,locale),'[]'))
  into result from ranked r;
  return context || result;
end;
$$;
revoke execute on function public.jojo_analytics_top_pages(timestamptz,timestamptz,text,text,text,text) from public,anon,service_role;
grant execute on function public.jojo_analytics_top_pages(timestamptz,timestamptz,text,text,text,text) to authenticated;

create function public.jojo_analytics_searches(
  p_from timestamptz,p_to timestamptz,p_category text default null,p_zone text default null,
  p_source text default null,p_device text default null
) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  context jsonb := jojo_private.web_context(p_from,p_to);
  result jsonb;
begin
  with counts as (
    select search_query as query,count(*) as searches,count(*) filter(where search_results=0) as misses
    from jojo_private.web_cohort(p_from,p_to,p_category,p_zone,p_source,p_device)
    where event='search' group by search_query
  ), top_terms as (
    select query,searches from counts where query is not null order by searches desc,query limit 20
  ), missing as (
    select query,misses as searches from counts where query is not null and misses>0 order by misses desc,query limit 20
  )
  select jsonb_build_object('total',coalesce(sum(searches),0),'zero_total',coalesce(sum(misses),0),
    'unlabelled',coalesce(sum(searches) filter(where query is null),0),
    'top',coalesce((select jsonb_agg(to_jsonb(t) order by searches desc,query) from top_terms t),'[]'),
    'zero_results',coalesce((select jsonb_agg(to_jsonb(m) order by searches desc,query) from missing m),'[]'))
  into result from counts;
  return context || result;
end;
$$;
revoke execute on function public.jojo_analytics_searches(timestamptz,timestamptz,text,text,text,text) from public,anon,service_role;
grant execute on function public.jojo_analytics_searches(timestamptz,timestamptz,text,text,text,text) to authenticated;

create function public.jojo_analytics_funnel(
  p_from timestamptz,p_to timestamptz,p_category text default null,p_zone text default null,
  p_source text default null,p_device text default null
) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  context jsonb := jojo_private.web_context(p_from,p_to);
  result jsonb;
begin
  with steps as materialized (
    select session_id,event,row_number() over(partition by session_id order by occurred_at,id) as pos
    from jojo_private.web_cohort(p_from,p_to,p_category,p_zone,p_source,p_device)
    where event in ('product_view','cart_add','checkout_start','order_placed')
  ), viewed as (
    select session_id,min(pos) as at_view from steps where event='product_view' group by session_id
  ), added as (
    select session_id,min(pos) as at_add from steps join viewed using(session_id)
    where event='cart_add' and pos>at_view group by session_id
  ), checkout as (
    select session_id,min(pos) as at_checkout from steps join added using(session_id)
    where event='checkout_start' and pos>at_add group by session_id
  ), placed as (
    select distinct session_id from steps join checkout using(session_id)
    where event='order_placed' and pos>at_checkout
  ), totals as (
    select (select count(*) from viewed) v,(select count(*) from added) a,
      (select count(*) from checkout) c,(select count(*) from placed) p
  )
  select jsonb_build_object('product_view',v,'cart_add',a,'checkout_start',c,'order_placed',p,
    'drop_off',jsonb_build_object('product_view',v-a,'cart_add',a-c,'checkout_start',c-p))
  into result from totals;
  return context || result;
end;
$$;
revoke execute on function public.jojo_analytics_funnel(timestamptz,timestamptz,text,text,text,text) from public,anon,service_role;
grant execute on function public.jojo_analytics_funnel(timestamptz,timestamptz,text,text,text,text) to authenticated;

create function public.jojo_analytics_products(
  p_from timestamptz,p_to timestamptz,p_category text default null,p_zone text default null,
  p_source text default null,p_device text default null
) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  context jsonb := jojo_private.web_context(p_from,p_to);
  result jsonb;
begin
  with facts as (
    select e.sku,e.category,(event='product_view')::int as views,
      (event='cart_add')::int as adds,coalesce(e.quantity,0) as added_units,0 as purchased_units
    from jojo_private.web_cohort(p_from,p_to,p_category,p_zone,p_source,p_device) e
    where e.event in ('product_view','cart_add') and (p_category is null or e.category=p_category)
    union all
    select i.sku,c.slug,0,0,0,i.quantity from
      jojo_private.web_sales(p_from,p_to,p_category,p_zone,p_source,p_device) sale
    join public.order_items i on i.order_id=sale.order_id
    left join public.products p on p.id=i.product_id left join public.categories c on c.id=p.category_id
    where p_category is null or c.slug=p_category
  ), totals as (
    select sku,category,sum(views) as views,sum(adds) as adds,sum(added_units) as added_units,
      sum(purchased_units) as purchased_units
    from facts group by grouping sets ((sku,category),(category))
  )
  select jsonb_build_object(
    'products',coalesce(jsonb_agg(to_jsonb(t) order by views desc,sku,category) filter(where sku is not null),'[]'),
    'categories',coalesce(jsonb_agg(to_jsonb(t)-'sku' order by views desc,category) filter(where sku is null),'[]'))
  into result from totals t;
  return context || result;
end;
$$;
revoke execute on function public.jojo_analytics_products(timestamptz,timestamptz,text,text,text,text) from public,anon,service_role;
grant execute on function public.jojo_analytics_products(timestamptz,timestamptz,text,text,text,text) to authenticated;

create function public.jojo_analytics_customers(
  p_from timestamptz,p_to timestamptz,p_category text default null,p_zone text default null,
  p_source text default null,p_device text default null
) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  context jsonb := jojo_private.web_context(p_from,p_to);
  result jsonb;
begin
  with buyers as (
    select phone,count(*) as purchases from
      jojo_private.web_sales(p_from,p_to,p_category,p_zone,p_source,p_device) group by phone
  ), history as (
    select purchases,exists(select from public.orders prior
      where prior.state='completed' and prior.payment_status='paid'
        and prior.customer_phone_e164=buyers.phone and prior.completed_at<p_from) as returning_buyer
    from buyers
  )
  select jsonb_build_object('purchasers',count(*),
    'new_purchasers',count(*) filter(where not returning_buyer),
    'returning_purchasers',count(*) filter(where returning_buyer),
    'repeat_purchasers',count(*) filter(where purchases>=2),
    'repeat_purchase_rate',(count(*) filter(where purchases>=2))::numeric/nullif(count(*),0))
  into result from history;
  return context || result;
end;
$$;
revoke execute on function public.jojo_analytics_customers(timestamptz,timestamptz,text,text,text,text) from public,anon,service_role;
grant execute on function public.jojo_analytics_customers(timestamptz,timestamptz,text,text,text,text) to authenticated;
commit;
