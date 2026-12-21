-- Synthetic records only, in the private stack checked by local.mjs.
begin;
do $$ begin
  if exists (select from public.orders) then raise exception 'Requires an empty fixture database'; end if;
end $$;
with fixture as (
  select n, (enum_range(null::order_state))[1+(n-1)%8] as stage,
    now() - (n/2) * interval '2 hours' as placed, (1+n%17)*1000 as amount
  from generate_series(1,808) n
)
insert into orders(order_number,channel,customer_name,customer_phone_e164,customer_phone_display,
  delivery_zone_name,delivery_address,delivery_fee_tzs,subtotal_tzs,total_tzs,payment_preference,
  payment_method,payment_reference,payment_status,state,placed_at,confirmed_at,preparing_at,dispatched_at,
  completed_at,paid_at,cancelled_at,cancellation_reason,failed_at,delivery_failure_reason)
select 'JU-'||lpad(n::text,6,'0'),case when n%13=0 then 'demo' else 'storefront' end,
  case when n=802 then 'Test %_ Customer' else 'Local QA '||n end,
  '+255700'||lpad(n::text,6,'0'),case when n=801 then '0700 000 801' end,
  case when n%3=0 then 'Local, East' else 'Local West' end,'Local QA',0,amount,amount,'cash_on_delivery',
  case when stage='completed' then case when n%16=6 then 'cash' else 'digital' end::payment_method end,
  case when stage='completed' and n%16<>6 then 'LOCAL-'||n end,
  (case when stage='completed' then 'paid' else 'unpaid' end)::payment_status,stage,placed,
  case when stage not in ('new','awaiting_confirmation','cancelled') then placed end,
  case when stage in ('preparing','completed','out_for_delivery','delivery_failed') then placed end,
  case when stage in ('completed','out_for_delivery','delivery_failed') then placed end,
  case when stage='completed' then placed end,case when stage='completed' then placed end,
  case when stage='cancelled' then placed end,case when stage='cancelled' then 'Local QA' end,
  case when stage='delivery_failed' then placed end,case when stage='delivery_failed' then 'Local QA' end
from fixture;
insert into order_items(order_id,sku,product_name,quantity,unit_price_tzs,line_total_tzs,position)
select id,case when order_number='JU-000804' then 'RARE' else 'TEST' end,'Local QA',1,total_tzs,total_tzs,1 from orders;
insert into order_issues(order_id,kind,message,created_at,status,resolved_by,resolved_at)
select id,(enum_range(null::order_issue_kind))[1+(n-1)%4],
  case when n=803 then 'Literal %_ item' else 'Local report '||n end,placed_at,
  case when n%8<4 then 'open' else 'resolved' end,
  case when n%8>=4 then (select id from auth.users where email='al2o.owner@example.test') end,
  case when n%8>=4 then now() end
from (select *,right(order_number,6)::integer n from orders) o;
commit;
