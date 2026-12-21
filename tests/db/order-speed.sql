-- Disposable, empty local Supabase only. All fixtures roll back together.
begin;
set local timezone='Africa/Dar_es_Salaam';
do $$ begin
  if exists(select from public.orders) or exists(select from public.admin_profiles)
    then raise exception 'Requires an empty isolated database'; end if;
  if has_function_privilege('anon','public.jojo_order_speed(date)','execute')
    or has_function_privilege('service_role','public.jojo_order_speed(date)','execute')
    or has_function_privilege('anon','public.jojo_set_opening_hours(jsonb,timestamptz)','execute')
    or has_function_privilege('authenticated','jojo_private.open_at(timestamptz,jsonb)','execute')
    then raise exception 'Unexpected grants'; end if;
end $$;

-- Unit tests use actual production functions, including the deadline clock
-- across short days, an overnight shift and the Sunday-to-Monday boundary.
do $$
declare
  h jsonb := (select opening_hours from public.shop_settings);
  night jsonb := '[null,null,null,null,null,null,["22:00","02:00"]]';
  short jsonb := '[["08:00","08:30"],null,["10:00","12:00"],null,null,null,null]';
begin
  assert jojo_private.open_at('2026-12-21 08:00+03',h);
  assert not jojo_private.open_at('2026-12-21 18:00+03',h);
  assert not jojo_private.open_at('2026-12-21 23:00+03',h);
  assert not jojo_private.open_at('2026-12-20 09:00+03',h);
  assert not jojo_private.open_at('2026-12-21 07:00+03',h);
  assert jojo_private.first_open_hour('2026-12-21 23:00+03',h)='2026-12-22 09:00+03';
  assert jojo_private.first_open_hour('2026-12-21 07:00+03',h)='2026-12-21 09:00+03';
  assert jojo_private.first_open_hour('2026-12-19 17:30+03',h)='2026-12-21 08:30+03';
  assert not jojo_private.alert_overdue('2026-12-19 17:30+03','2026-12-21 08:30+03');
  assert jojo_private.alert_overdue('2026-12-19 17:30+03','2026-12-21 08:30:01+03');
  assert jojo_private.first_open_hour('2026-12-19 17:00+03',h)='2026-12-19 18:00+03';
  assert not jojo_private.alert_overdue('2026-12-19 17:00+03','2026-12-20 12:00+03');
  assert not jojo_private.alert_overdue('2026-12-19 17:00+03','2026-12-21 08:00+03');
  assert jojo_private.alert_overdue('2026-12-19 17:00+03','2026-12-21 08:00:01+03');
  assert jojo_private.open_at('2026-12-21 01:30+03',night);
  assert not jojo_private.open_at('2026-12-21 02:00+03',night);
  assert jojo_private.first_open_hour('2026-12-20 23:30+03',night)='2026-12-21 00:30+03';
  assert jojo_private.first_open_hour('2026-12-21 07:00+03',short)='2026-12-23 10:30+03';
end $$;

insert into auth.users(id) select ('00000000-0000-4000-8000-00000000001'||i)::uuid from generate_series(1,5) i;
insert into public.admin_profiles(auth_user_id,full_name,role,active)
select ('00000000-0000-4000-8000-00000000001'||i)::uuid,'Local fixture '||i,
  (array['owner','manager','order_staff','manager'])[i]::public.admin_role,i<>4
from generate_series(1,4) i;
update public.progress_settings set trading_since=date_trunc('week',now())::date-70;

-- 1..10 minute confirmations plus three outside hours and two demos.
with cases as (
  select time '08:15' as t,i as minutes,'storefront' as channel from generate_series(1,10) i
  union all values (time '23:00',600,'storefront'),(time '07:00',90,'storefront'),
    (time '21:00',721,'storefront'),(time '12:00',500,'demo'),(time '23:00',610,'demo')
), stamps as (
  select channel,date_trunc('week',now())::date-7+t as p, minutes*interval '1 minute' as delay from cases
)
insert into public.orders(channel,customer_name,customer_phone_e164,delivery_zone_name,
  delivery_address,delivery_fee_tzs,subtotal_tzs,total_tzs,payment_preference,state,placed_at,confirmed_at,
  preparing_at,dispatched_at,completed_at,payment_status,payment_method,paid_at)
