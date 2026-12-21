-- Apply before deploying the keyed stock form. The original 3-argument RPC
-- remains the only implementation of the inventory and movement writes.
begin;

create table jojo_private.stock_receipt_attempts (
  attempt_key uuid primary key,
  actor_admin_id uuid not null,
  product_id uuid not null,
  quantity integer not null check (quantity > 0),
  reference text,
  response jsonb,
  created_at timestamptz not null default now()
);
alter table jojo_private.stock_receipt_attempts enable row level security;
revoke all on jojo_private.stock_receipt_attempts from public, anon, authenticated, service_role;

-- All four parameters are required here. Two- and three-argument calls
-- therefore resolve to the original function without ambiguity.
create function public.jojo_add_stock(
  p_product_id uuid,
  p_quantity integer,
  p_reference text,
  p_attempt_key uuid
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor uuid := public.jojo_admin_id();
  v_reference text := nullif(btrim(p_reference), '');
  v_result jsonb;
begin
  -- Recheck the current staff member even on a replay.
  if v_actor is null or public.jojo_manages_catalogue() is not true then
    raise exception 'Only an Owner or a Manager can change stock.' using errcode = '42501';
  end if;

  -- The unique insert waits for an in-flight attempt. A failed transaction
  -- rolls back the claim along with the receipt, so a retry can still win.
  insert into jojo_private.stock_receipt_attempts
    (attempt_key, actor_admin_id, product_id, quantity, reference)
  values (p_attempt_key, v_actor, p_product_id, p_quantity, v_reference)
  on conflict (attempt_key) do nothing;

  if found then
    v_result := public.jojo_add_stock(p_product_id, p_quantity, v_reference);
    update jojo_private.stock_receipt_attempts
       set response = v_result
     where attempt_key = p_attempt_key;
  else
    select response into v_result
      from jojo_private.stock_receipt_attempts
     where attempt_key = p_attempt_key
       and actor_admin_id = v_actor and product_id = p_product_id
       and quantity = p_quantity and reference is not distinct from v_reference;
    if not found or v_result is null then
      raise exception 'This receipt attempt does not match. Check Activity before starting a new receipt.'
        using errcode = '22023';
    end if;
  end if;
  return v_result;
end;
$$;

revoke all on function public.jojo_add_stock(uuid, integer, text, uuid) from public, anon, authenticated, service_role;
grant execute on function public.jojo_add_stock(uuid, integer, text, uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
