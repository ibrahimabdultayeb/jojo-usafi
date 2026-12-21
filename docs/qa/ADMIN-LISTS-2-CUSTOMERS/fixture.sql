-- Synthetic local tests only. Run through local.mjs in the private AL2C stack.
-- Customers by number n (dates are whole shop days before today in Dar es Salaam):
--     1-30   no orders
--    31-60   one order, still new (unpaid): "one order" in List, not on the Board
--    61-110  one paid, completed order                          -> Board: New
--   111-230  three paid, completed orders 8 days apart. S8: usual gap 8, due on day 10.
--            The last order was L = 1 + n % 26 days ago:
--              1-7 later -> Returning / Later   8-9 -> Returning / Due soon
--              10 due today, 11-19 overdue -> Due to reorder / Due now
--              20-26 overdue, past twice the due point -> Gone quiet / Due now
--            Every 9th also has a cancelled order (List counts it; S8 does not).
--   231-245  two paid, completed orders: S8 "too early to tell" -> Returning / Later
--   DEMO 1-3 demo-channel orders only (S8 excludes them)       -> not on the Board
-- Every 7th customer agreed to WhatsApp reminders.
begin;
do $$ begin if exists (select from public.customers) then raise exception 'Requires empty local customers'; end if; end $$;
insert into public.brands(code,slug,name) values('AL2C','al2c','LOCAL QA');
insert into public.categories(code,slug,name) values('AL2C','al2c','LOCAL QA');
insert into public.product_families(code,slug,name,brand_id,category_id)
  select 'AL2C','al2c','LOCAL QA',b.id,c.id from public.brands b, public.categories c where b.code='AL2C' and c.code='AL2C';
insert into public.products(sku,slug,family_id,brand_id,category_id,display_name,lifecycle,price_tzs)
  select 'QA-'||lpad(n::text,3,'0'),'qa-'||n,id,brand_id,category_id,
    (array['Hand wash','Dish soap','Laundry powder'])[1+n%3]||' '||n,'active',5000
  from public.product_families cross join generate_series(1,6) n where code='AL2C';
insert into public.delivery_zones(slug,name,fee_tzs,active) values ('al2c','LOCAL QA',0,true);

create temporary table qa_people on commit drop as
select n,
  case when n > 245 then 'DEMO · Mteja '||(n-245) else (array['Amina','Juma','Neema','Baraka','Zawadi','Halima','Musa','Rehema'])[1+n%8]||' QA '||lpad(n::text,3,'0') end as name,
  case when n > 245 then '+2557000000'||lpad((n-245)::text,2,'0') else '+25571'||lpad(n::text,7,'0') end as phone,
  n % 7 = 0 as consent,
  (now() at time zone 'Africa/Dar_es_Salaam')::date as today
from generate_series(1,248) n;

insert into public.customers(full_name,phone_e164,phone_display,marketing_opt_in)
select name, phone, case when n % 5 = 0 then null else '0'||substr(phone,5,3)||' '||substr(phone,8,3)||' '||substr(phone,11,3) end, consent
from qa_people;

-- days[] = completion days ago, oldest first; kind: 'paid' | 'pending' | 'cancelled'
create temporary table qa_orders on commit drop as
select p.n, p.name, p.phone, c.id as customer_id, o.days, o.kind, o.channel,
  ((p.today - o.days)::timestamp + time '12:00') at time zone 'Africa/Dar_es_Salaam' as done
from qa_people p join public.customers c on c.phone_e164 = p.phone
cross join lateral (
  select d as days, 'paid' as kind, 'storefront' as channel from unnest(case
    when p.n between 61 and 110 then array[3 + p.n % 40]
    when p.n between 111 and 230 then array[(1+p.n%26)+16,(1+p.n%26)+8,1+p.n%26]
    when p.n between 231 and 245 then array[30,15]
    else array[]::int[] end) d
  union all select 2, 'pending', 'storefront' where p.n between 31 and 60
  union all select 5, 'cancelled', 'storefront' where p.n between 111 and 230 and p.n % 9 = 0
  union all select 4, 'paid', 'demo' where p.n > 245
) o;

insert into public.orders(customer_id,channel,customer_name,customer_phone_e164,delivery_zone_name,
  delivery_address,delivery_zone_id,delivery_fee_tzs,subtotal_tzs,discount_tzs,total_tzs,
  payment_preference,payment_method,payment_status,state,cancellation_reason,
  placed_at,confirmed_at,dispatched_at,completed_at,paid_at,cancelled_at)
select q.customer_id, q.channel, q.name, q.phone, 'LOCAL QA', 'LOCAL QA', z.id, 0,
  10000 + q.n * 100, 0, 10000 + q.n * 100, 'cash_on_delivery',
  case when q.kind = 'paid' then 'cash'::public.payment_method end,
  case when q.kind = 'paid' then 'paid'::public.payment_status else 'unpaid' end,
  case q.kind when 'paid' then 'completed'::public.order_state when 'pending' then 'new' else 'cancelled' end,
  case when q.kind = 'cancelled' then 'Customer changed their mind' end,
  q.done - interval '1 day',
  case when q.kind = 'paid' then q.done - interval '20 hours' end,
  case when q.kind = 'paid' then q.done - interval '2 hours' end,
  case when q.kind = 'paid' then q.done end,
  case when q.kind = 'paid' then q.done end,
  case when q.kind = 'cancelled' then q.done end
