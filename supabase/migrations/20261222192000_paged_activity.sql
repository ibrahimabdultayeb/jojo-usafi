-- ADMIN-LISTS 2c. The Activity Log, one page at a time, over the whole history.
-- Same sources and role rules as the old screen: order events for every staff role;
-- stock movements and audit records for Owner and Manager only (audit_events RLS
-- already admits only them; stock is limited here as the screen did). Reads go
-- through the caller's RLS.
--
-- Search must match the words on screen, which are translated. The server passes the
-- admin dictionary's labels in p_labels and this function builds the same sentence and
-- "recorded by" text the screen used to build in TypeScript (src/lib/admin/orders.ts
-- sentenceFor/actorFor and src/lib/admin/audit-activity.ts). Tests compare both.
begin;
create function public.jojo_activity_page(
  p_labels jsonb, p_q text default '', p_sources text[] default '{}',
  p_actors text[] default '{}', p_sort text default 'newest',
  p_page integer default 1, p_per integer default 25
) returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  l jsonb := p_labels;
  spaces constant text := U&'[[:space:]\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]+';
  edges constant text := U&'^[[:space:]\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]+|[[:space:]\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]+$';
  needle text := regexp_replace(lower(coalesce(p_q,'')), spaces, '', 'g');
  catalogue boolean;
  result jsonb;
begin
  if not public.jojo_is_staff() then raise insufficient_privilege; end if;
  catalogue := public.jojo_admin_role() in ('owner','manager');
  if l is null or jsonb_typeof(l) <> 'object' or jsonb_typeof(l->'stock') is distinct from 'array'
     or p_page is null or p_page < 1 or p_per is null or p_per not in (10,25,50,100)
     or p_sort is null or p_sort not in ('newest','oldest')
     or p_sources is null or not (p_sources <@ array['audit','orders','inventory'])
     or p_actors is null then
    raise invalid_parameter_value;
  end if;
  if not catalogue and p_sources && array['audit','inventory'] then
    raise insufficient_privilege using message = 'Owner or Manager required';
  end if;

  with events as (
    select e.*, regexp_replace(coalesce(e.summary,''), edges, '', 'g') as said,
      regexp_replace(coalesce(e.actor_label,''), edges, '', 'g') as label, o.order_number
    from public.order_events e left join public.orders o on o.id = e.order_id
  ), entries as materialized (
    select 'orders' as source, 1 as rank, 'order-' || e.id as key, e.occurred_at as at,
      coalesce(e.order_number || ' — ', '') || case
        when e.from_state = 'delivery_failed' and e.to_state = 'out_for_delivery' then l->>'sentAgain'
        when (l->'human') ? e.kind::text and e.said <> '' then e.said
        when (l->'arrived') ? e.to_state::text then l->'arrived'->>e.to_state::text
        when (l->'kinds') ? e.kind::text then l->'kinds'->>e.kind::text
        else l->>'updated' end as text,
      case when e.label <> '' and e.label not in ('system','checkout') then e.label
        when e.actor_type = 'customer' or e.label = 'checkout' then l->>'website'
        else 'Jojo Usafi' end as actor,
      e.order_id, null::text as sku, null::text as entity, null::text as entity_key,
      null::text[] as fields, null::jsonb as before_data, null::jsonb as after_data
    from events e
    union all
    select 'inventory', 2, 'stock-' || m.id, m.occurred_at,
      (select string_agg(case part->>'v'
          when 'name' then coalesce(p.display_name, l->>'product')
          when 'reason' then coalesce(m.reason, replace(m.kind::text, '_', ' '))
          when 'delta' then case when m.on_hand_delta > 0 then '+' else '' end || m.on_hand_delta
          when 'reserved' then case when m.reserved_delta > 0 then '+' else '' end || m.reserved_delta
          else part->>'t' end, '' order by n)
        from jsonb_array_elements(l->'stock') with ordinality s(part, n)),
      coalesce(m.actor_label, 'Jojo Usafi'),
      null, coalesce(p.sku, ''), null, null, null, null, null
    from public.inventory_movements m left join public.products p on p.id = m.product_id
    where catalogue
    union all
    select 'audit', 0, 'audit-' || a.id, a.occurred_at,
      coalesce(l->'actions'->>a.action, replace(replace(a.action, '.', ' '), '_', ' '))
        || coalesce(' — ' || nullif(concat_ws(' · ', nullif(p.display_name, ''), nullif(s.subject, '')), ''), ''),
      coalesce(a.actor_label, l->>'system'),
      null, null, a.entity_table, k.key, a.changed_fields, a.before_data, a.after_data
    from public.audit_events a
    left join public.products p on a.entity_table = 'products' and p.id = a.entity_id
    cross join lateral (select coalesce(p.sku, a.entity_key) as key) k
    cross join lateral (select case
        when a.entity_table = 'progress_goals' and k.key is not null
          and (l->'goals') ? (split_part(k.key, '/', 1) || '/' || split_part(k.key, '/', 2))
          then l->'goals'->>(split_part(k.key, '/', 1) || '/' || split_part(k.key, '/', 2))
        when a.entity_table = 'shop_settings' and k.key is not null and (l->'subjects') ? k.key
          then l->'subjects'->>k.key
        else k.key end as subject) s
    where catalogue and a.action <> 'order.delivery_retry'
  ), ranked as materialized (
    select x.*, row_number() over (order by
        case when p_sort = 'oldest' then at end asc,
        case when p_sort <> 'oldest' then at end desc, rank, key) as pos
    from entries x
    where (cardinality(p_sources) = 0 or source = any(p_sources))
      and (cardinality(p_actors) = 0 or actor = any(p_actors))
      and (needle = '' or strpos(regexp_replace(lower(text || ' ' || actor), spaces, '', 'g'), needle) > 0)
  ), bounds as (
    select least(p_page, greatest(1, ceil(count(*)::numeric / p_per)))::integer as page from ranked
  ), visible as (
    select r.* from ranked r cross join bounds b
    where r.pos > (b.page::bigint - 1) * p_per and r.pos <= b.page::bigint * p_per
  )
  select jsonb_build_object(
    'total', (select count(*) from ranked), 'page', (select page from bounds),
    'all', (select count(*) from entries),
    'actors', coalesce((select jsonb_agg(distinct actor) from entries), '[]'),
    'columns', '{}'::jsonb,
    'rows', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'key', key, 'source', source, 'at', at, 'text', text, 'by', actor,
        'orderId', order_id, 'sku', sku, 'entity', entity, 'entityKey', entity_key,
        'fields', fields)) || case when source = 'audit' then jsonb_build_object(
          'audit', true, 'before', before_data, 'after', after_data) else '{}'::jsonb end
      order by pos) from visible), '[]')
  ) into result;
  return result;
end;
$$;
revoke all on function public.jojo_activity_page(jsonb,text,text[],text[],text,integer,integer)
  from public, anon, service_role;
grant execute on function public.jojo_activity_page(jsonb,text,text[],text[],text,integer,integer) to authenticated;
notify pgrst,'reload schema';
commit;
