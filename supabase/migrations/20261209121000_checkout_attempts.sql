-- BE-02 expansion. Apply before deploying the keyed checkout caller.
-- The existing placement body is moved, not copied: both entry points use it.
begin;

create schema if not exists jojo_private;
revoke all on schema jojo_private from public, anon, authenticated, service_role;

alter function public.jojo_place_order(
  jsonb, text, text, text, text, public.payment_preference,
  text, text, text, text, text, text, text
) set schema jojo_private;

revoke all on function jojo_private.jojo_place_order(
  jsonb, text, text, text, text, public.payment_preference,
  text, text, text, text, text, text, text
) from public, anon, authenticated, service_role;

-- Transitional entry point only. Removed by the separate cutover migration.
create function public.jojo_place_order(
  p_items jsonb,
  p_customer_name text,
  p_customer_phone_e164 text,
  p_zone_slug text,
  p_delivery_address text,
  p_payment_preference public.payment_preference,
  p_customer_email text default null,
  p_customer_phone_display text default null,
  p_delivery_landmark text default null,
  p_delivery_instructions text default null,
  p_customer_note text default null,
  p_locale text default 'en',
  p_channel text default 'storefront'
)
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
  select jojo_private.jojo_place_order(
    p_items, p_customer_name, p_customer_phone_e164, p_zone_slug,
    p_delivery_address, p_payment_preference, p_customer_email,
    p_customer_phone_display, p_delivery_landmark, p_delivery_instructions,
    p_customer_note, p_locale, p_channel
  );
$$;

revoke all on function public.jojo_place_order(
  jsonb, text, text, text, text, public.payment_preference,
  text, text, text, text, text, text, text
) from public, anon, authenticated;
grant execute on function public.jojo_place_order(
  jsonb, text, text, text, text, public.payment_preference,
  text, text, text, text, text, text, text
) to service_role;

-- Not a public lookup table. A key is never sufficient to retrieve an order.
-- No browser policies or direct service-role table grants. Definer access only.
-- ON DELETE CASCADE follows the bound order for run-owned fixture cleanup.
create table jojo_private.checkout_attempts (
  attempt_key uuid primary key,
  fingerprint bytea not null check (octet_length(fingerprint) = 32),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  response jsonb not null check (jsonb_typeof(response) = 'object'),
  created_at timestamptz not null default now()
);
alter table jojo_private.checkout_attempts enable row level security;
revoke all on jojo_private.checkout_attempts from public, anon, authenticated, service_role;

