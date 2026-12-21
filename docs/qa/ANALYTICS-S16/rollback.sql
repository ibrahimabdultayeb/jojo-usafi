-- S16 rollback rehearsal. LOCAL ONLY (throwaway jojo-s15 stack); it always rolls back.
-- S16 adds three read-only functions and changes nothing else, so undoing it is three drops.
-- For a real rollback: restore the previous app first (it never calls these functions),
-- then the database owner runs the three drops in a new migration and reloads the API cache:
--   drop function public.jojo_analytics_product_opportunities(timestamptz,timestamptz,text,text,text,text,text);
--   drop function jojo_private.web_stock_views(timestamptz);
--   drop function jojo_private.web_clean_from();
--   notify pgrst, 'reload schema';
-- No table, event, order, stock or setting needs restoring, and no data is lost.
begin;
drop function public.jojo_analytics_product_opportunities(timestamptz,timestamptz,text,text,text,text,text);
drop function jojo_private.web_stock_views(timestamptz);
drop function jojo_private.web_clean_from();

do $$
begin
  if to_regprocedure('public.jojo_analytics_product_opportunities(timestamptz,timestamptz,text,text,text,text,text)') is not null
    or to_regprocedure('jojo_private.web_stock_views(timestamptz)') is not null
    or to_regprocedure('jojo_private.web_clean_from()') is not null then
    raise exception 'S16 rollback failed: a function is still there';
  end if;
  -- Everything S16 was built on, and the reports beside it, are untouched.
  if to_regprocedure('public.jojo_analytics_products(timestamptz,timestamptz,text,text,text,text,text)') is null
    or to_regprocedure('public.jojo_analytics_funnel_by(timestamptz,timestamptz,text,text,text,text,text,text)') is null
    or to_regprocedure('public.jojo_alerts()') is null
    or to_regprocedure('jojo_private.web_cohort(timestamptz,timestamptz,text,text,text,text,text)') is null
    or to_regprocedure('jojo_private.web_sales(timestamptz,timestamptz,text,text,text,text,text)') is null
    or to_regclass('public.progress_settings') is null or to_regclass('jojo_private.web_exclusions') is null then
    raise exception 'S16 rollback removed something it should not have';
  end if;
  raise notice 'S16 rollback rehearsal: three functions gone, every other report intact';
end $$;
rollback;

select to_regprocedure('public.jojo_analytics_product_opportunities(timestamptz,timestamptz,text,text,text,text,text)') is not null as report_restored,
  to_regprocedure('jojo_private.web_stock_views(timestamptz)') is not null as stock_restored,
  to_regprocedure('jojo_private.web_clean_from()') is not null as clean_restored,
  (select count(*) from supabase_migrations.schema_migrations) as migrations_recorded;
