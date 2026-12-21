-- Only staff, using the caller's RLS. Rank narrow IDs first, then project
-- card fields and sum line quantities for the requested window only.
begin;
create function public.jojo_order_page(
  p_issues boolean, p_filters jsonb, p_sort text, p_page integer, p_per integer,
  p_view text, p_column text default null
) returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  board boolean := p_view = 'board';
  lanes text[] := case when p_issues then array['open','resolved'] else
    array['new','confirmed','preparing','out_for_delivery','completed','exceptions'] end;
  needle text := regexp_replace(lower(coalesce(p_filters->>'q','')), U&'[[:space:]\00A0\FEFF\2007\202F]+', '', 'g');
  first_day timestamptz := (p_filters->>'since')::timestamptz;
  range_from timestamptz := (p_filters->>'from')::timestamptz;
  range_to timestamptz := (p_filters->>'to')::timestamptz;
  finance boolean;
  result jsonb;
begin
  if not public.jojo_is_staff() then raise insufficient_privilege; end if;
  finance := public.jojo_manages_catalogue();
  if p_issues is null or p_filters is null or jsonb_typeof(p_filters) <> 'object'
    or p_page is null or p_page < 1 or p_per is null or p_per not in (10,25,50,100)
    or p_sort is null or (p_sort not in ('newest','oldest') and (p_issues or p_sort <> 'total'))
    or p_view is null or p_view not in ('list','board')
    or (p_column is not null and (not board or not p_column = any(lanes))) then
    raise invalid_parameter_value;
  end if;

  with matching as materialized (
    select o.id, o.placed_at as stamp, o.total_tzs as amount, o.state::text as stage,
      case o.state when 'awaiting_confirmation' then 'new' when 'cancelled' then 'exceptions'
        when 'delivery_failed' then 'exceptions' else o.state::text end as lane
    from public.orders o
    where not p_issues and (needle = '' or strpos(regexp_replace(lower(o.order_number || o.customer_name ||
        coalesce(o.customer_phone_display,o.customer_phone_e164)), U&'[[:space:]\00A0\FEFF\2007\202F]+', '', 'g'),needle) > 0)
      and (not p_filters ? 'zone' or (p_filters->'zone') ? o.delivery_zone_name)
      and (not p_filters ? 'payment' or (p_filters->'payment') ? o.payment_status::text)
      and (not p_filters ? 'method' or (o.payment_status = 'paid' and (p_filters->'method') ? o.payment_method::text))
      and (first_day is null or o.placed_at >= first_day)
      and (not p_filters ? 'sku' or exists (select from public.order_items item
        where item.order_id = o.id and item.sku = p_filters->>'sku'))
      and (range_from is null or case p_filters->>'by'
        when 'placed' then case when o.state <> 'cancelled' then o.placed_at end
        when 'paid' then case when o.state <> 'cancelled' then o.paid_at end
        when 'completed' then case when o.state = 'completed' then o.completed_at end
        when 'failed' then case when o.state = 'delivery_failed' then o.failed_at end
        when 'cancelled' then case when o.state = 'cancelled' then o.cancelled_at end
      end <@ tstzrange(range_from,range_to,'[)'))
    union all
    select i.id, i.created_at, null, i.status, i.status
    from public.order_issues i join public.orders o on o.id = i.order_id
    where p_issues and (board or i.status = 'open')
      and (not p_filters ? 'filter' or (p_filters->'filter') ? i.kind::text)
      and (needle = '' or strpos(regexp_replace(lower(o.order_number ||
        coalesce(p_filters->'labels'->>i.kind::text,'') || i.message), U&'[[:space:]\00A0\FEFF\2007\202F]+', '', 'g'),needle) > 0)
  ), ranked as materialized (
    select id,lane,row_number() over (partition by case when board then lane end
      order by case when p_sort = 'total' then amount end desc,
        case when p_sort = 'oldest' then stamp end,
        case when p_sort <> 'oldest' then stamp end desc, id) as pos
    from matching where p_issues or not p_filters ? 'stage' or (p_filters->'stage') ? stage
  ), counts as (
    select s, count(r.id) as n from unnest(lanes) s left join ranked r on r.lane = s group by s
  ), bounds as (
    select least(case when board and p_column is null then 1 else p_page end,
      greatest(1,ceil(count(*)::numeric / p_per)))::integer as page
    from ranked where p_column is null or lane = p_column
  ), visible as materialized (
    select r.* from ranked r cross join bounds
    where (p_column is null or lane = p_column)
      and pos > (page::bigint - 1) * p_per and pos <= page::bigint * p_per
  ), cards as materialized (
    select v.lane, v.pos, jsonb_build_object('id',v.id,'number',o.order_number,
      'name',o.customer_name,'zone',o.delivery_zone_name,'channel',o.channel) ||
      case when not p_issues or finance then jsonb_build_object('total',o.total_tzs) else '{}'::jsonb end ||
      case when p_issues then jsonb_build_object('orderId',o.id,'kind',i.kind,
        'message',i.message,'status',i.status,'at',i.created_at)
      else jsonb_build_object('stage',o.state,'placed',o.placed_at,
        'phone',coalesce(o.customer_phone_display,o.customer_phone_e164),
        'stockReservationReleased',o.reservation_released_at is not null,
        'items',(select coalesce(sum(quantity),0) from public.order_items where order_id = o.id),
        'paid',o.payment_status = 'paid' and o.payment_method is not null,
        'cash',case when o.payment_status = 'paid' and o.payment_method is not null then o.payment_method = 'cash'
          else o.payment_preference = 'cash_on_delivery' end) end as card
    from visible v left join public.order_issues i on p_issues and i.id = v.id
    join public.orders o on o.id = case when p_issues then i.order_id else v.id end
  )
  select jsonb_build_object(
    'total',(select count(*) from ranked), 'page',(select page from bounds),
    'rows',coalesce((select jsonb_agg(card order by pos) from cards where not board),'[]'),
    'columns',coalesce((select jsonb_object_agg(s,jsonb_build_object('total',n,'rows',
      coalesce((select jsonb_agg(card order by pos) from cards where lane = s),'[]')))
      from counts where board and (p_column is null or s = p_column)),'{}')
  ) || case when p_issues then '{}'::jsonb else jsonb_build_object(
    'all',(select count(*) from public.orders),
    'zones',coalesce((select jsonb_agg(distinct delivery_zone_name) from public.orders),'[]'),
    'oldest',(select id from public.orders where state in ('new','awaiting_confirmation') order by placed_at,id limit 1),
    'awaiting',exists(select from public.orders where state = 'awaiting_confirmation'),
    'counts',coalesce((select jsonb_object_agg(stage,n) from
      (select stage,count(*) n from matching group by stage) c),'{}')
  ) end into result;
  return result;
end;
$$;
revoke all on function public.jojo_order_page(boolean,jsonb,text,integer,integer,text,text)
  from public, anon, service_role;
grant execute on function public.jojo_order_page(boolean,jsonb,text,integer,integer,text,text) to authenticated;
notify pgrst,'reload schema';
commit;
