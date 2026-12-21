-- Synthetic local tests only. Run via local.mjs in the private AL1 stack.
begin;
do $$ begin if exists (select from products) then raise exception 'Requires empty local catalogue'; end if; end $$;
insert into brands(code,slug,name) values('AL1','al1','LOCAL QA');
insert into categories(code,slug,name) values('AL1','al1','LOCAL QA');
insert into product_families(code,slug,name,brand_id,category_id)
  select 'AL1','al1','LOCAL QA',b.id,c.id from brands b,categories c where b.code='AL1' and c.code='AL1';
insert into products(sku,slug,family_id,brand_id,category_id,display_name,lifecycle,price_tzs)
  select 'AL-'||lpad(n::text,3,'0'),'al-'||n,id,brand_id,category_id,
    (array['Hand wash','Cleaning liquid with a long product name','Dish soap','Laundry powder'])[1+n%4]||' '||n,
    'active',1000 from product_families cross join generate_series(1,201) n where code='AL1';
insert into inventory(product_id,on_hand)
  select id, (array[0,3,10,40])[1+right(sku,3)::int%4] from products where sku <> 'AL-201';
insert into inventory_movements(product_id,kind,on_hand_delta,reserved_delta,on_hand_after,reserved_after,occurred_at)
  select product_id,'receipt',on_hand+28,0,on_hand+28,0,now()-interval '40 days' from inventory;
insert into delivery_zones(slug,name,fee_tzs,active) values ('al1','LOCAL QA',0,true);
insert into orders(channel,customer_name,customer_phone_e164,delivery_zone_name,
  delivery_address,delivery_zone_id,delivery_fee_tzs,subtotal_tzs,discount_tzs,total_tzs,
  payment_preference,payment_method,payment_status,state,placed_at,confirmed_at,dispatched_at,completed_at,paid_at)
select channel,'LOCAL QA','+255700980117','LOCAL QA','LOCAL QA',id,0,amt,0,amt,
  'cash_on_delivery','cash','paid','completed',now()-interval '4 days',now()-interval '3 days',
  now()-interval '2 days',now()-interval '1 day',now()-interval '1 day'
from delivery_zones cross join (values ('storefront',4200000),('demo',1400000)) q(channel,amt)
where slug='al1';
insert into order_items(order_id,product_id,sku,product_name,quantity,unit_price_tzs,line_total_tzs,position)
  select o.id,p.id,p.sku,p.display_name,28,1000,28000,right(p.sku,3)::int
  from orders o, products p where p.sku <> 'AL-201' and
    (o.channel='demo') = (right(p.sku,3)::int%4=3);
commit;
