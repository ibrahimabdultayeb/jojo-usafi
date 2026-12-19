begin;

-- Keep dispatch on the same service-only lifecycle boundary. Lock before
-- checking the version: a second click may arrive after another failed trip.
-- A first dispatch has no failure key. A retry uses (order_id, failed_at).
create function public.jojo_dispatch_order(
  p_order_id uuid, p_actor_admin_id uuid, p_failed_at timestamptz default null
)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  prior public.orders;
  staff_name text;
  result jsonb;
begin
  select full_name into staff_name from public.admin_profiles
    where id = p_actor_admin_id and active;
  if not found then raise insufficient_privilege using message = 'Active staff access required.'; end if;

  select * into strict prior from public.orders where id = p_order_id for update;
  if prior.state = 'delivery_failed' or p_failed_at is not null then
    if p_failed_at is null or prior.failed_at is distinct from p_failed_at
       or prior.state not in ('delivery_failed', 'out_for_delivery') then
      raise exception 'The delivery has changed. Reload the order before sending it again.'
        using errcode = 'check_violation';
    end if;
  end if;

  -- A written-off order cannot be dispatched. Also check each line against
  -- its own unconsumed ledger balance, never another customer's reservation.
  if prior.state = 'delivery_failed' and (
    prior.reservation_released_at is not null
    or not exists (select from public.order_items where order_id = p_order_id)
    or exists (
      select from public.order_items i
      where i.order_id = p_order_id and i.quantity is distinct from (
        select sum(m.reserved_delta) from public.inventory_movements m
        where m.order_id = i.order_id and m.product_id = i.product_id and m.location_code = 'main'
      )
    )
  ) then
    raise exception 'The items are no longer reserved. Check the order history before arranging a replacement.'
      using errcode = 'check_violation';
  end if;

  -- This owns the state machine, dispatch timestamp, duplicate check and
  -- attributed order event. Dispatch never moves stock or records payment.
  result := public.jojo_advance_order(p_order_id, 'out_for_delivery', p_actor_admin_id);
  if prior.state = 'delivery_failed' then
    insert into public.audit_events (
      action, entity_table, entity_id, entity_key, actor_type, actor_admin_id, actor_label,
      source, changed_fields, before_data, after_data, request_id
    ) values (
      'order.delivery_retry', 'orders', prior.id, prior.order_number, 'staff', p_actor_admin_id,
      staff_name, 'admin', array['state'], jsonb_build_object('state', prior.state),
      jsonb_build_object('state', 'out_for_delivery'), prior.id::text || '/' || extract(epoch from p_failed_at)::text
    );
  end if;
  return result;
