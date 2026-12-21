-- S5. Run via psql -v ON_ERROR_STOP=1 on a freshly reset disposable local
-- Supabase only. All data is synthetic, transaction-scoped and rolled back.
begin;
set local timezone = 'Africa/Dar_es_Salaam';
do $$ begin
  if exists(select from public.orders) or exists(select from public.admin_profiles)
    or exists(select from public.web_events) then raise exception 'Requires isolated empty stack'; end if;
  if has_function_privilege('anon','public.jojo_alerts()','execute')
    or has_function_privilege('service_role','public.jojo_alerts()','execute')
    or has_function_privilege('authenticated','jojo_private.alert_gaps()','execute')
    then raise exception 'Unexpected function grants'; end if;
end $$;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000005');
insert into public.admin_profiles(auth_user_id,full_name,role)
  values ('00000000-0000-4000-8000-000000000005','Local alerts test','order_staff');
set local role authenticated;
do $$ begin
  perform public.jojo_alerts();
  raise exception 'No staff identity was accepted';
exception when insufficient_privilege then null;
end $$;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000005';
do $$ begin
  if exists(select from public.jojo_alerts()) then raise exception 'Expected quiet'; end if;
end $$;
reset role;

create function pg_temp.check_alert(k text, n int) returns void language plpgsql as $$
declare
  seen int;
begin
  select count(*) into seen from public.jojo_alerts() a where a.kind=k;
  if seen<>n then raise exception '% expected %, got %',k,n,seen; end if;
  raise notice 'PASS % rows %',k,n;
end $$;

create function pg_temp.sale(t timestamptz, ch text default 'storefront', done boolean default false)
returns uuid language plpgsql as $$
declare
  sale_id uuid;
begin
  insert into public.orders(channel,customer_name,customer_phone_e164,delivery_zone_name,
    delivery_address,delivery_fee_tzs,subtotal_tzs,total_tzs,payment_preference,state,placed_at,
    completed_at,payment_status,payment_method,paid_at)
  values(ch,'Local fixture','+255700980105','Local zone','Local fixture only',0,1000,1000,'cash_on_delivery',
    (case when done then 'completed' else 'new' end)::public.order_state,t,
    case when done then t end,(case when done then 'paid' else 'unpaid' end)::public.payment_status,
    case when done then 'cash'::public.payment_method end,case when done then t end)
  returning id into sale_id;
  return sale_id;
end $$;

insert into public.brands(code,slug,name) values ('S5','s5','Local fixtures');
insert into public.categories(code,slug,name) values ('S5','s5','Local fixtures');
insert into public.product_families(code,slug,name,brand_id,category_id)
  select 'S5','s5','Local',b.id,c.id from public.brands b,public.categories c where b.code='S5' and c.code='S5';
insert into public.products(family_id,brand_id,category_id,sku,slug,display_name,price_tzs,lifecycle)
  select f.id,brand_id,category_id,'S5-'||s,'s5-'||s,
    case s when 1 then 'Dishwashing Liquid Lime Fresh' else 'Ocean Breeze Laundry Detergent' end,1000,'active'
  from public.product_families f, generate_series(1,2) s where f.code='S5';
insert into public.inventory(product_id,on_hand)
  select id,case sku when 'S5-1' then 0 else 1 end from public.products where sku like 'S5-%';
insert into public.inventory_movements(product_id,kind,on_hand_delta,on_hand_after,reserved_after,occurred_at)
  select id,'receipt',1,1,0,now()-interval '24 days' from public.products where sku='S5-2';
insert into jojo_private.web_coverage(started) values (current_date-110)
  on conflict(singleton) do update set started=excluded.started;
update public.progress_settings set web_counts_from=current_date-110;

-- 1. View thresholds are alternatives. Clean and excluded windows matter.
savepoint views;
insert into public.web_events(session_id,event,path,locale,source,device,product_id,occurred_at)
  select gen_random_uuid(),'product_view','/shop','en','direct','mobile',p.id,now()-interval '1 day'
  from public.products p,generate_series(1,7) where p.sku='S5-1';
insert into public.web_events(session_id,event,path,locale,source,device,product_id,occurred_at)
  select gen_random_uuid(),'product_view','/shop','en','direct','mobile',p.id,now()-interval '1 second'
  from public.products p,generate_series(1,2) where p.sku='S5-1';
