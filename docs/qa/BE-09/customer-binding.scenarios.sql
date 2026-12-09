-- AUTHORED, UNRUN. NOT a migration. Never auto-discover or execute on shared data.
-- Requires a separately reviewed isolated transaction harness with run-owned
-- product/zone/stock, server lease, and qa.test.context configured in-session.
-- The unconditional blocker must be removed ONLY in that reviewed harness.
begin;
do $$ begin raise exception 'BLOCKED: BE09 isolated placement harness required'; end; $$;

do $$
declare
  ctx jsonb := current_setting('qa.test.context')::jsonb;
  run_marker text := ctx->>'marker';
  owned_phone text := ctx->>'ownedPhone';
  collision_phone text := ctx->>'collisionPhone';
  missing_phone text := ctx->>'missingPhone';
  owned_id uuid := gen_random_uuid();
  collision_id uuid := gen_random_uuid();
  intent jsonb;
  result jsonb;
  retry jsonb;
  before_row jsonb;
  after_row jsonb;
  attempt uuid;
  rejected boolean;
begin
  -- Context comes from the reviewed harness, never a live customer's phone.
  -- Plain fixture INSERT collisions abort; never adopt existing rows.
  perform jojo_qa.assert_lease(ctx);
  if not exists (select 1 from jojo_qa.receipts where run_id=(ctx->>'runId')::uuid
      and table_name='products' and snapshot->>'sku'=ctx->>'sku' and not deleted)
     or not exists (select 1 from jojo_qa.receipts where run_id=(ctx->>'runId')::uuid
      and table_name='delivery_zones' and snapshot->>'slug'=ctx->>'zoneSlug' and not deleted) then
    raise exception 'BLOCKED: isolated owned dependencies required';
  end if;
  insert into public.customers(id,phone_e164,full_name,notes)
    values (owned_id,owned_phone,'BE09 owned fixture',run_marker);
  insert into public.customers(id,phone_e164,full_name,notes)
    values (collision_id,collision_phone,'BE09 non-run simulation','BE09 isolated simulation, not a real customer');
  intent := jsonb_build_object(
    'items',jsonb_build_array(jsonb_build_object('sku',ctx->>'sku','quantity',1)),
    'customerName','BE09 changed fixture name','phoneE164',owned_phone,
    'zoneSlug',ctx->>'zoneSlug','address','BE09 isolated fixture address',
    'paymentPreference','cash_on_delivery','locale','en','note',run_marker);

  -- 1. Same-run customer succeeds through keyed RPC and replay binds one order.
  attempt := gen_random_uuid();
  result := public.jojo_place_order_attempt(attempt,intent);
  retry := public.jojo_place_order_attempt(attempt,intent);
  if result->>'order_id' is distinct from retry->>'order_id'
     or retry->'replayed' is distinct from 'true'::jsonb
     or not exists (select 1 from public.orders where id=(result->>'order_id')::uuid and customer_id=owned_id) then
    raise exception 'FAIL: owned keyed placement/replay';
  end if;

  -- 2. Existing non-run customer: keyed call fails and the upsert is rolled back.
  select to_jsonb(c) into before_row from public.customers c where id=collision_id;
  rejected := false; attempt := gen_random_uuid();
  begin
    perform public.jojo_place_order_attempt(attempt,intent || jsonb_build_object('phoneE164',collision_phone));
  exception when sqlstate 'JQ001' then rejected := true;
  end;
  select to_jsonb(c) into after_row from public.customers c where id=collision_id;
  if not rejected or after_row is distinct from before_row
     or exists(select 1 from jojo_private.checkout_attempts where attempt_key=attempt) then
    raise exception 'FAIL: keyed collision changed customer or persisted attempt';
  end if;

  -- 3. A separate intended order must refuse the non-run customer's phone.
  -- Isolated fixture represents a real customer; never use live customer data.
  rejected := false; attempt := gen_random_uuid();
  begin
    perform public.jojo_place_order_attempt(attempt,
      intent || jsonb_build_object('phoneE164',collision_phone));
  exception when sqlstate 'JQ001' then rejected := true;
  end;
  select to_jsonb(c) into after_row from public.customers c where id=collision_id;
  if not rejected or after_row is distinct from before_row
     or exists(select 1 from jojo_private.checkout_attempts where attempt_key=attempt) then
    raise exception 'FAIL: separate keyed collision changed customer or persisted attempt';
  end if;

  -- 4. No precreated customer: attempted insertion is rolled back, never adopted.
  if exists(select 1 from public.customers where phone_e164=missing_phone) then
    raise exception 'BLOCKED: missing-phone fixture collision';
  end if;
  rejected := false;
  begin
    perform public.jojo_place_order_attempt(gen_random_uuid(),intent || jsonb_build_object('phoneE164',missing_phone));
  exception when sqlstate 'JQ001' then rejected := true;
  end;
  if not rejected or exists(select 1 from public.customers where phone_e164=missing_phone) then
    raise exception 'FAIL: missing customer adopted';
  end if;

  -- 5. Marker drift to another run between preparation and placement refuses.
  update public.customers set notes='QA-RUN:' || gen_random_uuid()::text where id=owned_id;
  select to_jsonb(c) into before_row from public.customers c where id=owned_id;
  rejected := false;
  begin
    perform public.jojo_place_order_attempt(gen_random_uuid(),intent);
  exception when sqlstate 'JQ001' then rejected := true;
  end;
  select to_jsonb(c) into after_row from public.customers c where id=owned_id;
  if not rejected or after_row is distinct from before_row then raise exception 'FAIL: cross-run marker'; end if;

  -- 6. Ordinary shopper note preserves legacy returning-customer behavior.
  result := public.jojo_place_order_attempt(gen_random_uuid(),
    intent || jsonb_build_object('phoneE164',collision_phone,'note','BE09 ordinary fixture note'));
  if not exists(select 1 from public.orders where id=(result->>'order_id')::uuid and customer_id=collision_id)
     or not exists(select 1 from public.customers where id=collision_id and full_name='BE09 changed fixture name') then
    raise exception 'FAIL: ordinary returning customer changed semantics';
  end if;
end;
$$;
-- All fixtures, orders, reservations, events and receipt changes roll back together.
rollback;
