-- Analytics S15: the buying steps split by one dimension (plan F13), where visitors leave
-- (exit pages) and checkouts started with a cart but never sent (plan F15).
--
-- Additive and read-only: no table, event, ingestion or existing report changes. Both
-- functions read the shared cohort (jojo_private.web_cohort), so test windows (S0b) and
-- the tagged-link filter (S0c) apply exactly as in every other report. Staff devices and
-- automated browsers (S0a) are refused by the tracker and never reach web_events.
begin;

-- One row per session in the cohort. The four funnel flags use the SAME strict-order rule
-- as public.jojo_analytics_funnel (20261221180000), copied verbatim, so every split adds up
-- to that report. Each session has one first-touch group value, so groups never overlap.
create function jojo_private.web_funnel_sessions(
  p_from timestamptz,p_to timestamptz,p_category text,p_zone text,p_source text,p_device text,
  p_campaign text default null
) returns table(session_id text,source text,device text,locale text,campaign text,
  viewed boolean,added boolean,checked_out boolean,placed boolean,
  cart_checkout boolean,ordered boolean,exit_path text)
language sql stable set search_path='' as $$
  with cohort as materialized (
    select * from jojo_private.web_cohort(p_from,p_to,p_category,p_zone,p_source,p_device,p_campaign)
  ), steps as materialized (
    select c.session_id,c.event,row_number() over(partition by c.session_id order by c.occurred_at,c.id) as pos
    from cohort c where c.event in ('product_view','cart_add','checkout_start','order_placed')
  ), viewed as (
    select s.session_id,min(s.pos) as at_view from steps s where s.event='product_view' group by s.session_id
  ), added as (
    select s.session_id,min(s.pos) as at_add from steps s join viewed v using(session_id)
    where s.event='cart_add' and s.pos>v.at_view group by s.session_id
  ), checkout as (
    select s.session_id,min(s.pos) as at_checkout from steps s join added a using(session_id)
    where s.event='checkout_start' and s.pos>a.at_add group by s.session_id
  ), placed as (
    select distinct s.session_id from steps s join checkout k using(session_id)
    where s.event='order_placed' and s.pos>k.at_checkout
  ), cart_checkout as (
    -- F15: a checkout start after a cart add in the same session, whether or not a
    -- product page was opened first (an add from the shop grid counts too).
    select distinct s.session_id from steps s where s.event='checkout_start'
      and exists (select from steps a where a.session_id=s.session_id and a.event='cart_add' and a.pos<s.pos)
  ), ordered as (
    select distinct c.session_id from cohort c where c.event='order_placed'
  ), first_touch as (
    select distinct on (c.session_id) c.session_id,c.source,c.device,c.locale,c.campaign
    from cohort c order by c.session_id,c.occurred_at,c.id
  ), last_seen as (
    -- The page of the session's last retained event. Every product page is one group.
    select distinct on (c.session_id) c.session_id,
      case when c.path like '/product%' then '/product' else c.path end as exit_path
    from cohort c order by c.session_id,c.occurred_at desc,c.id desc
  )
  select f.session_id,f.source,f.device,f.locale,f.campaign,
    v.session_id is not null,a.session_id is not null,k.session_id is not null,p.session_id is not null,
    cc.session_id is not null,o.session_id is not null,l.exit_path
  from first_touch f
  join last_seen l using(session_id)
  left join viewed v using(session_id)
  left join added a using(session_id)
  left join checkout k using(session_id)
  left join placed p using(session_id)
  left join cart_checkout cc using(session_id)
  left join ordered o using(session_id)
$$;
revoke all on function jojo_private.web_funnel_sessions(timestamptz,timestamptz,text,text,text,text,text)
  from public,anon,authenticated,service_role;

-- p_dimension: 'source', 'device', 'locale' (the language the visit began in) or
-- 'campaign' (first-touch tagged link; untagged visits form the group 'untagged').
-- A group with fewer than 30 sessions (plan F13, the §3.2 rate minimum) is merged into
-- 'other', which lists the merged values in 'members'. Groups plus other always add up
-- to jojo_analytics_funnel and to the overview's sessions for the same filters.
-- 'exits' counts sessions with no order by the page they were last on (plan F13).
-- 'checkout_with_cart' and 'abandoned' are F15: abandoned = no order in the session.
create function public.jojo_analytics_funnel_by(
  p_from timestamptz,p_to timestamptz,p_dimension text,p_category text default null,p_zone text default null,
  p_source text default null,p_device text default null,p_campaign text default null
) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  context jsonb := jojo_private.web_context(p_from,p_to);
  min_sessions constant integer := 30;
  result jsonb;
begin
  if p_dimension is null or p_dimension not in ('source','device','locale','campaign') then
    raise invalid_parameter_value using message='Invalid funnel dimension';
  end if;
  with sessions as materialized (
    select s.*,case p_dimension when 'source' then s.source when 'device' then s.device
      when 'locale' then s.locale else coalesce(s.campaign,'untagged') end as grp
    from jojo_private.web_funnel_sessions(p_from,p_to,p_category,p_zone,p_source,p_device,p_campaign) s
  ), sized as (
    select grp,count(*) as n from sessions group by grp
  ), counted as (
    select case when z.n>=min_sessions then s.grp end as named,
      count(*) as sessions,
      count(*) filter(where s.viewed) as product_view,
      count(*) filter(where s.added) as cart_add,
      count(*) filter(where s.checked_out) as checkout_start,
      count(*) filter(where s.placed) as order_placed,
      count(*) filter(where s.cart_checkout) as checkout_with_cart,
      count(*) filter(where s.cart_checkout and not s.ordered) as abandoned
    from sessions s join sized z using(grp)
    group by 1
  ), exits as (
    select exit_path as path,count(*) as sessions from sessions where not ordered group by exit_path
  )
  select jsonb_build_object(
    'dimension',p_dimension,'min_sessions',min_sessions,
    'groups',coalesce((select jsonb_agg(jsonb_build_object('group',named,'sessions',sessions,
        'product_view',product_view,'cart_add',cart_add,'checkout_start',checkout_start,
        'order_placed',order_placed,'checkout_with_cart',checkout_with_cart,'abandoned',abandoned)
      order by sessions desc,named) from counted where named is not null),'[]'::jsonb),
    'other',(select jsonb_build_object('sessions',sessions,
        'product_view',product_view,'cart_add',cart_add,'checkout_start',checkout_start,
        'order_placed',order_placed,'checkout_with_cart',checkout_with_cart,'abandoned',abandoned,
        'members',(select jsonb_agg(grp order by n desc,grp) from sized where n<min_sessions))
      from counted where named is null),
    'exits',coalesce((select jsonb_agg(jsonb_build_object('path',path,'sessions',sessions)
      order by sessions desc,path) from exits),'[]'::jsonb))
  into result;
  return context || result;
end;
$$;
revoke execute on function public.jojo_analytics_funnel_by(timestamptz,timestamptz,text,text,text,text,text,text)
  from public,anon,service_role;
grant execute on function public.jojo_analytics_funnel_by(timestamptz,timestamptz,text,text,text,text,text,text)
  to authenticated;

notify pgrst, 'reload schema';
commit;