select pg_temp.check_alert('out_of_stock',0);
insert into public.web_events(session_id,event,path,locale,source,device,product_id,occurred_at)
  select gen_random_uuid(),'product_view','/shop','en','direct','mobile',id,now()-interval '2 days'
  from public.products where sku='S5-1';
select pg_temp.check_alert('out_of_stock',1);
insert into jojo_private.web_exclusions(starts_at,ends_at,reason)
  values(now()-interval '3 days',now()-interval '1 hour','local test');
select pg_temp.check_alert('out_of_stock',0);
insert into public.web_events(session_id,event,path,locale,source,device,product_id,occurred_at)
  select gen_random_uuid(),'product_view','/shop','en','direct','mobile',id,now()-interval '1 second'
  from public.products where sku='S5-1';
select pg_temp.check_alert('out_of_stock',1);
update public.progress_settings set web_counts_from=null;
select pg_temp.check_alert('out_of_stock',0);
rollback to views;

-- 2. Four real units and a demo cannot trigger. Five at 4.8 days can.
savepoint pace;
insert into public.order_items(order_id,product_id,sku,product_name,quantity,unit_price_tzs,line_total_tzs)
  select pg_temp.sale(now()-interval '1 day',channel,true),id,sku,display_name,n,1000,1000*n
  from public.products, (values('storefront',4),('demo',30)) sales(channel,n) where sku='S5-2';
select pg_temp.check_alert('running_out',0);
insert into public.order_items(order_id,product_id,sku,product_name,quantity,unit_price_tzs,line_total_tzs)
  select pg_temp.sale(now()-interval '1 day','storefront',true),id,sku,display_name,1,1000,1000
  from public.products where sku='S5-2';
select pg_temp.check_alert('running_out',1);
update public.inventory set on_hand=2;
select pg_temp.check_alert('running_out',0);
rollback to pace;

-- 3. Only open minutes count. Saturday 17:30 to Monday 08:30 is exactly an hour.
do $$ begin
  if jojo_private.alert_overdue('2026-12-19 17:30+03','2026-12-21 08:30+03')
     or not jojo_private.alert_overdue('2026-12-19 17:30+03','2026-12-21 08:30:01+03')
     or jojo_private.alert_overdue('2026-12-20 07:00+03','2026-12-21 07:00+03')
    then raise exception 'Opening time boundary'; end if;
end $$;
savepoint waiting;
select pg_temp.sale(now()-interval '60 minutes'), pg_temp.sale(now()-interval '5 days','demo');
select pg_temp.check_alert('waiting',0);
select pg_temp.sale(now()-interval '5 days');
select pg_temp.check_alert('waiting',1);
do $$ begin
  if (select figures->>'count' from public.jojo_alerts() where kind='waiting')<>'1'
    then raise exception 'Waiting includes demo'; end if;
end $$;
rollback to waiting;

-- 4. Four prior samples at 10%. Last seven days with 299 sessions must
-- stay silent even at 0%. The 300th unlocks Worse. Same and thin bases stop it.
savepoint conversion;
insert into public.web_events(session_id,event,path,locale,source,device,occurred_at)
  select gen_random_uuid(),'page_view','/','en','direct','mobile',current_date-1
  from generate_series(1,299);
insert into public.web_events(session_id,event,path,locale,source,device,occurred_at,order_id)
  select gen_random_uuid(),case when n<=30 then 'order_placed' else 'page_view' end,
    '/','en','direct','mobile',current_date-7*i-1,
    case when n<=30 then pg_temp.sale(current_date-7*i-1) end
  from generate_series(1,4) i,generate_series(1,300) n;
select pg_temp.check_alert('conversion',0);
insert into public.web_events(session_id,event,path,locale,source,device,occurred_at)
  values(gen_random_uuid(),'page_view','/','en','direct','mobile',current_date-1);
select pg_temp.check_alert('conversion',1);
savepoint covered;
update public.progress_settings set web_counts_from=current_date-10;
select pg_temp.check_alert('conversion',0);
rollback to covered;
insert into public.web_events(session_id,event,path,locale,source,device,occurred_at,order_id)
  select gen_random_uuid(),'order_placed','/','en','direct','mobile',current_date-1,pg_temp.sale(current_date-1)
  from generate_series(1,32);
select pg_temp.check_alert('conversion',0);
rollback to conversion;