-- One unambiguous new name/signature; no overload/default-key fallback.
create function public.jojo_place_order_attempt(p_attempt_key uuid, p_intent jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_items jsonb;
  v_intent jsonb;
  v_fingerprint bytea;
  v_saved jojo_private.checkout_attempts;
  v_result jsonb;
  v_order public.orders;
  v_line jsonb;
  v_field text;
begin
  if p_attempt_key is null then
    raise exception 'A checkout attempt key is required.' using errcode = 'JC002';
  end if;
  if p_intent is null or jsonb_typeof(p_intent) <> 'object' then
    raise exception 'Review the checkout details.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_intent->'items') is distinct from 'array' then
    raise exception 'Review the basket.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_intent->'items') not between 1 and 100 then
    raise exception 'Review the basket.' using errcode = '22023';
  end if;
  for v_line in select value from jsonb_array_elements(p_intent->'items') loop
    if jsonb_typeof(v_line->'sku') is distinct from 'string'
       or upper(btrim(v_line->>'sku')) !~ '^[A-Z0-9][A-Z0-9._-]{1,47}$'
       or jsonb_typeof(v_line->'quantity') is distinct from 'number'
       or (v_line->>'quantity') !~ '^[0-9]{1,3}$'
       or (v_line->>'quantity')::integer not between 1 and 999 then
      raise exception 'Review the items and quantities.' using errcode = '22023';
    end if;
  end loop;

  -- Duplicate SKU lines are one customer intent and one reservation.
  select jsonb_agg(jsonb_build_object('sku', sku, 'quantity', quantity) order by sku collate "C")
    into v_items
  from (
    select upper(btrim(value->>'sku')) as sku, sum((value->>'quantity')::integer) as quantity
    from jsonb_array_elements(p_intent->'items')
    group by upper(btrim(value->>'sku'))
  ) lines;
  if exists (select 1 from jsonb_array_elements(v_items) where (value->>'quantity')::integer > 999) then
    raise exception 'Choose at most 999 of each item.' using errcode = '22023';
  end if;

  foreach v_field in array array['customerName', 'phoneE164', 'zoneSlug', 'address', 'paymentPreference', 'locale'] loop
    if jsonb_typeof(p_intent->v_field) is distinct from 'string' then
      raise exception 'Review the checkout details.' using errcode = '22023';
    end if;
  end loop;
  foreach v_field in array array['email', 'landmark', 'instructions', 'note'] loop
    if p_intent ? v_field and p_intent->v_field <> 'null'::jsonb
       and jsonb_typeof(p_intent->v_field) <> 'string' then
      raise exception 'Review the checkout details.' using errcode = '22023';
    end if;
  end loop;

  -- Version the canonical intent; never include current price/stock/zone fees.
  v_intent := jsonb_build_object(
    'version', 1, 'items', v_items,
    'customerName', btrim(p_intent->>'customerName'),
    'phoneE164', btrim(p_intent->>'phoneE164'),
    'email', coalesce(btrim(p_intent->>'email'), ''),
    'zoneSlug', btrim(p_intent->>'zoneSlug'),
    'address', btrim(p_intent->>'address'),
    'landmark', coalesce(btrim(p_intent->>'landmark'), ''),
    'instructions', coalesce(btrim(p_intent->>'instructions'), ''),
    'note', coalesce(btrim(p_intent->>'note'), ''),
    'paymentPreference', p_intent->>'paymentPreference',
    'locale', p_intent->>'locale'
  );
  if length(v_intent->>'customerName') not between 2 and 120
     or (v_intent->>'phoneE164') !~ '^\+255[67][0-9]{8}$'
     or length(v_intent->>'zoneSlug') = 0
     or length(v_intent->>'address') not between 4 and 400
     or length(v_intent->>'email') > 160
     or length(v_intent->>'landmark') > 200
     or length(v_intent->>'instructions') > 400
     or length(v_intent->>'note') > 400
     or (v_intent->>'paymentPreference') not in ('cash_on_delivery', 'digital_on_delivery')
     or (v_intent->>'locale') not in ('en', 'sw') then
    raise exception 'Review the checkout details.' using errcode = '22023';
  end if;
  v_fingerprint := sha256(convert_to(v_intent::text, 'UTF8'));

  -- Transaction-scoped lock serializes all callers for this key BEFORE stock.
  -- Hash collisions only serialize unrelated keys; the UUID PK is authoritative.
  -- After a waiting lock is acquired this VOLATILE function reads a fresh
  -- READ COMMITTED snapshot. No pending attempt row can be committed.
  perform pg_advisory_xact_lock(hashtextextended(p_attempt_key::text, 42002));
  select * into v_saved from jojo_private.checkout_attempts where attempt_key = p_attempt_key;
  if found then
    if v_saved.fingerprint <> v_fingerprint then
      raise exception 'This checkout attempt has different details.' using errcode = 'JC001';
    end if;
    return v_saved.response || jsonb_build_object('replayed', true);
  end if;

  v_result := jojo_private.jojo_place_order(
    v_items, v_intent->>'customerName', v_intent->>'phoneE164',
    v_intent->>'zoneSlug', v_intent->>'address',
    (v_intent->>'paymentPreference')::public.payment_preference,
    nullif(v_intent->>'email', ''),
    '0' || substr(v_intent->>'phoneE164', 5),
    nullif(v_intent->>'landmark', ''), nullif(v_intent->>'instructions', ''),
    nullif(v_intent->>'note', ''), v_intent->>'locale', 'storefront'
  );
  select * into strict v_order from public.orders where id = (v_result->>'order_id')::uuid;
  -- Persist confirmation from the committed order snapshots, not a fresh quote.
  select v_result || jsonb_build_object(
    'zone_name', v_order.delivery_zone_name, 'address', v_order.delivery_address,
    'payment_preference', v_order.payment_preference,
    'items', jsonb_agg(jsonb_build_object(
      'sku', sku, 'name', product_name, 'packSize', pack_size_label,
      'quantity', quantity, 'lineTotal', line_total_tzs
    ) order by position)
  ) into v_result from public.order_items where order_id = v_order.id;

  insert into jojo_private.checkout_attempts(attempt_key, fingerprint, order_id, response)
    values (p_attempt_key, v_fingerprint, v_order.id, v_result);
  return v_result || jsonb_build_object('replayed', false);
end;
$$;

revoke all on function public.jojo_place_order_attempt(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.jojo_place_order_attempt(uuid, jsonb) to service_role;

commit;
