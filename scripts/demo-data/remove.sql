-- DEMO-1. Run as postgres in ONE request. Errors roll back data and DDL.
begin;
set local datestyle = 'ISO, YMD';
set local timezone = 'Africa/Dar_es_Salaam';
set local lock_timeout = '5s';
set local search_path = pg_catalog, pg_temp;
select pg_advisory_xact_lock(192019, 900001);
lock table public.orders, public.customers, public.inventory, public.inventory_movements,
  public.order_items, public.order_events, public.order_issues, public.product_costs in share row exclusive mode;

create temp table demo_buyers on commit drop as
  select id from public.customers
  where id::text like 'd3e00100-0001-4000-8000-%' and notes='[DEMO] jojo-demo-1'
    and full_name like 'DEMO · %' and phone_e164 ~ '^[+]2557000000[0-9]{2}$' and auth_user_id is null;
create temp table demo_orders on commit drop as
  select id from public.orders
  where id::text like 'd3e00100-0002-4000-8000-%' and channel='demo'
    and order_number ~ '^JU-9[0-9]{5}$' and order_number <> 'JU-900000'
    and customer_id in (select id from demo_buyers)
    and customer_name like 'DEMO · %' and customer_note like '[DEMO DATA]%';
create temp table demo_moves on commit drop as
  select id,product_id,location_code,kind,reference,created_at from public.inventory_movements
  where id::text like 'd3e00100-0006-4000-8000-%' and reason='[DEMO]'
    and actor_type='system' and actor_label='Demo data' and actor_admin_id is null
    and ((kind='receipt' and order_id is null and reference like '[DEMO] %')
      or (order_id in (select id from demo_orders) and reference='[DEMO]'));

do $remove$
declare
  resolver constant uuid := 'd3e00100-0000-4000-8000-000000000001';
