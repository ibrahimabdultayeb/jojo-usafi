-- ADMIN-LISTS 2c. The Customers list, one page at a time, for every staff role.
-- Reads through the caller's RLS exactly like the old loader (customers and orders
-- are staff-readable); spend is returned only to Owner and Manager. The Board is
-- Owner/Manager only and takes "due" from S8's jojo_customer_rhythm(), so a customer
-- is due here exactly when Regular customers says so.
--
--   new        exactly one paid, completed, non-demo order (S8's purchase rule)
--   returning  two or more, not yet due (S8 "later" or "too early to tell")
--   due        S8 "due today" or "overdue"
--   quiet      still no order at twice S8's due point (a second missed reorder)
-- Customers with no paid, completed order are not on the Board; "outside" counts them.
-- Board cards show S8's basis (paid, completed orders); List rows keep the old counts.
begin;
create function public.jojo_customer_page(
  p_q text default '', p_groups text[] default '{}', p_sort text default 'newest',
  p_page integer default 1, p_per integer default 25, p_view text default 'list',
  p_column text default null
) returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  board boolean := p_view = 'board';
  lanes constant text[] := array['new','returning','due','quiet'];
  spaces constant text := U&'[[:space:]\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]+';
  needle text := regexp_replace(lower(coalesce(p_q,'')), spaces, '', 'g');
  finance boolean;
  rhythm jsonb := '[]'::jsonb;
  result jsonb;
begin
  if not public.jojo_is_staff() then raise insufficient_privilege; end if;
  finance := public.jojo_admin_role() in ('owner','manager');
  if p_page is null or p_page < 1 or p_per is null or p_per not in (10,25,50,100)
     or p_sort is null or p_sort not in ('newest','oldest','name','most')
     or p_view is null or p_view not in ('list','board')
     or p_groups is null or not (p_groups <@ array['none','first','repeat'])
     or (p_column is not null and (not board or not p_column = any(lanes))) then
    raise invalid_parameter_value;
  end if;
  if board then
    if not finance then raise insufficient_privilege using message = 'Owner or Manager required'; end if;
    rhythm := public.jojo_customer_rhythm()->'customers';
  end if;

  with counts as materialized (
    -- The old screen counted every order and summed completed totals.
    select o.customer_id as id, count(*) as orders,
      coalesce(sum(o.total_tzs) filter (where o.state = 'completed'),0) as spend
    from public.orders o where o.customer_id is not null group by o.customer_id
  ), paid as materialized (
    select o.customer_phone_e164 as phone, count(*) as n, max(o.completed_at) as last
    from public.orders o
    where board and o.state = 'completed' and o.payment_status = 'paid'
      and o.channel <> 'demo' and o.completed_at < statement_timestamp()
    group by o.customer_phone_e164
  ), regulars as (
    select r->>'phone' as phone, r->>'status' as status, r->>'dueDate' as due_date,
      (r->>'daysSince')::integer as since,
      (r->>'dueDate')::date - (r->>'lastOrder')::date as due_after
    from jsonb_array_elements(rhythm) r
  ), matching as materialized (
    select c.id, c.full_name as name, coalesce(c.phone_display, c.phone_e164) as phone,
      c.last_ordered_at as last, coalesce(k.orders,0) as orders, coalesce(k.spend,0) as spend,
      c.full_name like 'DEMO · %' and c.phone_e164 ~ '^\+2557000000[0-9]{2}$' as demo,
      g.status, g.due_date, p.n as paid_orders, p.last as paid_last,
      case when not board then null
        when g.status in ('due','overdue') and g.since >= 2 * g.due_after then 'quiet'
        when g.status in ('due','overdue') then 'due'
        when g.phone is not null then 'returning'
        when p.n = 1 then 'new' end as lane
    from public.customers c
    left join counts k on k.id = c.id
    left join paid p on p.phone = c.phone_e164
    left join regulars g on g.phone = c.phone_e164
    where (needle = '' or strpos(regexp_replace(lower(c.full_name || ' ' ||
        coalesce(c.phone_display, c.phone_e164)), spaces, '', 'g'), needle) > 0)
      and (cardinality(p_groups) = 0 or (case when coalesce(k.orders,0) = 0 then 'none'
        when k.orders = 1 then 'first' else 'repeat' end) = any(p_groups))
  ), ranked as materialized (
    select m.*, row_number() over (
      partition by case when board then lane end
      order by
        case when p_sort = 'name' then lower(name) end,
        case when p_sort = 'name' then phone end,
        case when p_sort = 'most' then orders end desc,
        case when p_sort = 'oldest' then last end asc nulls last,
        last desc nulls last, id
    ) as pos
    from matching m where not board or lane is not null
  ), lane_counts as (
    select s, count(r.id) as n from unnest(lanes) s left join ranked r on r.lane = s group by s
  ), bounds as (
    select least(case when board and p_column is null then 1 else p_page end,
      greatest(1,ceil(count(*)::numeric / p_per)))::integer as page
    from ranked where p_column is null or lane = p_column
  ), visible as (
    select r.* from ranked r cross join bounds b
    where (p_column is null or r.lane = p_column)
      and r.pos > (b.page::bigint - 1) * p_per and r.pos <= b.page::bigint * p_per
  ), cards as (
    select v.lane, v.pos, jsonb_build_object('id',v.id,'name',v.name,'phone',v.phone,
      'orders',v.orders,'lastOrder',v.last,'demo',v.demo)
      || case when finance then jsonb_build_object('spendTzs',v.spend) else '{}'::jsonb end
      -- Board cards speak S8's language: paid, completed orders and the last completion.
      || case when board then jsonb_build_object('status',v.status,'dueDate',v.due_date,
        'paidOrders',v.paid_orders,'paidLast',v.paid_last) else '{}'::jsonb end
      as card
    from visible v
  )
  select jsonb_build_object(
    'total', (select count(*) from ranked), 'page', (select page from bounds),
    'all', (select count(*) from public.customers),
    'outside', case when board then (select count(*) from matching where lane is null) else 0 end,
    'rows', coalesce((select jsonb_agg(card order by pos) from cards where not board), '[]'),
    'columns', coalesce((select jsonb_object_agg(s, jsonb_build_object('total', n, 'rows',
      coalesce((select jsonb_agg(card order by pos) from cards where lane = s), '[]')))
      from lane_counts where board and (p_column is null or s = p_column)), '{}')
  ) into result;
  return result;
end;
$$;
revoke all on function public.jojo_customer_page(text,text[],text,integer,integer,text,text)
  from public, anon, service_role;
grant execute on function public.jojo_customer_page(text,text[],text,integer,integer,text,text) to authenticated;
notify pgrst,'reload schema';
commit;
