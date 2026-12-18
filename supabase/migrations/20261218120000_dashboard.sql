-- D1. No backfill: today's cost cannot reconstruct a historical sale.
create table public.product_costs (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  unit_cost_tzs integer not null check (unit_cost_tzs >= 0),
  effective_from timestamptz not null default now(),
  set_by uuid default auth.uid() references auth.users(id),
  note text,
  created_at timestamptz not null default clock_timestamp()
);
create index product_costs_latest on public.product_costs
  (product_id, effective_from desc, created_at desc, id desc);
alter table public.product_costs enable row level security;
revoke all on public.product_costs from public, anon, authenticated;
grant select, insert (product_id, unit_cost_tzs, effective_from, set_by, note)
  on public.product_costs to authenticated;
grant select, insert on public.product_costs to service_role;
create policy costs_read on public.product_costs for select to authenticated
  using ((select public.jojo_admin_role()) in ('owner','manager'));
create policy costs_append on public.product_costs for insert to authenticated
  with check ((select public.jojo_admin_role()) in ('owner','manager') and set_by = (select auth.uid()));

alter table public.order_items add column unit_cost_tzs integer check (unit_cost_tzs >= 0);
-- A table-level SELECT would override column restrictions even with RLS.
revoke select, update on public.order_items from public, anon, authenticated;
revoke update (unit_cost_tzs) on public.order_items from public, anon, authenticated;
grant select (id, order_id, product_id, sku, product_name, variant_label, pack_size_label,
  brand_name, quantity, unit_price_tzs, line_total_tzs, position, created_at)
  on public.order_items to authenticated;

create function public.jojo_capture_item_cost() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select c.unit_cost_tzs into new.unit_cost_tzs
  from public.product_costs c
  where c.product_id = new.product_id and c.effective_from <= now()
  order by c.effective_from desc, c.created_at desc, c.id desc limit 1;
  return new;
end;
$$;
revoke execute on function public.jojo_capture_item_cost() from public, anon, authenticated;
create trigger capture_item_cost before insert on public.order_items
  for each row execute function public.jojo_capture_item_cost();
