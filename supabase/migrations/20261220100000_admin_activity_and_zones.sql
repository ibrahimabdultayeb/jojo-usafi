-- No caller-supplied identity or timestamp. The conditional update also
-- serializes simultaneous requests from multiple tabs and server instances.
create function public.jojo_touch_staff()
returns void
language sql security definer
set search_path = ''
as $$
  update public.admin_profiles
  set last_seen_at = now()
  where auth_user_id = auth.uid() and active
    and (last_seen_at is null or last_seen_at <= now() - interval '5 minutes');
$$;

revoke all on function public.jojo_touch_staff() from public, anon, service_role;
grant execute on function public.jojo_touch_staff() to authenticated;

-- Capture committed values, including normalized prices, in the same transaction.
-- Restrict to operational fields. Never copy full rows or authentication data.
create function public.jojo_audit_admin_changes()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  prior jsonb := to_jsonb(old);
  current_row jsonb := to_jsonb(new);
  fields text[];
  changes text[];
  old_values jsonb;
  new_values jsonb;
  staff_id uuid;
  staff_name text;
  subject_id uuid;
  business_key text;
  event_name text;
begin
  case tg_table_name
    when 'products' then
      fields := array['display_name','price_tzs','offer_price_tzs','storefront_visible',
        'lifecycle','low_stock_threshold','featured','best_seller','sort_priority',
        'category_id','brand_id','pack_size_label','variant_label','pack_type','size_rank'];
      subject_id := new.id;
      business_key := new.sku;
      event_name := 'product.updated';
    when 'delivery_zones' then
      fields := array['name','active','fee_tzs','free_delivery','sort_priority'];
      subject_id := new.id;
      business_key := new.slug;
      event_name := 'delivery_zone.updated';
    when 'shop_settings' then
      fields := array['whatsapp_e164','phone_e164','contact_email','address_line','logo_media_id',
        'reservation_warning_minutes','reservation_expiry_minutes','announcement_en','announcement_sw',
        'show_announcement','hero_heading_en','hero_heading_sw','hero_sub_en','hero_sub_sw',
        'hero_cta_label_en','hero_cta_label_sw','hero_cta_href','promo_banner_en','promo_banner_sw',
        'promo_banner_visible','show_categories','show_best_sellers','show_featured','show_category_grids',
        'show_trust','show_delivery_banner','show_brands','show_how_it_works',
        'category_order','instagram_url','facebook_url','tiktok_url'];
      business_key := 'Shop settings';
      event_name := 'settings.updated';
    else raise exception 'Unsupported audit source';
  end case;

  select array_agg(k order by k), jsonb_object_agg(k, prior -> k), jsonb_object_agg(k, current_row -> k)
    into changes, old_values, new_values
    from unnest(fields) as keys(k)
    where prior -> k is distinct from current_row -> k;
  if changes is null then return new; end if;

  select id, full_name into staff_id, staff_name
    from public.admin_profiles where auth_user_id = auth.uid() and active;

  insert into public.audit_events
    (action, entity_table, entity_id, entity_key, actor_type, actor_admin_id, actor_label,
     source, changed_fields, before_data, after_data)
  values (event_name, tg_table_name, subject_id, business_key,
    (case when staff_id is null then 'system' else 'staff' end)::public.actor_type,
    staff_id, coalesce(staff_name, 'System'),
    (case when staff_id is null then 'system' else 'admin' end)::public.sync_source,
    changes, old_values, new_values);
  return new;
end;
$$;
revoke all on function public.jojo_audit_admin_changes() from public, anon, authenticated, service_role;

create trigger products_audit_changes after update on public.products
  for each row execute function public.jojo_audit_admin_changes();
create trigger zones_audit_changes after update on public.delivery_zones
  for each row execute function public.jojo_audit_admin_changes();
create trigger settings_audit_changes after update on public.shop_settings
  for each row execute function public.jojo_audit_admin_changes();

-- Existing rows keep their current state. A reviewed update activates a zone.
alter table public.delivery_zones alter column active set default false;

create policy delivery_zones_start_inactive on public.delivery_zones
  as restrictive for insert to authenticated with check (not active);
