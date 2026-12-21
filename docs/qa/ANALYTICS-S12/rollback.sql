-- ANALYTICS S12 rollback: removes jojo_delivery_performance() and its private
-- reason mapper. Nothing else depends on them, and they own no data: no table,
-- column, row or setting is created by the migration, so nothing is lost.
-- Rehearsed on a disposable local project only (see REPORT.md). Deploy the
-- previous app first, or the Progress page shows its "Data unavailable" card
-- in the Service section (the rest of the page keeps working).
begin;
drop function public.jojo_delivery_performance(date, date);
drop function jojo_private.delivery_reason(text);
-- Let the migration be applied again later through the normal process.
-- (Renumbered from 20261222110000, which S15's web_funnel_split also used.)
delete from supabase_migrations.schema_migrations where version = '20261222140000';

do $$
begin
  if to_regprocedure('public.jojo_delivery_performance(date,date)') is not null
    or to_regprocedure('jojo_private.delivery_reason(text)') is not null
    or to_regprocedure('public.jojo_progress_weeks(integer)') is null then
    raise exception 'S12 rollback failed';
  end if;
end $$;
notify pgrst, 'reload schema';
commit;

select to_regprocedure('public.jojo_delivery_performance(date,date)') is null as performance_removed,
  to_regprocedure('jojo_private.delivery_reason(text)') is null as mapper_removed,
  to_regprocedure('public.jojo_progress_weeks(integer)') is not null as scorecard_kept;
