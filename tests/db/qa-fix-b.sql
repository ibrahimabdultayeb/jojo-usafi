-- Run with node scripts/test-qa-fix-b-local.mjs against a populated local stack.
-- The runner owns the transaction and rolls it back, including the pending migration.
do $test$
declare
  staff public.admin_profiles;
  item public.product_shelf;
  before_stock public.inventory;
  after_stock public.inventory;
  oid uuid;
  number text;
  version timestamptz;
  result jsonb;
  scenario text;
  dispatch regprocedure := 'public.jojo_dispatch_order(uuid,uuid,timestamptz)'::regprocedure;
begin
  assert not has_function_privilege('anon', dispatch, 'execute');
  assert not has_function_privilege('authenticated', dispatch, 'execute');
  assert has_function_privilege('service_role', dispatch, 'execute');
  assert not has_column_privilege('authenticated','public.orders','state','update');
  assert not has_column_privilege('authenticated','public.inventory','reserved','update');
  select * into strict staff from public.admin_profiles where role='order_staff' and active limit 1;
  select * into strict item from public.product_shelf where available>=6 order by available desc, sku limit 1;
  foreach scenario in array array['retry','cancel','loss'] loop
    -- Postgres creates a synthetic two-unit held order. Explicit numbers keep
    -- the real sequence unchanged. All subsequent changes go through the RPCs.
    select * into strict before_stock from public.inventory
      where product_id=item.id and location_code='main' for update;
    number := 'JU-' || floor(1000000000 + random()*9000000000)::bigint::text;
    insert into public.orders (order_number,customer_name,customer_phone_e164,delivery_zone_name,
      delivery_address,delivery_fee_tzs,subtotal_tzs,total_tzs,payment_preference,state)
    values (number,'LOCAL QA-FIX-B','+255700000097','LOCAL','LOCAL',0,
      2*item.effective_price_tzs,2*item.effective_price_tzs,'cash_on_delivery','preparing')
    returning id into oid;
    insert into public.order_items (order_id,product_id,sku,product_name,quantity,unit_price_tzs,line_total_tzs)
      values (oid,item.id,item.sku,item.display_name,2,item.effective_price_tzs,2*item.effective_price_tzs);
    update public.inventory set reserved=reserved+2 where product_id=item.id and location_code='main';
    insert into public.inventory_movements (product_id,location_code,kind,on_hand_delta,reserved_delta,
      on_hand_after,reserved_after,order_id,actor_type)
      values (item.id,'main','reservation',0,2,before_stock.on_hand,before_stock.reserved+2,oid,'system');

    set local role service_role;
    result := public.jojo_dispatch_order(oid,staff.id);
    assert result->>'state'='out_for_delivery';
    perform public.jojo_fail_delivery(oid,scenario<>'loss','Nobody at the address',staff.id);
    reset role;
    select failed_at into strict version from public.orders where id=oid and state='delivery_failed';
    assert version is not null;
    if scenario<>'loss' then
      assert (select reserved=before_stock.reserved+2 and on_hand=before_stock.on_hand
              from public.inventory where product_id=item.id and location_code='main');
    end if;

    set local role service_role;
    if scenario='retry' then
      begin
        perform public.jojo_dispatch_order(oid,staff.id,version-interval '1 second');
        raise exception 'Stale failure key accepted';
      exception when check_violation then null;
      end;
      begin
        perform public.jojo_dispatch_order(oid,staff.id);
        raise exception 'Unkeyed retry accepted';
      exception when check_violation then null;
      end;
      result := public.jojo_dispatch_order(oid,staff.id,version);
      assert result @> '{"already":false,"state":"out_for_delivery"}';
      result := public.jojo_dispatch_order(oid,staff.id,version);
      assert result @> '{"already":true}';
      reset role;
      assert (select reservation_released_at is null and dispatched_at is not null
                from public.orders where id=oid);
      assert (select reserved=before_stock.reserved+2 and on_hand=before_stock.on_hand
                from public.inventory where product_id=item.id and location_code='main');
      assert (select count(*)=1 from public.inventory_movements where order_id=oid);
      assert (select count(*)=1 from public.order_events where order_id=oid and kind='state_changed'
                and from_state='delivery_failed' and to_state='out_for_delivery'
                and actor_admin_id=staff.id and actor_label=staff.full_name);
      assert (select count(*)=1 from public.audit_events where entity_id=oid and action='order.delivery_retry'
                and actor_admin_id=staff.id and request_id is not null);
      set local role service_role;
      result := public.jojo_advance_order(oid,'completed',staff.id,'cash');
      assert result @> '{"state":"completed","sold":2}';
      reset role;
      assert (select payment_status='paid' from public.orders where id=oid);
      assert (select count(*)=1 from public.inventory_movements where order_id=oid
                and kind='sale' and reserved_delta=-2 and on_hand_delta=-2);
    else
      if scenario='loss' then
        begin
          perform public.jojo_dispatch_order(oid,staff.id,version);
          raise exception 'Written-off stock dispatched';
        exception when check_violation then null;
        end;
      end if;
      result := public.jojo_cancel_order(oid,'Customer unreachable',staff.id,staff.full_name);
      assert (result->>'released')::int = (case when scenario='cancel' then 2 else 0 end);
      result := public.jojo_cancel_order(oid,'Customer unreachable',staff.id,staff.full_name);
      assert result @> '{"already":true,"released":0}';
      reset role;
      assert (select count(*)=1 from public.inventory_movements where order_id=oid
                and kind='reservation_release' and reserved_delta=-2);
      assert (select count(*)=1 from public.order_events where order_id=oid
                and kind='cancelled' and from_state='delivery_failed' and actor_admin_id=staff.id);
      assert not exists(select from public.audit_events where entity_id=oid and action='order.delivery_retry');
    end if;
    select * into strict after_stock from public.inventory where product_id=item.id and location_code='main';
    assert after_stock.reserved=before_stock.reserved;
    assert after_stock.on_hand=before_stock.on_hand-(case when scenario='cancel' then 0 else 2 end);
    assert not exists(select from public.inventory_ledger_check where not matches);
  end loop;
