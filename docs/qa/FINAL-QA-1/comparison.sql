set timezone='Africa/Dar_es_Salaam';
with ranges as (select d,date '2026-12-20'-d lo
  from unnest(array[7,30,90])d),
r as (select *,placed_at>=lo as pl,paid_at>=lo and state!='cancelled' as pay,completed_at>=lo and state='completed' as done
  from orders cross join ranges),
h as (select d,sum(total_tzs)
    filter(where pay) rev,sum(delivery_fee_tzs)
    filter(where pay) fees,count(*)
    filter(where pl) placed,count(*)
    filter(where pl and state!='cancelled') eligible,count(*)
    filter(where done) completed,round(avg(total_tzs)
    filter(where done)) avg_inc_fee,sum(total_tzs)
    filter(where pay and state='completed') reports,round(avg(total_tzs)
    filter(where pay and state='completed')) rep_avg,count(*)
    filter(where cancelled_at>=lo) cancelled,count(*)
    filter(where failed_at>=lo) failed,sum(total_tzs)
    filter(where pay and payment_method::text like 'cash%') cash,array[round((percentile_cont(.5) within group(order by extract(epoch
  from (confirmed_at-placed_at))/60)
    filter(where pl))::numeric,2),round((percentile_cont(.5) within group(order by extract(epoch
  from (preparing_at-confirmed_at))/60)
    filter(where pl))::numeric,2),round((percentile_cont(.5) within group(order by extract(epoch
  from (dispatched_at-preparing_at))/60)
    filter(where pl))::numeric,2),round((percentile_cont(.5) within group(order by extract(epoch
  from (completed_at-dispatched_at))/60)
    filter(where pl))::numeric,2)] minutes
  from r group by d),
l as (select d,sku,quantity,unit_cost_tzs*quantity cost,line_total_tzs amt,sum(line_total_tzs) over(partition by d,order_id order by position,id2) run,discount_tzs disc,subtotal_tzs sub,delivery_zone_name zone
  from r join (select *,id id2
  from order_items) i on r.id=i.order_id where done),
net as (select *,amt-round(run::numeric*disc/sub)+round((run-amt)::numeric*disc/sub) sale
  from l),
g as (select d,sum(quantity) units,sum(sale) sales,sum(cost) cogs,sum(sale-cost) profit,round(100*sum(sale-cost)/sum(sale)
    filter(where cost is not null),3) margin,round(100*sum(sale)
    filter(where cost is not null)/sum(sale),3) coverage
  from net group by d),
z as (select d,json_object_agg(zone,v) zones from(select d,zone,sum(sale)v
  from net group by d,zone)s group by d),
b as(select d,sku,sum(quantity) u,sum(sale)v,sum(sale-cost)p
  from net group by d,sku),
top5 as(select d,(array_agg(sku||'='||u order by u desc nulls last,sku))[1:5] u,(array_agg(sku||'='||v order by v desc nulls last,sku))[1:5] v,(array_agg(sku||'='||p order by p desc nulls last,sku))[1:5] p
  from b group by d)
select row_to_json(j) from(select *
  from h join g using(d) join z using(d) join top5 using(d) order by d)j;
