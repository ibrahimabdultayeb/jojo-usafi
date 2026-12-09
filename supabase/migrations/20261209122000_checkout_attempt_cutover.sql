-- BE-02 cutover PRECONDITION: keyed frontend + server deployed, old requests
-- drained, and ALL service callers (including operational scripts and DB tests)
-- migrated. Do not blindly apply both migrations to an active legacy checkout.
-- See docs/qa/BE-02/client-contract.md for the staged rollout.
begin;

drop function public.jojo_place_order(
  jsonb, text, text, text, text, public.payment_preference,
  text, text, text, text, text, text, text
);

-- The underlying private function remains reachable only by the definer owner.
revoke all on function jojo_private.jojo_place_order(
  jsonb, text, text, text, text, public.payment_preference,
  text, text, text, text, text, text, text
) from public, anon, authenticated, service_role;

commit;
