-- Synthetic, isolated AL2P stack only. Every fifth product has no photo.
begin;
do $$ begin if exists (select from public.products) then raise exception 'Requires empty catalogue'; end if; end $$;
insert into brands(code,slug,name) values ('AL2','al2','Local, blue'),('AL3','al3','Kijani');
insert into categories(code,slug,name) values ('AL2','al2','Home care'),('AL3','al3','Kitchen');
insert into product_families(code,slug,name,brand_id,category_id)
  select 'AL2','al2','Local QA',b.id,c.id from brands b,categories c where b.code='AL2' and c.code='AL2';
insert into products(sku,slug,family_id,brand_id,category_id,display_name,lifecycle,storefront_visible,
  price_tzs,offer_price_tzs,pack_size_label,ean,itf14,low_stock_threshold)
select 'LP-'||lpad(n::text,3,'0'),'lp-'||n,f.id,b.id,c.id,
  (array['Hand wash','Cleaning liquid with a long product name','Dish soap','Laundry powder'])[1+n%4]||' '||n,
  (case when n%7=0 then 'archived' when n%11=0 then 'hidden' when n%13=0 then 'draft' else 'active' end)::catalogue_lifecycle,
  n%3<>0 and n%7<>0, 3000+n%12*100, case when n%6=0 then 2200 end, (1+n%5)||' L',
  (50000000+n)::text,(12345678900000+n)::text, 2+n%5
from generate_series(1,213) n join brands b on b.code=case when n%2=0 then 'AL2' else 'AL3' end
join categories c on c.code=case when n%5=0 then 'AL2' else 'AL3' end
cross join product_families f where f.code='AL2';
insert into inventory(product_id,on_hand,reserved)
select id, (array[0,3,10,40])[1+n%4]+n%3, n%3 from products
cross join lateral (select right(sku,3)::int n) q where n<>213;
insert into product_costs(product_id,unit_cost_tzs,effective_from)
select id,1789,now()+case when right(sku,3)::int%4=0 then interval '1 day' else interval '-1 day' end
from products where right(sku,3)::int%5<>0;
insert into media_assets(storage_path)
select sku||'/local.webp' from products where right(sku,3)::int%5<>0;
insert into product_media(product_id,media_id,role)
select p.id,m.id,'primary' from products p join media_assets m on m.storage_path=p.sku||'/local.webp';
commit;
