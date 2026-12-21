-- ADMIN-LISTS 2c. Regular customers, one page at a time. S8's jojo_customer_rhythm()
-- stays the single source of the Owner/Manager check, the purchase rule, the due maths
-- and the consent flag; its full snapshot stays inside Postgres and only the requested
-- window crosses HTTP.
--
--   now    S8 "due today" or "overdue" (the old "Due to reorder" list)
--   soon   S8 "later", but already past the customer's usual interval: inside the 25%
--          allowance S8 waits before calling them due. No new cut-off in days.
--   later  every other regular customer, including "too early to tell"
begin;
create function public.jojo_customer_rhythm_page(
  p_q text default '', p_lanes text[] default '{}', p_sort text default 'due',
  p_page integer default 1, p_per integer default 25, p_view text default 'list',
  p_column text default null
) returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  snapshot jsonb := public.jojo_customer_rhythm();
  board boolean := p_view = 'board';
  lanes constant text[] := array['now','soon','later'];
  spaces constant text := U&'[[:space:]\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]+';
  needle text := regexp_replace(lower(coalesce(p_q,'')), spaces, '', 'g');
  result jsonb;
begin
  if p_page is null or p_page < 1 or p_per is null or p_per not in (10,25,50,100)
     or p_sort is null or p_sort not in ('due','name','most','recent')
     or p_view is null or p_view not in ('list','board')
     or p_lanes is null or not (p_lanes <@ lanes)
     or (p_column is not null and (not board or not p_column = any(lanes))) then
    raise invalid_parameter_value;
  end if;

  with found as (
    select r, original, r->>'status' as status,
      (r->>'daysSince')::integer as since, (r->>'intervalDays')::numeric as gap
    from jsonb_array_elements(snapshot->'customers') with ordinality as x(r, original)
    where needle = '' or strpos(regexp_replace(lower((r->>'name') || ' ' ||
      coalesce(r->>'displayPhone','') || ' ' || (r->>'phone')), spaces, '', 'g'), needle) > 0
  ), classified as materialized (
    select *, case when status in ('due','overdue') then 'now'
      when status = 'later' and since >= gap then 'soon' else 'later' end as lane
    from found
  ), ranked as materialized (
    select r, lane, row_number() over (
      partition by case when board then lane end
      order by
        case when p_sort = 'name' then lower(r->>'name') end,
        case when p_sort = 'most' then (r->>'orders')::integer end desc,
        case when p_sort = 'recent' then r->>'lastOrder' end desc,
        original
    ) as pos
    from classified where cardinality(p_lanes) = 0 or lane = any(p_lanes)
  ), lane_counts as (
    select s, count(r.r) as n from unnest(lanes) s left join ranked r on r.lane = s group by s
  ), bounds as (
    select least(case when board and p_column is null then 1 else p_page end,
      greatest(1,ceil(count(*)::numeric / p_per)))::integer as page
    from ranked where p_column is null or lane = p_column
  ), visible as (
    select r.r, r.lane, r.pos from ranked r cross join bounds b
    where (p_column is null or r.lane = p_column)
      and r.pos > (b.page::bigint - 1) * p_per and r.pos <= b.page::bigint * p_per
  )
  select (snapshot - 'customers') || jsonb_build_object(
    'regulars', jsonb_array_length(snapshot->'customers'),
    'total', (select count(*) from ranked), 'page', (select page from bounds),
    'counts', (select jsonb_object_agg(s, (select count(*) from classified c where c.lane = s))
      from unnest(lanes) s),
    'rows', coalesce((select jsonb_agg(r || jsonb_build_object('lane',lane) order by pos)
      from visible where not board), '[]'),
    'columns', coalesce((select jsonb_object_agg(s, jsonb_build_object('total', n, 'rows',
      coalesce((select jsonb_agg(r || jsonb_build_object('lane',lane) order by pos)
        from visible v where v.lane = s), '[]')))
      from lane_counts where board and (p_column is null or s = p_column)), '{}')
  ) into result;
  return result;
end;
$$;
revoke all on function public.jojo_customer_rhythm_page(text,text[],text,integer,integer,text,text)
  from public, anon, service_role;
grant execute on function public.jojo_customer_rhythm_page(text,text[],text,integer,integer,text,text) to authenticated;
notify pgrst,'reload schema';
commit;
