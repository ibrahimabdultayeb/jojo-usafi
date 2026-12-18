-- Run only inside the local jojo-usafi Docker database with D1 test fixtures.
-- Verify costs under the normal authenticated role. Nothing is committed.
\set ON_ERROR_STOP on
begin;
do $$
declare
  actor record;
  product uuid;
  actual integer;
begin
  select p.id into strict product from public.products p
    where p.sku like 'ZZ%-P1' and exists (
      select 1 from public.product_costs c where c.product_id = p.id and c.effective_from > now()
    );
  if (select count(distinct role) from public.admin_profiles where active and email like 'zz%@jojo-usafi.test') <> 3 then
    raise exception 'Missing local role fixtures';
  end if;
  for actor in select role,auth_user_id from public.admin_profiles where active and email like 'zz%@jojo-usafi.test' loop
    perform set_config('request.jwt.claim.sub',actor.auth_user_id::text,true);
    set local role authenticated;
    if public.jojo_admin_role() is distinct from actor.role then raise exception 'Wrong actor'; end if;
    if actor.role = 'order_staff' then
      if exists (select from public.product_costs) then raise exception 'Staff read private costs'; end if;
      begin
        insert into public.product_costs(product_id,unit_cost_tzs) values(product,0);
        raise exception 'Staff inserted a cost';
      exception when insufficient_privilege then null;
      end;
    else
      insert into public.product_costs(product_id,unit_cost_tzs,note) values(product,0,'D5 LOCAL rollback');
      select unit_cost_tzs into strict actual from public.product_costs
        where product_id = product and effective_from <= now() and set_by = auth.uid()
        order by effective_from desc,created_at desc,id desc limit 1;
      if actual <> 0 then raise exception 'Incorrect effective cost'; end if;
      begin
        insert into public.product_costs(product_id,unit_cost_tzs,set_by) values(product,1,null);
        raise exception 'Spoofed author allowed';
      exception when insufficient_privilege then null;
      end;
      begin
        update public.product_costs set unit_cost_tzs=1 where product_id=product;
        raise exception 'History rewrite allowed';
      exception when insufficient_privilege then null;
      end;
    end if;
    reset role;
    raise notice 'D5 verified %', actor.role;
  end loop;
end $$;
rollback;