begin
  if not exists(select from auth.users where id=resolver) then return; end if;
  perform 1 from auth.users where id=resolver and raw_app_meta_data->>'fixture'='jojo-demo-1'
    and banned_until>now() and email is null and phone is null and encrypted_password is null for update;
  if not found or exists(select from public.admin_profiles where auth_user_id=resolver)
     or exists(select from public.customers where auth_user_id=resolver)
     or exists(select from auth.identities where user_id=resolver)
     or exists(select from auth.sessions where user_id=resolver)
     or (select count(*) from demo_buyers)<>52 or (select count(*) from demo_orders)<>260
  then raise exception 'Demo resolver or parent markers changed. Inspect before removal.'; end if;

  -- Protect even ON DELETE SET NULL/CASCADE children. Stop on later staff or
  -- checkout activity instead of quietly erasing or reassigning other records.
  perform 1 from public.orders where id in (select id from demo_orders) for update;
  perform 1 from public.customers where id in (select id from demo_buyers) for update;
  if exists(select from public.orders where customer_id in (select id from demo_buyers) and id not in (select id from demo_orders))
    or exists(select from public.customer_addresses where customer_id in (select id from demo_buyers))
    or exists(select from public.analytics_events where order_id in (select id from demo_orders) or customer_id in (select id from demo_buyers))
    or exists(select from public.order_staff_notes where order_id in (select id from demo_orders))
    or exists(select from jojo_private.checkout_attempts where order_id in (select id from demo_orders))
    or exists(select from public.inventory_movements where order_id in (select id from demo_orders) and id not in (select id from demo_moves))
    or exists(select from public.order_items where order_id in (select id from demo_orders)
      and id::text not like 'd3e00100-0003-4000-8000-%')
    or exists(select from public.order_events where order_id in (select id from demo_orders)
      and (id::text not like 'd3e00100-0004-4000-8000-%' or actor_type<>'system'
        or actor_label is distinct from 'Demo data' or actor_admin_id is not null))
    or exists(select from public.order_issues where order_id in (select id from demo_orders)
      and (id::text not like 'd3e00100-0007-4000-8000-%' or message not like '[DEMO]%'))
  then raise exception 'Non-demo records reference demo rows. No changes made.'; end if;

  if (select count(*) from pg_trigger where tgenabled='O' and
        ((tgrelid='public.inventory_movements'::regclass and tgname='inventory_movements_append_only')
         or (tgrelid='public.order_events'::regclass and tgname='order_events_append_only')
         or (tgrelid='public.inventory'::regclass and tgname='inventory_updated_at')))<>3
  then raise exception 'Unexpected trigger configuration'; end if;

  alter table public.inventory_movements disable trigger inventory_movements_append_only;
  delete from public.inventory_movements where id in (select id from demo_moves);
  alter table public.inventory_movements enable trigger inventory_movements_append_only;

  alter table public.order_events disable trigger order_events_append_only;
  delete from public.order_events where order_id in (select id from demo_orders)
    and actor_label='Demo data' and actor_type='system' and id::text like 'd3e00100-0004-4000-8000-%';
  alter table public.order_events enable trigger order_events_append_only;

  delete from public.order_items where order_id in (select id from demo_orders) and id::text like 'd3e00100-0003-4000-8000-%';
  delete from public.order_issues where order_id in (select id from demo_orders)
    and message like '[DEMO]%' and id::text like 'd3e00100-0007-4000-8000-%';
  delete from public.orders where id in (select id from demo_orders);
  delete from public.customers where id in (select id from demo_buyers);
  delete from public.product_costs where id::text like 'd3e00100-0005-4000-8000-%'
    and note='[DEMO]' and set_by is null;
  delete from auth.users where id=resolver and raw_app_meta_data->>'fixture'='jojo-demo-1';

  -- Quantities always come from the remaining ledger, never a saved balance.
  -- Restore the old timestamp only for rows unchanged since the seed. Keep
  -- intervening real writes and any newly needed main-location rows.
  alter table public.inventory disable trigger inventory_updated_at;
  update public.inventory i set on_hand=v.ledger_on_hand,reserved=v.ledger_reserved,
    updated_at=case when i.updated_at=m.created_at and m.reference<>'[DEMO] created'
      then substr(m.reference,8)::timestamptz else now() end
  from public.inventory_ledger_check v join demo_moves m using(product_id,location_code)
  where m.kind='receipt' and i.product_id=v.product_id and i.location_code=v.location_code
    and not (m.reference='[DEMO] created' and i.updated_at=m.created_at and not exists(
      select from public.inventory_movements left_over
      where left_over.product_id=i.product_id and left_over.location_code=i.location_code));
  alter table public.inventory enable trigger inventory_updated_at;
  delete from public.inventory i using demo_moves m
    where m.kind='receipt' and m.reference='[DEMO] created' and i.updated_at=m.created_at
    and i.product_id=m.product_id and i.location_code=m.location_code
    and not exists(select from public.inventory_movements left_over
      where left_over.product_id=i.product_id and left_over.location_code=i.location_code);
end
$remove$;

create temp table demo_remaining on commit drop as
select
  (select count(*) from public.orders where id::text like 'd3e00100-0002-4000-8000-%') as orders,
  (select count(*) from public.customers where id::text like 'd3e00100-0001-4000-8000-%') as customers,
  (select count(*) from public.order_items where id::text like 'd3e00100-0003-4000-8000-%') as items,
  (select count(*) from public.order_events where id::text like 'd3e00100-0004-4000-8000-%') as events,
  (select count(*) from public.order_issues where id::text like 'd3e00100-0007-4000-8000-%') as issues,
  (select count(*) from public.inventory_movements where id::text like 'd3e00100-0006-4000-8000-%') as movements,
  (select count(*) from public.product_costs where id::text like 'd3e00100-0005-4000-8000-%') as costs,
  (select count(*) from auth.users where id='d3e00100-0000-4000-8000-000000000001') as resolvers;
do $verify$
begin
  if exists(select from demo_remaining where orders+customers+items+events+issues+movements+costs+resolvers<>0)
    or exists(select from public.inventory_ledger_check where matches is not true)
  then raise exception 'Residual demo rows or ledger mismatch. Rolling back.'; end if;
end
$verify$;
select * from demo_remaining;
select count(*) as inventory_rows,count(*) filter(where matches) as matching_rows,
       count(*) filter(where matches is not true) as ledger_errors from public.inventory_ledger_check;
commit;