from qa_orders q cross join public.delivery_zones z where z.slug = 'al2c';

update public.customers c set first_ordered_at = s.first, last_ordered_at = s.last
from (select customer_id, min(placed_at) first, max(placed_at) last from public.orders group by 1) s
where s.customer_id = c.id;

-- Order history, as the app writes it: website placement, staff steps, a person's words.
insert into public.order_events(order_id,kind,from_state,to_state,actor_type,actor_label,summary,occurred_at)
select o.id, 'order_created', null, 'new', 'customer', 'checkout', null, o.placed_at from public.orders o;
insert into public.order_events(order_id,kind,from_state,to_state,actor_type,actor_label,summary,occurred_at)
select o.id, 'state_changed', 'new', 'confirmed', 'staff', (array['Asha','Bakari','  Chausiku  '])[1+abs(hashtext(o.id::text))%3], null, o.confirmed_at
from public.orders o where o.confirmed_at is not null;
insert into public.order_events(order_id,kind,from_state,to_state,actor_type,actor_label,summary,occurred_at)
select o.id, 'state_changed', 'out_for_delivery', 'completed', 'staff', 'Asha', null, o.completed_at
from public.orders o where o.state = 'completed';
insert into public.order_events(order_id,kind,from_state,to_state,actor_type,actor_label,summary,occurred_at)
select o.id, 'cancelled', 'new', 'cancelled', 'staff', 'Bakari', o.cancellation_reason, o.cancelled_at
from public.orders o where o.state = 'cancelled';
insert into public.order_events(order_id,kind,from_state,to_state,actor_type,actor_label,summary,occurred_at)
select o.id, k.kind::public.order_event_kind, k.f::public.order_state, k.t::public.order_state, 'system', k.label, k.summary,
  o.placed_at + interval '10 minutes' * k.i
from (select * from public.orders where customer_name like 'Amina QA%' and state = 'completed' order by placed_at desc limit 3) o
cross join (values
  (1,'note_added',null,null,'system','Gate code 1234 — ring twice'),
  (2,'state_changed','delivery_failed','out_for_delivery','Asha',null),
  (3,'whatsapp_opened',null,null,'',null),
  (4,'staff_action',null,null,'checkout','  ')) k(i,kind,f,t,label,summary);

-- Stock (Owner and Manager only on screen).
insert into public.inventory(product_id,on_hand) select id, 40 from public.products where sku like 'QA-%';
insert into public.inventory_movements(product_id,kind,on_hand_delta,reserved_delta,on_hand_after,reserved_after,reason,actor_label,occurred_at)
select p.id, case when g % 4 = 0 then 'damage_loss'::public.inventory_movement_kind else 'receipt' end,
  case when g % 4 = 0 then -1 else 12 end, 0, 40, 0,
  case when g % 4 = 0 then 'Bottle split' when g % 3 = 0 then null else 'Delivery note '||g end,
  case when g % 5 = 0 then null else 'Mussa Store' end,
  now() - interval '7 hours' * g
from generate_series(1,36) g join public.products p on p.sku = 'QA-'||lpad((1+g%6)::text,3,'0');

-- Audit records (Owner and Manager only).
insert into public.audit_events(action,entity_table,entity_id,entity_key,actor_type,actor_label,source,changed_fields,before_data,after_data,occurred_at)
select 'product.updated','products',p.id,null,'staff','Owner Ibrahim','admin',array['price_tzs','storefront_visible'],
  jsonb_build_object('price_tzs',5000,'storefront_visible',false), jsonb_build_object('price_tzs',5500+g,'storefront_visible',true),
  now() - interval '5 hours' * g
from generate_series(1,12) g join public.products p on p.sku = 'QA-'||lpad((1+g%6)::text,3,'0');
insert into public.audit_events(action,entity_table,entity_key,actor_type,actor_label,source,changed_fields,before_data,after_data,occurred_at) values
  ('settings.updated','shop_settings','Shop settings','staff','Owner Ibrahim','admin',array['opening_hours'],
    '{"opening_hours":[["08:00","18:00"],null,null,null,null,null,null]}','{"opening_hours":[["09:00","17:00"],null,null,null,null,null,null]}', now() - interval '3 days'),
  ('goal.set','progress_goals','completedOrders/week','staff','Owner Ibrahim','admin',array['target'],'{"target":10}','{"target":12}', now() - interval '4 days'),
  ('website.publish','website','website','system',null,'system',null,null,null, now() - interval '6 days'),
  ('order.delivery_retry','orders','JU-000001','staff','Asha','admin',null,null,null, now() - interval '1 day');
commit;
