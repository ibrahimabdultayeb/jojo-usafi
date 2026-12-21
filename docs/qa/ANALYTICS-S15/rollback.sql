-- S15 rollback rehearsal. LOCAL ONLY (throwaway jojo-s15 stack); it always rolls back.
-- S15 adds two read-only functions and changes nothing else, so undoing it is two drops.
-- For a real rollback: restore the previous app first (it never calls these functions),
-- then the database owner runs the two drops in a new migration and reloads the API cache:
--   drop function public.jojo_analytics_funnel_by(timestamptz,timestamptz,text,text,text,text,text,text);
--   drop function jojo_private.web_funnel_sessions(timestamptz,timestamptz,text,text,text,text,text);
--   notify pgrst, 'reload schema';
-- No table, event, order or setting needs restoring, and no data is lost.
begin;
drop function public.jojo_analytics_funnel_by(timestamptz,timestamptz,text,text,text,text,text,text);
drop function jojo_private.web_funnel_sessions(timestamptz,timestamptz,text,text,text,text,text);

do $$
begin
  if to_regprocedure('public.jojo_analytics_funnel_by(timestamptz,timestamptz,text,text,text,text,text,text)') is not null
    or to_regprocedure('jojo_private.web_funnel_sessions(timestamptz,timestamptz,text,text,text,text,text)') is not null then
    raise exception 'S15 rollback failed: a function is still there';
  end if;
  -- Everything S15 was built on is untouched: the existing funnel and the shared pieces.
  if to_regprocedure('public.jojo_analytics_funnel(timestamptz,timestamptz,text,text,text,text,text)') is null
    or to_regprocedure('jojo_private.web_cohort(timestamptz,timestamptz,text,text,text,text,text)') is null
    or to_regprocedure('jojo_private.web_context(timestamptz,timestamptz)') is null
    or to_regprocedure('public.jojo_analytics_sources_devices(timestamptz,timestamptz,text,text,text,text,text)') is null
    or to_regclass('jojo_private.web_exclusions') is null then
    raise exception 'S15 rollback removed something it should not have';
  end if;
  raise notice 'S15 rollback rehearsal: both functions gone, existing reports intact';
end $$;
rollback;

select to_regprocedure('public.jojo_analytics_funnel_by(timestamptz,timestamptz,text,text,text,text,text,text)') is not null as report_restored,
  to_regprocedure('jojo_private.web_funnel_sessions(timestamptz,timestamptz,text,text,text,text,text)') is not null as helper_restored,
  (select count(*) from supabase_migrations.schema_migrations) as migrations_recorded;