end;
$$;
revoke all on function public.jojo_dispatch_order(uuid, uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.jojo_dispatch_order(uuid, uuid, timestamptz) to service_role;

-- Only the settings trigger observes this transaction-local flag. Restore the
-- prior value immediately after each UPDATE, before any other write. If the
-- UPDATE raises, PostgreSQL rolls the flag back with the failed statement.
create or replace trigger settings_audit_changes after update on public.shop_settings
  for each row when (current_setting('jojo.audit_suppress', true) is distinct from 'on')
  execute function public.jojo_audit_admin_changes();

create or replace function public.jojo_set_shop_logo(p_media_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_previous text := current_setting('jojo.audit_suppress', true);
  v_before uuid;
  v_stamp  timestamptz;
  v_admin  uuid := public.jojo_admin_id();
  v_label  text;
begin
  if not coalesce(public.jojo_admin_role() in ('owner', 'manager'), false) then
    raise insufficient_privilege using message = 'Only an Owner or Manager can change the logo.';
  end if;

  if p_media_id is not null and not exists (
    select 1 from public.media_assets m
    where m.id = p_media_id and m.storage_bucket = 'site-content'
  ) then
    raise exception 'That logo is not in the site-content bucket.' using errcode = '22023';
  end if;

  select s.logo_media_id into v_before from public.shop_settings s where s.id for update;

  perform set_config('jojo.audit_suppress', 'on', true);
  update public.shop_settings set logo_media_id = p_media_id
    where id returning updated_at into v_stamp;
  perform set_config('jojo.audit_suppress', coalesce(v_previous, 'off'), true);

  select ap.full_name into v_label from public.admin_profiles ap where ap.id = v_admin;

  insert into public.audit_events (
    action, entity_table, entity_key, actor_type, actor_admin_id, actor_label, source,
    before_data, after_data, changed_fields
  ) values (
    case when p_media_id is null then 'settings.logo.remove' else 'settings.logo.set' end,
    'shop_settings', 'logo', 'staff', v_admin, v_label, 'admin',
    jsonb_build_object('logo_media_id', v_before),
    jsonb_build_object('logo_media_id', p_media_id),
    array['logo_media_id']
  );

  return v_stamp;
end;
$$;

create or replace function public.jojo_publish_website_draft(p_version timestamptz)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_previous text := current_setting('jojo.audit_suppress', true);
  v_admin   uuid := public.jojo_admin_id();
  v_label   text;
  v_cur     timestamptz;
  v_draft   jsonb;
  v_live    jsonb;
  v_changed text[];
  v_before  jsonb;
  v_after   jsonb;
  k         text;
  v_new     jsonb := '{}'::jsonb;
begin
  if not coalesce(public.jojo_is_owner(), false) then
    raise insufficient_privilege using message = 'Only the Owner can publish the website.';
  end if;

  select d.edited_at, d.content into v_cur, v_draft
    from public.site_content_drafts d where d.id for update;
  if v_cur is null or v_cur is distinct from p_version then return null; end if;

  select to_jsonb(s) into v_live from public.shop_settings s where s.id for update;

  -- Normalise exactly as the live columns do: blank text is NULL.
  foreach k in array public.jojo_website_draft_keys() loop
    if jsonb_typeof(v_draft -> k) = 'string' then
      v_new := v_new || jsonb_build_object(k, to_jsonb(nullif(btrim(v_draft ->> k), '')));
    else
      v_new := v_new || jsonb_build_object(k, v_draft -> k);
    end if;
  end loop;

  select coalesce(array_agg(key order by key), '{}') into v_changed
    from jsonb_each(v_new) n
    where (v_live -> n.key) is distinct from n.value;

  select coalesce(jsonb_object_agg(key, v_live -> key), '{}'),
         coalesce(jsonb_object_agg(key, v_new  -> key), '{}')
    into v_before, v_after
    from unnest(v_changed) as key;

  perform set_config('jojo.audit_suppress', 'on', true);
  update public.shop_settings s set
    announcement_en = v_new ->> 'announcement_en',
    announcement_sw = v_new ->> 'announcement_sw',
    show_announcement = (v_new ->> 'show_announcement')::boolean,
    hero_heading_en = v_new ->> 'hero_heading_en',
    hero_heading_sw = v_new ->> 'hero_heading_sw',
    hero_sub_en = v_new ->> 'hero_sub_en',
    hero_sub_sw = v_new ->> 'hero_sub_sw',
    hero_cta_label_en = v_new ->> 'hero_cta_label_en',
    hero_cta_label_sw = v_new ->> 'hero_cta_label_sw',
    hero_cta_href = v_new ->> 'hero_cta_href',
    promo_banner_en = v_new ->> 'promo_banner_en',
    promo_banner_sw = v_new ->> 'promo_banner_sw',
    promo_banner_visible = (v_new ->> 'promo_banner_visible')::boolean,
    show_categories = (v_new ->> 'show_categories')::boolean,
    show_best_sellers = (v_new ->> 'show_best_sellers')::boolean,
    show_featured = (v_new ->> 'show_featured')::boolean,
    show_category_grids = (v_new ->> 'show_category_grids')::boolean,
    show_trust = (v_new ->> 'show_trust')::boolean,
    show_delivery_banner = (v_new ->> 'show_delivery_banner')::boolean,
    show_brands = (v_new ->> 'show_brands')::boolean,
    show_how_it_works = (v_new ->> 'show_how_it_works')::boolean
  where s.id;
  perform set_config('jojo.audit_suppress', coalesce(v_previous, 'off'), true);

  delete from public.site_content_drafts where id;

  select ap.full_name into v_label from public.admin_profiles ap where ap.id = v_admin;
  insert into public.audit_events (
    action, entity_table, entity_key, actor_type, actor_admin_id, actor_label, source,
    before_data, after_data, changed_fields
  ) values (
    'website.publish', 'shop_settings', 'website', 'staff', v_admin, v_label, 'admin',
    v_before, v_after, v_changed
  );

  return v_changed;
end;
$$;

commit;