-- 5. Count failed attempts, including two on the same order, not just current states.
savepoint zone;
insert into public.order_events(order_id,kind,occurred_at)
  values(pg_temp.sale(now()-interval '2 days'),'delivery_failed',now()-interval '1 day'),
        (pg_temp.sale(now()-interval '2 days','demo'),'delivery_failed',now()-interval '1 day'),
        (pg_temp.sale(now()-interval '9 days'),'delivery_failed',now()-interval '8 days');
select pg_temp.check_alert('zone',0);
insert into public.order_events(order_id,kind,occurred_at)
  select id,'delivery_failed',now()-interval '1 hour' from public.orders where channel='storefront'
  order by placed_at desc limit 1;
select pg_temp.check_alert('zone',1);
rollback to zone;

-- 6. Strictly older than a day and still open. Never project complaint text.
savepoint issues;
insert into public.order_issues(order_id,kind,message,created_at)
  values(pg_temp.sale(now()-interval '3 days'),'other','PRIVATE TEST',now()-interval '24 hours'),
    (pg_temp.sale(now()-interval '3 days','demo'),'other','PRIVATE TEST',now()-interval '25 hours');
select pg_temp.check_alert('issue',0);
insert into public.order_issues(order_id,kind,message,created_at)
  values(pg_temp.sale(now()-interval '3 days'),'other','PRIVATE TEST',now()-interval '25 hours');
select pg_temp.check_alert('issue',1);
set local role authenticated;
do $$ begin
  if not exists(select from public.jojo_alerts() where kind='issue') or
     exists(select from public.jojo_alerts() a where row_to_json(a)::text ~* 'tzs|amount|price|profit|revenue|PRIVATE TEST|phone|email')
    then raise exception 'Order staff projection'; end if;
end $$;
reset role;
update public.order_issues set status='resolved' where created_at<now()-interval '24 hours';
select pg_temp.check_alert('issue',0);
rollback to issues;

-- 7. Four named misses, five unlabelled misses and one hit are insufficient.
savepoint searches;
insert into public.web_events(session_id,event,path,locale,source,device,occurred_at,search_query,search_results)
  select gen_random_uuid(),'search','/shop','sw','direct','mobile',now()-interval '1 hour',
    case when i<=5 then 'sabuni' end,case when i=5 then 1 else 0 end from generate_series(1,10) i;
select pg_temp.check_alert('search',0);
insert into public.web_events(session_id,event,path,locale,source,device,occurred_at,search_query,search_results)
  values(gen_random_uuid(),'search','/shop','sw','direct','mobile',now()-interval '1 hour','sabuni',0);
select pg_temp.check_alert('search',1);
rollback to searches;

-- 8a. Last complete EAT week. Avoid a zero-visit day in the rate test.
savepoint missing;
insert into public.web_events(session_id,event,path,locale,source,device,occurred_at)
  values(gen_random_uuid(),'page_view','/','en','direct','mobile',date_trunc('week',now())-interval '1 day');
select pg_temp.sale(date_trunc('week',now())-interval '1 day') from generate_series(1,4);
select pg_temp.check_alert('tracking',0);
select pg_temp.sale(date_trunc('week',now())-interval '1 day');
select pg_temp.check_alert('tracking',1);
select pg_temp.sale(date_trunc('week',now())-interval '1 day') from generate_series(1,5);
insert into public.web_events(session_id,event,path,locale,source,device,occurred_at,order_id)
  select gen_random_uuid(),'order_placed','/','en','direct','mobile',placed_at,id from public.orders limit 7;
select pg_temp.check_alert('tracking',0);
rollback to missing;

-- 8b. A covered zero with arrivals, or a typical weekday at the threshold.
savepoint gap;
select pg_temp.sale(current_date-1);
select pg_temp.check_alert('tracking',1);
rollback to gap;
insert into public.web_events(session_id,event,path,locale,source,device,occurred_at)
  select gen_random_uuid(),'page_view','/','en','direct','mobile',current_date-7*i-1
  from generate_series(1,4) i,generate_series(1,19);
select pg_temp.check_alert('tracking',0);
insert into public.web_events(session_id,event,path,locale,source,device,occurred_at)
  select gen_random_uuid(),'page_view','/','en','direct','mobile',current_date-7*i-1
  from generate_series(1,4) i;
select pg_temp.check_alert('tracking',1);
insert into jojo_private.web_exclusions(starts_at,ends_at,reason) values(current_date-1,current_date,'local test');
select pg_temp.check_alert('tracking',0);
rollback;
