-- BE-09 / UNAPPLIED. DEVELOPMENT ONLY. No production checkout rewrite.
-- Placement upsert and BEFORE INSERT validation are in the SAME transaction.
begin;
select jojo_qa.assert_dev();
do $$
begin
  -- Do not grandfather old keyed replay bindings made before this safeguard.
  if exists (select 1 from public.orders where left(coalesce(customer_note,''),7) = 'QA-RUN:') then
    raise exception 'BLOCKED: binding.preexisting-fixture-orders';
  end if;
end;
$$;

create function jojo_qa.require_owned_order_customer() returns trigger
language plpgsql security definer set search_path = '' as $$
declare c public.customers; r jojo_qa.runs; receipt jojo_qa.receipts;
begin
  if left(coalesce(new.customer_note,''),7) <> 'QA-RUN:' then
    return new;
  end if;
  perform jojo_qa.assert_dev();
  if not jojo_qa.valid_uuid(substr(new.customer_note,8)) then
    raise exception 'BLOCKED: binding.marker' using errcode = 'JQ001';
  end if;
  select * into r from jojo_qa.runs where active and marker = new.customer_note;
  if not found then raise exception 'BLOCKED: binding.run' using errcode = 'JQ001'; end if;
  perform jojo_qa.assert_lease(jsonb_build_object('owner',r.owner,'runId',r.run_id,
    'marker',r.marker,'projectRef','dyjhacbbedytcstxxjzl'));
  -- The upsert already holds the conflicting customer row lock until commit.
  -- This additional lock also protects a direct run-marked order insertion.
  select * into c from public.customers where id = new.customer_id for update;
  if not found or c.notes is distinct from new.customer_note
     or c.phone_e164 is distinct from new.customer_phone_e164 then
    raise exception 'BLOCKED: binding.customer-not-owned' using errcode = 'JQ001';
  end if;
  select * into receipt from jojo_qa.receipts where run_id=r.run_id
    and table_name='customers' and row_id=c.id and marker=r.marker and not deleted;
  if not found or receipt.snapshot->>'phone_e164' is distinct from c.phone_e164 then
    raise exception 'BLOCKED: binding.customer-receipt' using errcode = 'JQ001';
  end if;
  return new;
end;
$$;
revoke all on function jojo_qa.require_owned_order_customer() from public, anon, authenticated, service_role;
create trigger qa_order_customer_binding before insert on public.orders
  for each row execute function jojo_qa.require_owned_order_customer();
commit;
