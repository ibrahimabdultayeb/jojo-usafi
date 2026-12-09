-- BE-01: authenticated staff must use transactional lifecycle operations.
-- RLS still decides which rows can be read or annotated.
-- Order RPCs remain service-only behind server authorize(); stock RPCs are
-- SECURITY DEFINER and check jojo_manages_catalogue() themselves.
-- Function owners and service_role retain their existing privileges.

begin;

-- Table REVOKE does not remove the column grants from migrations 0010/0013.
revoke update on public.orders from public, anon, authenticated;
revoke update (
  state,
  payment_status, payment_method, payment_reference, paid_at,
  cancellation_reason, delivery_failure_reason,
  confirmed_at, preparing_at, dispatched_at,
  completed_at, cancelled_at, failed_at,
  whatsapp_opened_at, staff_note
) on public.orders from public, anon, authenticated;

-- Annotations remain writable; lifecycle timestamps/reasons and
-- reservation_released_at remain transaction-owned.
grant update (staff_note, whatsapp_opened_at) on public.orders to authenticated;

-- INSERT must also be closed: opening balances and upserts bypass the ledger.
-- Sheet initialization uses service_role to create a zero balance.
-- Receipt/count SECURITY DEFINER functions can still create missing rows.
revoke insert, update, delete on public.inventory from public, anon, authenticated;

commit;
