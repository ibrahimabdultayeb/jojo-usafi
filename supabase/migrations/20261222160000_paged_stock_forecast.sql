-- Keep S7 as the single source of staff checks, exclusions and forecast maths.
-- Its full snapshot stays inside Postgres. Only the requested window crosses HTTP.
begin;
create function public.jojo_stock_forecast_page(
  p_q text default '', p_stages text[] default '{}', p_sort text default 'priority',
  p_page integer default 1, p_per integer default 25, p_view text default 'list',
  p_column text default null, p_slow boolean default false
) returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  snapshot jsonb := public.jojo_stock_forecast();
  finance boolean := snapshot ? 'suppliers';
  board boolean := p_view = 'board';
  stages constant text[] := array['out','now','soon','stocked'];
  result jsonb;
begin
  if p_slow and not finance then raise insufficient_privilege; end if;
  if p_page is null or p_page < 1 or p_per is null or p_per not in (10,25,50,100)
     or p_sort is null or p_sort not in ('priority','name','sku','available')
     or p_view is null or p_view not in ('list','board')
     or p_stages is null or not (p_stages <@ stages)
     or (p_column is not null and (not board or not (p_column = any(stages)))) then
    raise invalid_parameter_value;
  end if;

  with active as (
    select r, (r->>'available')::integer as stock, (r->>'suggested')::numeric > 0 as suggested,
      r->>'orderBy' as deadline, (r->>'slow')::boolean as slow
    from jsonb_array_elements(snapshot->'rows') r
    where r->>'lifecycle' = 'active'
      and strpos(lower((r->>'name') || ' ' || (r->>'sku')),lower(btrim(coalesce(p_q,'')))) > 0
  ), classified as (
    select *, case when stock = 0 then 'out'
      when suggested and deadline <= (snapshot->>'today') then 'now'
      when suggested and deadline > (snapshot->>'today') then 'soon'
      else 'stocked' end as stage
    from active
  ), ranked as materialized (
    select r, stage, slow, row_number() over (
      partition by case when board then stage end
      order by
        case when p_sort = 'name' then lower(r->>'name') end,
        case when p_sort = 'available' then stock end nulls last,
        case when p_sort = 'priority' then
          case when suggested then 0 when stock = 0 then 1 when r->>'pace' is not null then 2 else 3 end end,
        case when p_sort = 'priority' then deadline end nulls first,
        case when p_sort = 'priority' then coalesce((r->>'views')::bigint,0) end desc,
        r->>'sku'
    ) as pos
    from classified
    where (cardinality(p_stages) = 0 or stage = any(p_stages)) and (not p_slow or slow)
  ), counts as (
    select s, count(pos) as n from unnest(stages) s left join ranked on stage = s group by s
  ), bounds as (
    select least(case when board and p_column is null then 1 else p_page end,
      greatest(1,ceil(count(*)::numeric / p_per)))::integer as page
    from ranked where p_column is null or stage = p_column
  ), visible as (
    select r, stage, pos from ranked cross join bounds
    where (p_column is null or stage = p_column)
      and pos > (page::bigint - 1) * p_per and pos <= page::bigint * p_per
  )
  select (snapshot - 'rows') || jsonb_build_object(
    'total', (select count(*) from ranked), 'page', (select page from bounds),
    'counts', (select jsonb_object_agg(s,n) from counts),
    'rows', coalesce((select jsonb_agg(r order by pos) from visible where not board), '[]'),
    'columns', coalesce((select jsonb_object_agg(s, coalesce(
      (select jsonb_agg(r order by pos) from visible where stage = s), '[]'))
      from counts where board and (p_column is null or s = p_column)), '{}')
  ) || case when finance then (
    select jsonb_build_object('slowCount',count(*),'slowValue',
      case when count(*) = count(r->>'stockValueTzs') then sum((r->>'stockValueTzs')::numeric) end)
    from ranked where slow
  ) else '{}'::jsonb end into result;
  return result;
end;
$$;
revoke all on function public.jojo_stock_forecast_page(text,text[],text,integer,integer,text,text,boolean)
  from public, anon, service_role;
grant execute on function public.jojo_stock_forecast_page(text,text[],text,integer,integer,text,text,boolean) to authenticated;
notify pgrst,'reload schema';
commit;
