-- S7 rehearsal only. Use the disposable local project after the DB suite.
-- Restore the previous app before a real rollback. Preserve settings privately.
begin;
drop function public.jojo_stock_forecast();
drop function public.jojo_set_stock_forecast(integer,integer,uuid);
alter table public.suppliers drop column lead_time_days;
alter table public.shop_settings
  drop column default_lead_time_days,
  drop column stock_cover_target_days;

do $$
begin
  if to_regprocedure('public.jojo_stock_forecast()') is not null
    or to_regprocedure('public.jojo_set_stock_forecast(integer,integer,uuid)') is not null
    or exists (select from information_schema.columns where table_schema='public'
      and table_name in ('suppliers','shop_settings')
      and column_name in ('lead_time_days','default_lead_time_days','stock_cover_target_days'))
    or to_regprocedure('public.jojo_progress_weeks(integer)') is null then
    raise exception 'S7 rollback failed';
  end if;
end $$;
rollback;

select to_regprocedure('public.jojo_stock_forecast()') is not null as forecast_restored,
  to_regprocedure('public.jojo_set_stock_forecast(integer,integer,uuid)') is not null as editor_restored,
  default_lead_time_days,stock_cover_target_days,
  (select count(*) from public.suppliers where lead_time_days is null) as suppliers_using_default
from public.shop_settings;
