-- Reporting only. No event, order, first-tracking timestamp or retention change.
begin;

create table jojo_private.web_exclusions (
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text not null check (reason ~ '[^[:space:]]'),
  created_at timestamptz not null default statement_timestamp(),
  primary key (starts_at, ends_at),
  check (isfinite(starts_at) and isfinite(ends_at) and starts_at < ends_at)
);
alter table jojo_private.web_exclusions enable row level security;
revoke all on jojo_private.web_exclusions from public, anon, authenticated, service_role;

-- In a definer function current_user is the function owner. Check the calling
-- database role for maintenance, and the active staff profile for app callers.
create function public.jojo_add_web_exclusion(
  p_starts_at timestamptz, p_ends_at timestamptz, p_reason text
) returns void language plpgsql security definer set search_path='' as $$
begin
  if coalesce(nullif(current_setting('role'), 'none'), session_user::text) not in ('service_role','postgres')
     and public.jojo_admin_role() is distinct from 'owner' then
    raise insufficient_privilege using message='Owner access required';
  end if;
  insert into jojo_private.web_exclusions(starts_at,ends_at,reason)
    values(p_starts_at,p_ends_at,btrim(p_reason));
end;
$$;
revoke all on function public.jojo_add_web_exclusion(timestamptz,timestamptz,text)
  from public, anon, authenticated, service_role;
grant execute on function public.jojo_add_web_exclusion(timestamptz,timestamptz,text)
  to authenticated, service_role;

-- Include the previous period for comparisons. Never expose the reason.
create or replace function jojo_private.web_context(p_from timestamptz,p_to timestamptz)
returns jsonb language plpgsql stable set search_path='' as $$
begin
  if public.jojo_admin_role() is null then raise insufficient_privilege; end if;
  if p_from is null or p_to is null or not isfinite(p_from) or not isfinite(p_to) or p_from>=p_to
    then raise invalid_parameter_value using message='Invalid analytics range'; end if;
  return jsonb_build_object('tracking_since',(select started from jojo_private.web_coverage),
    'retained_from',now()-interval '13 months','refreshed_at',now(),
    'exclusions',coalesce((
      select jsonb_agg(jsonb_build_object('starts_at',x.starts_at,'ends_at',x.ends_at)
        order by x.starts_at,x.ends_at)
      from jojo_private.web_exclusions x
      where x.starts_at < p_to and x.ends_at > p_from-(p_to-p_from)
    ),'[]'::jsonb),
    'from',p_from,'to',p_to,'time_zone','Africa/Dar_es_Salaam');
end;
$$;

-- Discard events before deciding which sessions match category and zone.
create or replace function jojo_private.web_cohort(
  p_from timestamptz,p_to timestamptz,p_category text,p_zone text,p_source text,p_device text
) returns setof public.web_events language sql stable set search_path='' as $$
  with events as materialized (
    select e.* from public.web_events e where e.occurred_at>=p_from and e.occurred_at<p_to
      and not exists (select from jojo_private.web_exclusions x
        where e.occurred_at >= x.starts_at and e.occurred_at < x.ends_at)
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

-- The attribution lookup also reads raw events, sometimes before the selected
-- range. Keep the left join so unfiltered paid sales remain authoritative.
create or replace function jojo_private.web_sales(
  p_from timestamptz,p_to timestamptz,p_category text,p_zone text,p_source text,p_device text
) returns table(order_id uuid,phone text,completed timestamptz,net integer)
language sql stable set search_path='' as $$
  select o.id,o.customer_phone_e164,o.completed_at,o.subtotal_tzs-o.discount_tzs
  from public.orders o left join public.delivery_zones z on z.id=o.delivery_zone_id
  left join public.web_events e on e.order_id=o.id
    and not exists (select from jojo_private.web_exclusions x
      where e.occurred_at >= x.starts_at and e.occurred_at < x.ends_at)
  where o.state='completed' and o.payment_status='paid'
    and o.completed_at>=p_from and o.completed_at<p_to
    and (p_zone is null or z.slug=p_zone)
    and (p_source is null or e.source=p_source) and (p_device is null or e.device=p_device)
    and (p_category is null or exists(
      select from public.order_items i join public.products p on p.id=i.product_id
      join public.categories c on c.id=p.category_id where i.order_id=o.id and c.slug=p_category))
$$;

-- Look back across retained history for the first non-excluded landing.
create or replace function public.jojo_analytics_top_pages(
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
      where e.session_id=a.session_id and e.event='page_view'
        and not exists (select from jojo_private.web_exclusions x
          where e.occurred_at >= x.starts_at and e.occurred_at < x.ends_at)
      order by e.occurred_at,e.id limit 1
    ) first_page
    where first_page.occurred_at>=p_from and first_page.occurred_at<p_to
    group by first_page.path,first_page.locale order by sessions desc,path,locale limit 20
  )
  select jsonb_build_object('pages',coalesce(jsonb_agg(to_jsonb(r) order by sessions desc,path,locale),'[]'))
  into result from ranked r;
  return context || result;
end;
$$;

commit;