end;
$test$;
\echo PASS dispatch permissions, keyed retry, replay, completion, cancellation, write-off and ledger

-- Check every settings write in one transaction so a leaked suppression
-- setting would also hide the ordinary update at the end.
do $test$
declare
  owner_row public.admin_profiles;
  manager_row public.admin_profiles;
  logo uuid;
  draft jsonb;
  stamp timestamptz;
  edited text[];
begin
  select * into strict owner_row from public.admin_profiles
    where active and role='owner' and auth_user_id is not null limit 1;
  select * into strict manager_row from public.admin_profiles
    where active and role='manager' and auth_user_id is not null limit 1;
  insert into public.media_assets (storage_bucket,storage_path,mime_type,width,height,byte_size)
    values ('site-content','qa-fix-b/'||gen_random_uuid()||'.png','image/png',200,80,1000) returning id into logo;
  select jsonb_object_agg(k,to_jsonb(s)->k) into draft
    from public.shop_settings s cross join unnest(public.jojo_website_draft_keys()) as keys(k) where s.id;
  draft := draft || jsonb_build_object('hero_heading_en','Local QA '||gen_random_uuid());
  select edited_at into stamp from public.site_content_drafts where id;

  perform set_config('request.jwt.claim.sub',owner_row.auth_user_id::text,true);
  set local role authenticated;
  stamp := public.jojo_save_website_draft(draft,stamp);
  assert stamp is not null;
  edited := public.jojo_publish_website_draft(stamp);
  assert 'hero_heading_en'=any(edited);
  assert public.jojo_publish_website_draft(stamp) is null;
  reset role;
  assert (select count(*)=1 from public.audit_events where entity_table='shop_settings' and occurred_at=now());
  assert exists(select from public.audit_events where occurred_at=now() and action='website.publish'
    and actor_admin_id=owner_row.id and actor_label=owner_row.full_name and source='admin'
    and after_data->>'hero_heading_en'=draft->>'hero_heading_en');

  perform set_config('request.jwt.claim.sub',manager_row.auth_user_id::text,true);
  set local role authenticated;
  perform public.jojo_set_shop_logo(logo);
  perform public.jojo_set_shop_logo(null);
  reset role;
  assert (select count(*)=3 from public.audit_events where entity_table='shop_settings' and occurred_at=now());
  assert exists(select from public.audit_events where occurred_at=now() and action='settings.logo.set'
    and actor_admin_id=manager_row.id and actor_label=manager_row.full_name and after_data->>'logo_media_id'=logo::text);
  assert exists(select from public.audit_events where occurred_at=now() and action='settings.logo.remove'
    and actor_admin_id=manager_row.id and actor_label=manager_row.full_name and before_data->>'logo_media_id'=logo::text);

  perform set_config('request.jwt.claim.sub',owner_row.auth_user_id::text,true);
  set local role authenticated;
  update public.shop_settings set address_line='Local QA '||gen_random_uuid() where id;
  reset role;
  assert (select count(*)=1 from public.audit_events where occurred_at=now() and action='settings.updated'
            and actor_admin_id=owner_row.id and changed_fields=array['address_line']);
  assert (select count(*)=4 from public.audit_events where entity_table='shop_settings' and occurred_at=now());
end;
$test$;
\echo PASS single attributed publish, logo set, logo removal and ordinary settings update
