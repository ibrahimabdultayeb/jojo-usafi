-- Products and Inventory share one snapshot. Invoker rights preserve staff RLS.
create function public.jojo_catalogue_page(
  p_list text, p_q text default '', p_filters text[] default '{}',
  p_brands text[] default '{}', p_categories text[] default '{}',
  p_sort text default 'name', p_view text default 'list', p_page integer default 1,
  p_per integer default 25, p_column text default null
) returns jsonb
language plpgsql stable security invoker set search_path = public, pg_temp as $$
declare
  products_list boolean := p_list = 'products';
  lanes text[] := case when products_list then array['active','hidden','archived']
                       else array['out','low','healthy'] end;
  needle text := regexp_replace(lower(coalesce(p_q,'')), '[[:space:]]', '', 'g');
  result jsonb;
begin
  if (public.jojo_admin_role() in ('owner','manager')) is not true then
    raise insufficient_privilege;
  end if;
  if (p_list in ('products','inventory') and p_per in (10,25,50,100) and p_page >= 1
      and p_view in ('list','board')
      and (p_column is null or (p_view = 'board' and p_column = any(lanes)))
      and (p_sort in ('name','sku','available') or
        (products_list and p_sort in ('catalogue','price')) or
        (not products_list and p_sort = 'reserved'))) is not true then
    raise invalid_parameter_value;
  end if;

  with catalogue as materialized (
    select p.id,p.sku,p.display_name as name,p.ean,p.itf14,
      coalesce(p.pack_size_label,'') as pack, b.name as brand, c.name as category,
      p.price_tzs,p.offer_price_tzs,p.low_stock_threshold as threshold,
      p.lifecycle,p.storefront_visible as visible,
      coalesce(i.on_hand,0) as stock,coalesce(i.reserved,0) as reserved,coalesce(i.available,0) as available,
      m.storage_bucket,m.storage_path,
      products_list and not exists (
        select from public.product_costs pc where pc.product_id=p.id and pc.effective_from <= now()
      ) as missing_cost
    from public.products p
    join public.brands b on b.id=p.brand_id
    join public.categories c on c.id=p.category_id
    left join public.inventory i on i.product_id=p.id and i.location_code='main'
    left join public.product_media pm on pm.product_id=p.id and pm.role='primary'
    left join public.media_assets m on m.id=pm.media_id
  ), facets as (
    select count(*) as size, coalesce(array_agg(distinct brand),'{}') as brands,
      coalesce(array_agg(distinct category),'{}') as categories
    from catalogue
  ), context_rows as materialized (
    -- Preserve the two original search field orders, including matches across spaces.
    -- Inventory additionally accepts a category search. Wildcards are literal.
    select a.*, case when products_list then
        case when lifecycle='archived' then 'archived'
             when lifecycle='active' and visible then 'active' else 'hidden' end
      else level end as lane,
      array_remove(case when products_list then array[
        case when available <= threshold or not visible or storage_path is null then 'attention' end,
        case when level='low' then 'low-stock' end,
        case when level='out' then 'out-of-stock' end,
        case when not visible then 'hidden' end,
        case when storage_path is null then 'missing-image' end,
        case when missing_cost then 'no-cost' end
      ] else array[level,case when reserved>0 then 'reserved' end] end,null) as tags
    from catalogue a cross join facets f
    cross join lateral (select case when available=0 then 'out'
      when available <= threshold then 'low' else 'healthy' end as level) s
    where (not (f.brands && p_brands) or brand=any(p_brands))
      and (not products_list or not (f.categories && p_categories) or category=any(p_categories))
      and (needle='' or strpos(regexp_replace(lower(case when products_list then
        concat(name,sku,brand,pack,category,ean,itf14)
        else concat(sku,name,brand,pack,ean,itf14,category) end),'[[:space:]]','','g'),needle)>0)
  ), matches as materialized (
    select * from context_rows where cardinality(p_filters)=0 or tags && p_filters
  ), totals as (
    select l.lane,count(m.id) as n from unnest(lanes) l(lane)
      left join matches m using(lane) group by l.lane
  ), bounds as (
    select sum(n)::int as total, jsonb_object_agg(lane,n) as counts,
      case when p_view='board' and p_column is null then 1
        else least(p_page,greatest(1,ceil(sum(n) filter (where p_column is null or lane=p_column)/p_per)))::int end as page
    from totals
  ), ranked as (
    select m.*, row_number() over (
      partition by case when p_view='board' then lane end
      order by
        case when p_sort='reserved' then reserved end desc,
        case when p_sort='available' then available end,
        case when p_sort='price' then coalesce(offer_price_tzs,price_tzs) end,
        case when p_sort='name' or (not products_list and p_sort<>'sku') then name end collate "en-x-icu",
        case when not products_list and p_sort<>'sku' then pack end collate "en-x-icu",
        case when p_sort='sku' then sku end collate "en-x-icu",
        sku,id
      ) as pos
    from matches m where p_column is null or lane=p_column
  ), sliced as (
    select r.*,p.updated_at,p.featured,p.best_seller,p.category_id,p.slug
    from ranked r join public.products p on p.id=r.id cross join bounds b
    where pos between (b.page-1)*p_per+1 and b.page::bigint*p_per
  )
  select jsonb_build_object(
    'size',f.size,'brands',f.brands,'categories',f.categories,
    'context',(select count(*) from context_rows),
    'statuses',coalesce((select jsonb_object_agg(tag,n) from (
      select tag,count(*) n from context_rows cross join lateral unnest(tags) tag group by tag
    ) t),'{}'),
    'total',b.total,'page',b.page,'counts',b.counts,
    'records',coalesce((select jsonb_agg((to_jsonb(s)-'tags'-'pos') order by pos) from sliced s),'[]')
  ) into result from facets f cross join bounds b;

  if (result->>'size')::bigint = 0 and (exists(select from public.products) or exists(select from public.product_shelf)) then
    raise exception 'Cannot verify an empty catalogue';
  end if;
  return result;
end $$;

revoke all on function public.jojo_catalogue_page from public, anon;
grant execute on function public.jojo_catalogue_page to authenticated;
