-- LOCAL ONLY. Proves publish and logo writes work with the shop_settings audit
-- trigger from 20261220100000. Runs as the proof Owner and rolls back.
begin;
select set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id::text from public.admin_profiles where email = 'proof.owner@example.test'), 'role', 'authenticated')::text, true);
set local role authenticated;
select public.jojo_save_website_draft((select to_jsonb(s) - 'id' from (select
  'Smoke' as announcement_en, null as announcement_sw, true as show_announcement,
  null as hero_heading_en, null as hero_heading_sw, null as hero_sub_en, null as hero_sub_sw,
  null as hero_cta_label_en, null as hero_cta_label_sw, null as hero_cta_href,
  null as promo_banner_en, null as promo_banner_sw, false as promo_banner_visible,
  true as show_categories, true as show_best_sellers, true as show_featured, true as show_category_grids,
  true as show_trust, true as show_delivery_banner, true as show_brands, true as show_how_it_works) s), null) is not null as saved;
select public.jojo_publish_website_draft((select edited_at from public.site_content_drafts)) as changed;
select action, changed_fields, actor_label from public.audit_events order by occurred_at desc limit 3;
rollback;
