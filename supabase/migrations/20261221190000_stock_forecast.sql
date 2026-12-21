-- S7. Keep the existing Owner-only shop_settings update policy. Managers
-- get a narrow audited write, never general permission to publish a website.
begin;
alter table public.shop_settings
  add column default_lead_time_days integer not null default 3 check (default_lead_time_days between 0 and 32767),
  add column stock_cover_target_days integer not null default 14 check (stock_cover_target_days between 1 and 32767);
alter table public.suppliers
  add column lead_time_days integer check (lead_time_days between 0 and 32767);

create function public.jojo_set_stock_forecast(
  p_lead integer default null, p_cover integer default null, p_supplier uuid default null
) returns void language plpgsql security definer set search_path = '' as $$
declare
  actor public.admin_profiles;
  prior jsonb;
  saved jsonb;
  label text;
begin
  select * into actor from public.admin_profiles
    where auth_user_id = auth.uid() and active and role in ('owner','manager');
  if not found then raise insufficient_privilege using message = 'Owner or Manager required'; end if;
  if p_supplier is null then
    label := 'Shop settings';
    select jsonb_build_object('default_lead_time_days',default_lead_time_days,
      'stock_cover_target_days',stock_cover_target_days) into strict prior
      from public.shop_settings where id for update;
    update public.shop_settings set default_lead_time_days=p_lead, stock_cover_target_days=p_cover
      where id returning jsonb_build_object('default_lead_time_days',default_lead_time_days,
        'stock_cover_target_days',stock_cover_target_days) into strict saved;
  else
    if p_cover is not null then raise invalid_parameter_value; end if;
    select code,jsonb_build_object('lead_time_days',lead_time_days) into strict label,prior
      from public.suppliers where id=p_supplier for update;
    update public.suppliers set lead_time_days=p_lead where id=p_supplier
      returning jsonb_build_object('lead_time_days',lead_time_days) into strict saved;
  end if;
  if saved is distinct from prior then
    insert into public.audit_events (action,entity_table,entity_id,entity_key,actor_type,
      actor_admin_id,actor_label,source,changed_fields,before_data,after_data)
    values ('stock.forecast_settings',case when p_supplier is null then 'shop_settings' else 'suppliers' end,
      p_supplier,label,'staff',actor.id,actor.full_name,'admin',
      array(select key from jsonb_each(saved) where value is distinct from prior->key),prior,saved);
  end if;
end;
$$;
revoke all on function public.jojo_set_stock_forecast(integer,integer,uuid) from public,anon,service_role;
grant execute on function public.jojo_set_stock_forecast(integer,integer,uuid) to authenticated;

-- One response keeps the settings and forecasts on one snapshot, avoids
-- PostgREST row limits and omits privileged fields entirely for order staff.
create function public.jojo_stock_forecast()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  staff public.admin_role := public.jojo_admin_role();
  finance boolean := staff in ('owner','manager');
  as_of constant timestamptz := statement_timestamp();
  today constant date := (as_of at time zone 'Africa/Dar_es_Salaam')::date;
  recent constant timestamptz := as_of - interval '672 hours';
  earlier constant timestamptz := as_of - interval '2160 hours';
  shop_lead integer;
  target integer;
  view_start timestamptz;
  report jsonb;
