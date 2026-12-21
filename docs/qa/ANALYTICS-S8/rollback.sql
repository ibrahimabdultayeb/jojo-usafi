-- Rehearsal only, on a disposable local Supabase instance.
-- A real rollback restores the previous app before dropping this reader.
begin;
drop function public.jojo_customer_rhythm();
do $$
begin
  if to_regprocedure('public.jojo_customer_rhythm()') is not null
     or to_regprocedure('public.jojo_stock_forecast()') is null then
    raise exception 'Unexpected function set after S8 removal';
  end if;
end $$;
rollback;

select to_regprocedure('public.jojo_customer_rhythm()') is not null as restored,
  has_function_privilege('authenticated','public.jojo_customer_rhythm()','EXECUTE') as signed_in,
  has_function_privilege('anon','public.jojo_customer_rhythm()','EXECUTE') as anonymous;
