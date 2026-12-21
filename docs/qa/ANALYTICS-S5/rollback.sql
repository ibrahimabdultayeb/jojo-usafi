begin;
drop function public.jojo_alerts();
drop function jojo_private.alert_overdue(timestamptz,timestamptz);
drop function jojo_private.alert_gaps();
drop function jojo_private.alert_holiday(date);
notify pgrst, 'reload schema';
commit;
