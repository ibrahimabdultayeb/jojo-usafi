-- ADM-02: additive, session-authorised, atomic conflict settlement.
begin;

create function public.jojo_resolve_sheet_conflict(
  p_conflict_id uuid,
  p_choice text,
  p_expected_value jsonb
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_conflict public.sync_conflicts%rowtype;
  v_product public.products%rowtype;
  v_actor uuid;
  v_column text;
  v_current jsonb;
  v_value jsonb;
  v_base jsonb;
  v_relation uuid;
  v_description text;
  v_now timestamptz;
  v_event uuid;
  v_entry record;
  v_canonical text := '{';
  v_token text;
  v_hash numeric := 14695981039346656037;
  v_signed bigint;
  v_code integer;
  v_units integer[];
  v_unit integer;
  v_index integer;
  v_fingerprint text;
begin
  if auth.uid() is null or public.jojo_manages_catalogue() is not true then
    raise exception using errcode = 'SC001', message = 'forbidden';
  end if;
  v_actor := public.jojo_admin_id();
  -- Prevent a concurrent role/active change until the decision commits.
  perform 1 from public.admin_profiles
    where id = v_actor and auth_user_id = auth.uid()
      and active and role in ('owner', 'manager') for share;
  if not found then
    raise exception using errcode = 'SC001', message = 'forbidden';
  end if;
  if p_choice is null or p_choice not in ('sheet', 'database') then
    raise exception using errcode = 'SC005', message = 'invalid_choice';
  end if;

  select * into v_conflict from public.sync_conflicts
    where id = p_conflict_id for update;
  if not found then
    raise exception using errcode = 'SC007', message = 'missing_conflict';
  end if;
  if v_conflict.resolution <> 'pending' then
    raise exception using errcode = 'SC002', message = 'already_closed';
  end if;
  -- Exactly the planner's comparable fields: variantLabel is deliberately excluded.
  v_column := case v_conflict.field
    when 'displayName' then 'display_name'
    when 'packSizeLabel' then 'pack_size_label'
    when 'ean' then 'ean'
    when 'itf14' then 'itf14'
    when 'priceTzs' then 'price_tzs'
    when 'offerPriceTzs' then 'offer_price_tzs'
    when 'storefrontVisible' then 'storefront_visible'
    when 'featured' then 'featured'
    when 'bestSeller' then 'best_seller'
    when 'lifecycle' then 'lifecycle'
    when 'lowStockThreshold' then 'low_stock_threshold'
    when 'sortPriority' then 'sort_priority'
    when 'slug' then 'slug'
    when 'brandName' then 'brand_id'
    when 'categoryName' then 'category_id'
    when 'description' then 'description'
    else null end;
  if v_conflict.entity_table <> 'products' or v_column is null then
    raise exception using errcode = 'SC004', message = 'unsupported_field';
  end if;
  select * into v_product from public.products
    where sku = v_conflict.entity_key for update;
  if not found then
    raise exception using errcode = 'SC007', message = 'missing_product';
  end if;

  if v_conflict.field = 'brandName' then
    select pg_catalog.to_jsonb(b.name) into v_current from public.brands b
      where b.id = v_product.brand_id for share;
  elsif v_conflict.field = 'categoryName' then
    select pg_catalog.to_jsonb(c.name) into v_current from public.categories c
      where c.id = v_product.category_id for share;
  elsif v_conflict.field = 'description' then
    -- Lock an existing content row too. The parent lock serialises this RPC;
    -- a later non-RPC content edit remains a subsequent edit, never overwritten.
    select c.description into v_description from public.product_content c
      where c.product_id = v_product.id and c.locale = 'en' for update;
    v_current := pg_catalog.to_jsonb(v_description);
  else
    v_current := pg_catalog.to_jsonb(v_product) -> v_column;
  end if;
  if coalesce(v_current, 'null'::jsonb) is distinct from coalesce(p_expected_value, 'null'::jsonb) then
    raise exception using errcode = 'SC003', message = 'stale_value';
  end if;

  -- Preserve every OTHER field's agreement (including earlier keep-shop decisions).
  -- A conflict is only generated from an existing base. Missing base needs review.
  select e.field_changes -> 'base' into v_base from public.sync_events e
    where e.entity_table = 'products' and e.entity_key = v_product.sku
      and e.operation = 'upsert' and e.status = 'applied'
      and pg_catalog.jsonb_typeof(e.field_changes -> 'base') = 'object'
    order by e.created_at desc, e.id desc limit 1;
  if v_base is null then
    raise exception using errcode = 'SC006', message = 'missing_agreement';
  end if;
  v_value := coalesce(v_conflict.sheet_value, 'null'::jsonb);
  if p_choice = 'sheet' then
    if v_conflict.field in ('brandName', 'categoryName') then
      if pg_catalog.jsonb_typeof(v_value) <> 'string' then
        raise exception using errcode = 'SC005', message = 'invalid_relation';
      end if;
      -- Resolve only existing names, as the normal sync does. Ambiguous names refuse.
      if v_conflict.field = 'brandName' then
        select b.id into strict v_relation from public.brands b
          where pg_catalog.lower(b.name) = pg_catalog.lower(v_value #>> '{}') for share;
      else
        select c.id into strict v_relation from public.categories c
          where pg_catalog.lower(c.name) = pg_catalog.lower(v_value #>> '{}') for share;
      end if;
      v_value := pg_catalog.to_jsonb(v_relation);
    end if;
    if v_conflict.field = 'description' then
      if pg_catalog.jsonb_typeof(v_value) not in ('string', 'null') then
        raise exception using errcode = 'SC005', message = 'invalid_description';
      end if;
      insert into public.product_content(product_id, locale, name, description)
        values (v_product.id, 'en', v_product.display_name, v_value #>> '{}')
        on conflict (product_id, locale) do update set description = excluded.description;
    else
      -- The identifier is selected ONLY by the whitelist, never from caller text.
      -- jsonb_populate_record applies the column's own type; constraints still apply.
      execute pg_catalog.format(
        'update public.products set %1$I = (pg_catalog.jsonb_populate_record(null::public.products, pg_catalog.jsonb_build_object(%2$L, $1))).%1$I where id = $2',
        v_column, v_column
      ) using v_value, v_product.id;
    end if;
  end if;

  -- For keep-shop the rejected Sheet value is the base, so next sync writes shop out.
  v_base := pg_catalog.jsonb_set(v_base, array[v_conflict.field], coalesce(v_conflict.sheet_value, 'null'::jsonb));
  -- Match domain/sync.ts: canonical scalar fields then FNV-1a over UTF-16 units.
  -- Catalogue values are only strings, integer TZS/settings, booleans and null.
  for v_entry in select key, value from pg_catalog.jsonb_each(v_base)
    where key <> 'variantLabel' and value <> 'null'::jsonb order by key collate "C"
  loop
    case pg_catalog.jsonb_typeof(v_entry.value)
      when 'string' then
        -- ECMAScript String.trim whitespace, not merely PostgreSQL's space trim.
        v_token := 's:' || pg_catalog.btrim(v_entry.value #>> '{}',
          U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF');
      when 'number' then v_token := 'n:' || (v_entry.value #>> '{}');
      when 'boolean' then v_token := case when v_entry.value = 'true'::jsonb then 'b:1' else 'b:0' end;
      else raise exception using errcode = 'SC006', message = 'invalid_agreement';
    end case;
    if v_canonical <> '{' then v_canonical := v_canonical || ';'; end if;
    v_canonical := v_canonical || v_entry.key || '=' || v_token;
  end loop;
  v_canonical := v_canonical || '}';
  for v_index in 1..pg_catalog.char_length(v_canonical) loop
    v_code := pg_catalog.ascii(pg_catalog.substr(v_canonical, v_index, 1));
    v_units := case when v_code > 65535
      then array[55296 + ((v_code - 65536) / 1024), 56320 + ((v_code - 65536) % 1024)]
      else array[v_code] end;
    foreach v_unit in array v_units loop
      v_signed := (case when v_hash > 9223372036854775807 then v_hash - 18446744073709551616 else v_hash end)::bigint;
      v_signed := v_signed # v_unit::bigint;
      v_hash := pg_catalog.mod((case when v_signed < 0 then v_signed::numeric + 18446744073709551616 else v_signed::numeric end) * 1099511628211, 18446744073709551616);
    end loop;
  end loop;
  v_signed := (case when v_hash > 9223372036854775807 then v_hash - 18446744073709551616 else v_hash end)::bigint;
  v_fingerprint := pg_catalog.lpad(pg_catalog.to_hex(v_signed), 16, '0');
  v_now := pg_catalog.clock_timestamp();
  insert into public.sync_events(
    source, direction, operation, entity_table, entity_id, entity_key,
    field_changes, fingerprint, status, idempotency_key, applied_at, created_at
  ) values (
    'system', 'sheet_to_db', 'upsert', 'products', v_product.id, v_product.sku,
    pg_catalog.jsonb_build_object('base', v_base, 'conflict_id', v_conflict.id),
    v_fingerprint, 'applied', 'resolve:' || v_conflict.id::text, v_now, v_now
  ) returning id into v_event;

  -- Invalidate echo shortcuts: the Sheet has not been written yet. The durable
  -- field base above drives comparison; the next normal sync computes FNV hashes.
  insert into public.sync_state(
    entity_table, entity_key, entity_id, db_fingerprint, sheet_fingerprint,
    last_source, last_synced_at
  ) values (
    'products', v_product.sku, v_product.id, null, null,
    case when p_choice = 'sheet' then 'sheet'::public.sync_source else 'admin'::public.sync_source end,
    v_now
  ) on conflict (entity_table, entity_key) do update set
    entity_id = excluded.entity_id, db_fingerprint = null, sheet_fingerprint = null,
    last_source = excluded.last_source, last_synced_at = excluded.last_synced_at,
    version = public.sync_state.version + 1;

  insert into public.audit_events(
    action, entity_table, entity_id, entity_key, actor_type, actor_admin_id,
    source, before_data, after_data, changed_fields
  ) values (
    -- actor_type enum is (customer, staff, system, sync); dashboard users are 'staff'.
    'catalogue.conflict_resolved', 'products', v_product.id, v_product.sku, 'staff', v_actor,
    'admin', pg_catalog.jsonb_build_object(v_conflict.field, v_current),
    pg_catalog.jsonb_build_object('conflict_id', v_conflict.id, 'choice', p_choice,
      'value', case when p_choice = 'sheet' then v_conflict.sheet_value else v_current end,
      'agreement_event_id', v_event), array[v_conflict.field]
  );
  update public.sync_conflicts set
    resolution = case when p_choice = 'sheet' then 'sheet_wins'::public.sync_conflict_resolution else 'db_wins'::public.sync_conflict_resolution end,
    resolved_by = v_actor, resolved_at = v_now, note = 'Settled atomically in the dashboard.'
    where id = v_conflict.id;
  return pg_catalog.jsonb_build_object('sku', v_product.sku, 'field', v_conflict.field);
end;
$$;

revoke execute on function public.jojo_resolve_sheet_conflict(uuid, text, jsonb) from public, anon, service_role;
grant execute on function public.jojo_resolve_sheet_conflict(uuid, text, jsonb) to authenticated;

commit;