select channel,'Test only','+255700980113','Local zone','Local fixture',0,1000,1000,'cash_on_delivery',
  'completed',p,p+delay,p+delay+interval '6 min',p+delay+interval '16 min',p+delay+interval '36 min',
  'paid','cash',p+delay+interval '36 min' from stamps;

set local role authenticated;
do $$
declare
  monday date := date_trunc('week',now())::date-7;
  report jsonb;
  w jsonb;
  s2 jsonb;
  s9 jsonb;
  h jsonb := (select opening_hours from public.shop_settings);
  v timestamptz := (select updated_at from public.shop_settings);
  changed jsonb := jsonb_set(h,'{0,0}','"09:00"');
  saved timestamptz;
begin
  for i in 3..5 loop
    perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-00000000001'||i,true);
    begin
      perform public.jojo_set_opening_hours(changed,v);
      raise exception 'Unexpected writer %',i;
    exception when insufficient_privilege then null; end;
    if i>3 then
      begin
        perform public.jojo_order_speed(monday);
        raise exception 'Unexpected reader %',i;
      exception when insufficient_privilege then null; end;
    end if;
  end loop;
  for i in 1..3 loop
    perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-00000000001'||i,true);
    report := public.jojo_order_speed(monday);
    assert jsonb_array_length(report->'weeks')=8;
    assert report::text !~ 'phone|customer|tzs|money|placed_at|auth_user';
    w := report->'weeks'->7;
    assert (report->'weeks'->0#>>'{stages,confirm,median}') is null;
    assert w @> '{"hits":2,"due":3,"pending":0}';
    assert w->'stages'->'confirm' @> '{"n":10,"median":5.5,"p80":8.2}';
    assert w->'stages'->'prepare' @> '{"n":13,"median":6,"p80":6}';
    assert w->'stages'->'dispatch' @> '{"n":13,"median":10}';
    assert w->'stages'->'deliver' @> '{"n":13,"median":20}';
    assert w->'stages'->'total' @> '{"n":13,"median":43}';
    select x->'trading' into strict s2 from public.jojo_progress_weeks(2) x where x->>'start'=monday::text;
    assert s2 @> '{"confirmed":10,"confirmMinutes":5.5}';
    if i=1 then
      select x into strict s9 from jsonb_array_elements(public.jojo_progress_goals()->'months') x
        where x->>'start'=date_trunc('month',monday)::date::text;
      assert s9 @> '{"confirmed":10,"confirm":5.5}';
    end if;
  end loop;
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000012',true);
  update public.shop_settings set opening_hours=changed;
  assert not found, 'Manager may not update the row directly';
  saved := public.jojo_set_opening_hours(changed,v);
  perform public.jojo_set_opening_hours(changed,v);
  assert public.jojo_order_speed(monday)#>>'{weeks,7,stages,confirm,n}'='0';
  select x->'trading' into strict s2 from public.jojo_progress_weeks(2) x where x->>'start'=monday::text;
  assert s2 @> '{"confirmed":0,"confirmMinutes":null}';
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000011',true);
  select x into strict s9 from jsonb_array_elements(public.jojo_progress_goals()->'months') x
    where x->>'start'=date_trunc('month',monday)::date::text;
  assert s9 @> '{"confirmed":0,"confirm":null}';
  begin
    perform public.jojo_set_opening_hours(h,saved-interval '1 second');
    raise exception 'Stale save succeeded';
  exception when serialization_failure then null; end;
  begin
    perform public.jojo_set_opening_hours(jsonb_set(h,'{0,1}','"08:00"'),saved);
    raise exception 'Invalid hours accepted';
  exception when check_violation then null; end;
  perform public.jojo_set_opening_hours(h,saved);
  assert (select count(*) from public.audit_events where changed_fields=array['opening_hours'])=2;
  assert exists(select from public.audit_events where actor_label='Local fixture 2'
    and before_data->'opening_hours'=h and after_data->'opening_hours'=changed);
end $$;
reset role;
do $$ begin
  assert jojo_private.alert_overdue('2026-12-21 08:00+03','2026-12-21 09:10+03');
end $$;
rollback;
