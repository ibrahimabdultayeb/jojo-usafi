-- Analytics S16: product opportunities (plan F12). The products report extended with what
-- the "Opportunities" tab needs: per product, sessions that viewed it, sessions that viewed
-- and added it, adds and removals, units bought, stock available now, product views for
-- F3's "out of stock while viewed", and (Owner and Manager only) the last price change.
--
-- Additive and read-only: no table, event or existing report changes. Traffic comes from the
-- shared cohort (jojo_private.web_cohort), so test windows (S0b) and the tagged-link filter
-- (S0c) apply as in every report; staff devices and automated browsers (S0a) never reach
-- web_events. Demo orders count nowhere here. The flags themselves are decided in one place,
-- src/lib/admin/product-opportunities.ts, from these numbers.
begin;

-- When clean counting began: the later of the Lead's web_counts_from (a shop date) and the
-- first tracked event. Null until both are known. The same rule as public.jojo_alerts.
create function jojo_private.web_clean_from()
returns timestamptz language sql stable set search_path='' as $$
  select greatest(s.web_counts_from::timestamp at time zone 'Africa/Dar_es_Salaam', c.started)
  from public.progress_settings s cross join jojo_private.web_coverage c
  where s.web_counts_from is not null and c.started is not null
$$;
revoke all on function jojo_private.web_clean_from() from public,anon,authenticated,service_role;

-- F3's "out of stock but people are looking", worked out exactly as public.jojo_alerts
-- (20261222090000) does, so the Overview alert and this tab always name the same products:
-- product views in the last 168 hours and since midnight in Dar es Salaam, only after clean
-- counting began and outside test windows; stock available at the main location with the
-- effect of demo orders' stock movements taken back out. Whole shop, no page filters.
-- One row per product held at the main location (views 0 when none), so every row of the
-- tab reads stock the same way.
create function jojo_private.web_stock_views(p_stamp timestamptz)
returns table(product_id uuid, views_7d integer, views_today integer, available integer)
language sql stable set search_path='' as $$
  with clock as (
    select p_stamp as stamp,
      ((p_stamp at time zone 'Africa/Dar_es_Salaam')::date)::timestamp at time zone 'Africa/Dar_es_Salaam' as midnight,
      jojo_private.web_clean_from() as clean_from
  ), views as (
    select e.product_id,count(*)::integer as views_7d,
      (count(*) filter(where e.occurred_at>=k.midnight))::integer as views_today
    from clock k join public.web_events e
      on e.occurred_at>=k.stamp-interval '168 hours' and e.occurred_at>=k.clean_from and e.occurred_at<k.stamp
    where e.event='product_view'
      and not exists (select from jojo_private.web_exclusions x
        where x.starts_at<=e.occurred_at and x.ends_at>e.occurred_at)
    group by e.product_id
  ), movements as (
    select m.product_id,
      sum(case when o.channel='demo' then m.on_hand_delta-m.reserved_delta else 0 end) over timeline as demo_delta,
      row_number() over (partition by m.product_id order by m.occurred_at desc,m.created_at desc,m.id desc) as newest
    from public.inventory_movements m
    left join public.orders o on o.id=m.order_id
    cross join clock k
    where m.location_code='main' and m.occurred_at<k.stamp
    window timeline as (partition by m.product_id order by m.occurred_at,m.created_at,m.id)
  )
  select i.product_id,coalesce(v.views_7d,0),coalesce(v.views_today,0),
    (i.available-coalesce(d.demo_delta,0))::integer
  from public.inventory i
  left join views v on v.product_id=i.product_id
  left join movements d on d.product_id=i.product_id and d.newest=1
  where i.location_code='main'
$$;
revoke all on function jojo_private.web_stock_views(timestamptz) from public,anon,authenticated,service_role;

create function public.jojo_analytics_product_opportunities(
  p_from timestamptz,p_to timestamptz,p_category text default null,p_zone text default null,
  p_source text default null,p_device text default null,p_campaign text default null
) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  context jsonb := jojo_private.web_context(p_from,p_to);
  -- The Activity Log (price changes) is for the Owner and Manager only, as on Progress (S10).
  sees_activity boolean := public.jojo_admin_role() in ('owner','manager');
  result jsonb;
begin
  with cohort as materialized (
    select e.session_id,e.event,e.product_id
    from jojo_private.web_cohort(p_from,p_to,p_category,p_zone,p_source,p_device,p_campaign) e
    where e.event in ('product_view','cart_add','cart_remove') and (p_category is null or e.category=p_category)
  ), per_session as (
    select c.product_id,c.session_id,bool_or(c.event='product_view') as viewed,bool_or(c.event='cart_add') as added,
      count(*) filter(where c.event='cart_add') as adds,count(*) filter(where c.event='cart_remove') as removals
    from cohort c group by c.product_id,c.session_id
  ), activity as (
    select s.product_id,count(*) filter(where s.viewed) as viewed,
      count(*) filter(where s.viewed and s.added) as viewed_added,
      sum(s.adds) as adds,sum(s.removals) as removals
    from per_session s group by s.product_id
  ), bought as (
    -- Completed, paid orders by completion time, as in the products report, but never demo.
    select i.product_id,sum(i.quantity) as units
    from jojo_private.web_sales(p_from,p_to,p_category,p_zone,p_source,p_device,p_campaign) sale
    join public.orders o on o.id=sale.order_id and o.channel<>'demo'
    join public.order_items i on i.order_id=sale.order_id
    left join public.products p on p.id=i.product_id left join public.categories c on c.id=p.category_id
    where i.product_id is not null and (p_category is null or c.slug=p_category)
    group by i.product_id
  ), stock as (
    select * from jojo_private.web_stock_views(now())
  ), prices as (
    select a.entity_id as product_id,max(a.occurred_at) as changed_at
    from public.audit_events a
    where sees_activity and a.action='product.updated' and a.entity_table='products'
      and a.changed_fields && array['price_tzs','offer_price_tzs']
      and a.occurred_at>=p_from and a.occurred_at<p_to
    group by a.entity_id
  ), ids as (
    select a.product_id from activity a union select b.product_id from bought b
    union select s.product_id from stock s where s.views_7d>0
  )
  select jsonb_build_object('clean_from',jojo_private.web_clean_from(),
    'products',coalesce(jsonb_agg(jsonb_build_object(
        'product_id',p.id,'sku',p.sku,'name',concat_ws(' ',p.display_name,p.variant_label,p.pack_size_label),
        'viewed',coalesce(a.viewed,0),'viewed_added',coalesce(a.viewed_added,0),
        'adds',coalesce(a.adds,0),'removals',coalesce(a.removals,0),'units',coalesce(b.units,0),
        'available',s.available,
        'views_7d',coalesce(s.views_7d,0),'views_today',coalesce(s.views_today,0))
      || case when sees_activity then jsonb_build_object('price_changed_at',r.changed_at) else '{}'::jsonb end
      order by coalesce(a.viewed,0) desc,p.sku),'[]'::jsonb))
  into result
  from ids join public.products p on p.id=ids.product_id
  left join activity a on a.product_id=p.id
  left join bought b on b.product_id=p.id
  left join stock s on s.product_id=p.id
  left join prices r on r.product_id=p.id;
  return context || result;
end;
$$;
revoke execute on function public.jojo_analytics_product_opportunities(timestamptz,timestamptz,text,text,text,text,text)
  from public,anon,service_role;
grant execute on function public.jojo_analytics_product_opportunities(timestamptz,timestamptz,text,text,text,text,text)
  to authenticated;

notify pgrst, 'reload schema';
commit;
