-- Rehearsal only. Discard all changes in this transaction.
begin;
create temporary table before_s9_rollback as
  select (select count(*) from public.progress_goals) as revisions,
    (select count(*) from public.audit_events where action='goal.set') as audit_count;
drop function public.jojo_progress_goals();
drop table public.progress_goals;
drop function jojo_private.record_goal();
do $$
begin
  if to_regclass('public.progress_goals') is not null
     or to_regprocedure('public.jojo_progress_goals()') is not null
     or to_regprocedure('jojo_private.record_goal()') is not null
     or to_regprocedure('public.jojo_progress_weeks(integer)') is null
     or (select count(*) from public.audit_events where action='goal.set') <>
        (select audit_count from before_s9_rollback) then
    raise exception 'Unexpected rollback result';
  end if;
end $$;
rollback;
select count(*) as restored_versions,
  (select count(*) from public.audit_events where action='goal.set') as retained_audits,
  has_function_privilege('authenticated','public.jojo_progress_goals()','execute') as staff_read,
  has_function_privilege('anon','public.jojo_progress_goals()','execute') as public_read
from public.progress_goals;