begin
  if staff is null then raise insufficient_privilege using message = 'Active staff required'; end if;
  select default_lead_time_days,stock_cover_target_days into strict shop_lead,target
    from public.shop_settings where id;
  select greatest(as_of-interval '168 hours',started) into view_start
    from jojo_private.web_coverage where started < as_of;
  if view_start is not null and (select range_agg(tstzrange(starts_at,ends_at))
      from jojo_private.web_exclusions) @> tstzrange(view_start,as_of) then
    view_start := null;
  end if;

  with movements as (
    -- Include balances carried into either window. A sale consumes a
    -- reservation, so use available, not physical stock. Undo demo deltas
    -- even on subsequent real movements, just as Progress does.
    select m.product_id,m.kind,m.occurred_at,lead(m.occurred_at,1,as_of) over timeline as until_at,
      m.on_hand_after-m.reserved_after-coalesce(sum(m.on_hand_delta-m.reserved_delta)
        filter(where o.channel='demo') over timeline,0) as balance
    from public.inventory_movements m left join public.orders o on o.id=m.order_id
    where m.location_code='main' and m.occurred_at<as_of
    window timeline as (partition by m.product_id order by m.occurred_at,m.created_at,m.id
                        rows between unbounded preceding and current row)
  ), exposure as (
    -- Integrate partial days. Do not credit time before the first receipt.
    select product_id,min(occurred_at) filter(where kind='receipt') as received,
      max(until_at) filter(where balance>0 and until_at>occurred_at) as last_available,
      sum(extract(epoch from until_at-greatest(occurred_at,recent)))
        filter(where balance>0 and until_at>recent) as seconds28,
      sum(extract(epoch from until_at-greatest(occurred_at,earlier)))
        filter(where balance>0 and until_at>earlier) as seconds90,
      bool_or(balance is null and until_at>earlier and until_at>occurred_at) as unknown
    from movements group by product_id
  ), sales as (
    select i.product_id,max(o.completed_at) as last_sale,
      sum(i.quantity) filter(where o.completed_at>=recent) as units28,
      sum(i.quantity) filter(where o.completed_at>=earlier) as units90
    from public.orders o join public.order_items i on i.order_id=o.id
    where o.channel<>'demo' and o.state='completed' and o.payment_status='paid'
      and o.completed_at<as_of
    group by i.product_id
  ), views as (
    select sku,count(*) as n from jojo_private.web_cohort(view_start,as_of,null,null,null,null,null)
    where event='product_view' group by sku
  ), sample as (
    select p.id,p.sku,p.lifecycle,concat_ws(' · ',p.display_name,nullif(p.variant_label,''),nullif(p.pack_size_label,'')) as name,
      i.available,coalesce(s.lead_time_days,shop_lead) as lead_days,
      case when i.available=0 and e.last_available<as_of
        then floor(extract(epoch from as_of-e.last_available)/86400) end as out_days,
      case when use90 then 90 else 28 end as window_days,
      coalesce(case when use90 then a.units90 else a.units28 end,0) as units,
      case when not e.unknown then coalesce(case when use90 then e.seconds90 else e.seconds28 end,0) end as seconds,
      case when view_start is not null and i.available=0 then coalesce(v.n,0) end as recorded_views,
      i.available>0 and e.received<=as_of-interval '720 hours'
        and (a.last_sale is null or a.last_sale<as_of-interval '720 hours') as slow,
      floor(extract(epoch from as_of-a.last_sale)/86400) as sale_age
    from public.products p
    join public.product_families f on f.id=p.family_id
    join public.brands b on b.id=p.brand_id
    left join public.suppliers s on s.id=coalesce(p.supplier_id,f.supplier_id,b.supplier_id)
    left join public.inventory i on i.product_id=p.id and i.location_code='main'
    left join exposure e on e.product_id=p.id
    left join sales a on a.product_id=p.id
    left join views v on v.sku=p.sku
    cross join lateral (select coalesce(e.seconds28,0)=0 and i.available=0 as use90) w
  ), forecast as (
    select x.*,
      case when seconds>=604800 and units>=5 and available is not null then units*86400::numeric/seconds end as pace,
      case when seconds>=604800 and units>=5 then available*seconds/(units*86400::numeric) end as days_left
    from sample x
  )
  select jsonb_build_object('today',today,'defaultLead',shop_lead,'cover',target,
    'rows',coalesce(jsonb_agg(jsonb_build_object(
      'product_id',r.id,'sku',r.sku,'name',r.name,'lifecycle',r.lifecycle,
      'available',r.available,'leadDays',r.lead_days,'outDays',r.out_days,
      'windowDays',r.window_days,'units',r.units,'inStockDays',r.seconds/86400,
      'pace',r.pace,'daysLeft',r.days_left,'runOut',today+floor(r.days_left)::integer,
      'orderBy',today+floor(r.days_left)::integer-r.lead_days,
      'suggested',case when r.pace is not null then
        greatest(0,ceil(r.units*86400::numeric*(r.lead_days+target)/r.seconds)-r.available) end,
      'views',r.recorded_views)
      || case when finance then jsonb_build_object(
        'slow',coalesce(r.slow,false),'lastSaleDays',r.sale_age,
        'stockValueTzs',r.available::bigint*(select c.unit_cost_tzs from public.product_costs c
          where c.product_id=r.id and c.effective_from<=as_of
          order by c.effective_from desc,c.created_at desc,c.id desc limit 1))
        else '{}'::jsonb end order by r.sku),'[]'::jsonb))
    into report from forecast r;

  if finance then
    report := report || jsonb_build_object('suppliers',coalesce((
      select jsonb_agg(jsonb_build_object('id',id,'name',name,'lead',lead_time_days) order by name)
      from public.suppliers), '[]'::jsonb));
  end if;
  return report;
end;
$$;
revoke all on function public.jojo_stock_forecast() from public,anon,service_role;
grant execute on function public.jojo_stock_forecast() to authenticated;
notify pgrst,'reload schema';
commit;
