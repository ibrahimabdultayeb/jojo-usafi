-- ADM-04: remove staff notes from customer-readable order rows.
begin;
lock table public.orders in access exclusive mode;
create table public.order_staff_notes (
  order_id uuid primary key references public.orders(id) on delete cascade,
  note text not null check (char_length(note) <= 2000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
alter table public.order_staff_notes enable row level security;
revoke all on public.order_staff_notes from public, anon, authenticated;
grant select, insert, update, delete on public.order_staff_notes to authenticated;
grant all on public.order_staff_notes to service_role;
create policy order_staff_notes_select on public.order_staff_notes
  for select to authenticated using ((select public.jojo_is_staff()));
create policy order_staff_notes_insert on public.order_staff_notes
  for insert to authenticated with check ((select public.jojo_is_staff()));
create policy order_staff_notes_update on public.order_staff_notes
  for update to authenticated using ((select public.jojo_is_staff()))
  with check ((select public.jojo_is_staff()));
create policy order_staff_notes_delete on public.order_staff_notes
  for delete to authenticated using ((select public.jojo_is_staff()));
create trigger order_staff_notes_updated_at before update on public.order_staff_notes
  for each row execute function public.jojo_set_updated_at();

-- Preserve text and last known order update time; historical author is unknown.
-- Overlength legacy notes abort the transaction; never silently truncate.
insert into public.order_staff_notes (order_id, note, updated_at)
select id, staff_note, updated_at from public.orders
where staff_note is not null and staff_note <> '';

-- Replace the note portion of the historical column grants (0010/0013/BE-01).
-- No functions, views or triggers reference this column.
revoke update (staff_note) on public.orders from public, anon, authenticated;
alter table public.orders drop column staff_note;
grant update (whatsapp_opened_at) on public.orders to authenticated;
notify pgrst, 'reload schema';
commit;
