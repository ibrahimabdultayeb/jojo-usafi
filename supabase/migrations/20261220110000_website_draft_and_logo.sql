-- ADM-WEBSITE: a draft -> preview -> publish flow for the Website page, and a
-- shop logo that can be uploaded.
--
-- 1. site_content_drafts holds ONE unpublished copy of the homepage words and
--    switches. Nothing the storefront reads lives here: shop_settings stays the
--    only live copy. The table is readable by an Owner and nobody else, and is
--    written only through the three functions below.
-- 2. jojo_publish_website_draft copies the draft over shop_settings in one
--    transaction, deletes the draft and writes the audit event that says who
--    published and exactly which fields changed.
-- 3. jojo_set_shop_logo lets an Owner OR Manager point shop_settings at an
--    uploaded logo (shop_settings is otherwise Owner-only), and
--    jojo_media_is_public is widened so the storefront can read that one asset.

-- ---------------------------------------------------------------- the logo

create or replace function public.jojo_media_is_public(p_media_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.product_media pm
    where pm.media_id = p_media_id
      and public.jojo_product_is_public(pm.product_id)
  ) or exists (
    select 1
    from public.brands b
    where b.logo_media_id = p_media_id
      and b.active
  ) or exists (
    select 1
    from public.shop_settings s
    where s.id
      and s.logo_media_id = p_media_id
  );
$$;

create function public.jojo_set_shop_logo(p_media_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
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

  update public.shop_settings set logo_media_id = p_media_id
    where id returning updated_at into v_stamp;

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

revoke execute on function public.jojo_set_shop_logo(uuid) from public, anon, service_role;
grant  execute on function public.jojo_set_shop_logo(uuid) to authenticated;

-- ------------------------------------------------------- the website draft

create table public.site_content_drafts (
  id              boolean primary key default true check (id),
  content         jsonb not null,
  edited_by       uuid references public.admin_profiles (id) on delete set null,
  edited_by_label text,
  edited_at       timestamptz not null default clock_timestamp()
);

comment on table public.site_content_drafts is
  'The single unpublished copy of the homepage words and switches. Keys are shop_settings column names. Owner-readable only; the storefront never reads it except in a staff-only preview.';

alter table public.site_content_drafts enable row level security;
revoke all on public.site_content_drafts from public, anon, authenticated;
grant select on public.site_content_drafts to authenticated;
grant select on public.site_content_drafts to service_role;

create policy site_content_drafts_owner_read on public.site_content_drafts
  for select to authenticated
  using ((select public.jojo_is_owner()));

-- The fields a draft may carry, in one place.
create function public.jojo_website_draft_keys() returns text[]
language sql immutable set search_path = '' as $$
  select array[
    'announcement_en','announcement_sw','show_announcement',
    'hero_heading_en','hero_heading_sw','hero_sub_en','hero_sub_sw',
    'hero_cta_label_en','hero_cta_label_sw','hero_cta_href',
    'promo_banner_en','promo_banner_sw','promo_banner_visible',
    'show_categories','show_best_sellers','show_featured','show_category_grids',
    'show_trust','show_delivery_banner','show_brands','show_how_it_works'
  ];
$$;
revoke execute on function public.jojo_website_draft_keys() from public, anon, authenticated;

create function public.jojo_website_draft_is_valid(p_content jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare k text;
begin
  if p_content is null or jsonb_typeof(p_content) <> 'object' then return false; end if;
  foreach k in array public.jojo_website_draft_keys() loop
    if not (p_content ? k) then return false; end if;
    if k like 'show\_%' or k = 'promo_banner_visible' then
      if jsonb_typeof(p_content -> k) <> 'boolean' then return false; end if;
    else
      if jsonb_typeof(p_content -> k) not in ('string', 'null') then return false; end if;
      if length(coalesce(p_content ->> k, '')) > 1000 then return false; end if;
    end if;
  end loop;
  if (select count(*) from jsonb_object_keys(p_content)) <> cardinality(public.jojo_website_draft_keys()) then
    return false;
  end if;
  if nullif(btrim(p_content ->> 'hero_cta_href'), '') is not null
     and ((p_content ->> 'hero_cta_href') !~ '^/[A-Za-z0-9/_?=&#.-]*$'
          or btrim(p_content ->> 'hero_cta_href') like '//%') then
    return false;
  end if;
  return true;
end;
$$;
revoke execute on function public.jojo_website_draft_is_valid(jsonb) from public, anon, authenticated;

-- Save (create or replace) the draft. p_version is the edited_at the caller last
-- saw, or null when they believe there is no draft. Returns the new edited_at,
-- or null when somebody else changed the draft meanwhile.
create function public.jojo_save_website_draft(p_content jsonb, p_version timestamptz)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public.jojo_admin_id();
  v_label text;
  v_cur   timestamptz;
  v_stamp timestamptz := clock_timestamp();
begin
  if not coalesce(public.jojo_is_owner(), false) then
    raise insufficient_privilege using message = 'Only the Owner can change the website draft.';
  end if;
  if not public.jojo_website_draft_is_valid(p_content) then
    raise exception 'The draft is not valid.' using errcode = '22023';
  end if;

  select ap.full_name into v_label from public.admin_profiles ap where ap.id = v_admin;
  select d.edited_at into v_cur from public.site_content_drafts d where d.id for update;

  if v_cur is distinct from p_version then
    return null;
  end if;

  insert into public.site_content_drafts as d (id, content, edited_by, edited_by_label, edited_at)
    values (true, p_content, v_admin, v_label, v_stamp)
  on conflict (id) do update
    set content = excluded.content, edited_by = excluded.edited_by,
        edited_by_label = excluded.edited_by_label, edited_at = excluded.edited_at;

  return v_stamp;
end;
$$;

revoke execute on function public.jojo_save_website_draft(jsonb, timestamptz) from public, anon, service_role;
grant  execute on function public.jojo_save_website_draft(jsonb, timestamptz) to authenticated;

-- Throw the draft away. True when there was one.
create function public.jojo_discard_website_draft(p_version timestamptz)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public.jojo_admin_id();
  v_label text;
  v_cur   timestamptz;
begin
  if not coalesce(public.jojo_is_owner(), false) then
    raise insufficient_privilege using message = 'Only the Owner can discard the website draft.';
  end if;

  select d.edited_at into v_cur from public.site_content_drafts d where d.id for update;
  if v_cur is null or v_cur is distinct from p_version then return false; end if;

  delete from public.site_content_drafts where id;

  select ap.full_name into v_label from public.admin_profiles ap where ap.id = v_admin;
  insert into public.audit_events (
    action, entity_table, entity_key, actor_type, actor_admin_id, actor_label, source
  ) values (
    'website.draft.discard', 'shop_settings', 'website', 'staff', v_admin, v_label, 'admin'
  );
  return true;
end;
$$;

revoke execute on function public.jojo_discard_website_draft(timestamptz) from public, anon, service_role;
grant  execute on function public.jojo_discard_website_draft(timestamptz) to authenticated;

-- Publish: copy the draft over the live row, delete it, record who and what.
-- Returns the changed field names, or null when the draft moved on since the
-- caller looked (they must preview again before publishing).
create function public.jojo_publish_website_draft(p_version timestamptz)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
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

revoke execute on function public.jojo_publish_website_draft(timestamptz) from public, anon, service_role;
grant  execute on function public.jojo_publish_website_draft(timestamptz) to authenticated;
