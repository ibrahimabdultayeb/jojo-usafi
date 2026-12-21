-- S8. One snapshot for the report. Never expand table grants or expose
-- customer contact fields to Order staff through a reporting function.
begin;

create function public.jojo_customer_rhythm()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  staff public.admin_role := public.jojo_admin_role();
  as_of constant timestamptz := statement_timestamp();
  today constant date := (as_of at time zone 'Africa/Dar_es_Salaam')::date;
  this_week constant date := date_trunc('week',today::timestamp)::date;
  result jsonb;
begin
  if staff is null or staff not in ('owner','manager') then
    raise insufficient_privilege using message = 'Owner or Manager required';
  end if;

  with paid as materialized (
    select o.id,o.customer_phone_e164 as phone,o.customer_name,o.completed_at,
      (o.completed_at at time zone 'Africa/Dar_es_Salaam')::date as day,o.total_tzs
    from public.orders o
    where o.state='completed' and o.payment_status='paid'
      and o.channel<>'demo' and o.completed_at<as_of
  ), visits as (
    select p.*,day-lag(day) over (partition by phone order by completed_at,id) as gap
    from paid p
  ), regulars as (
    select phone,count(*) as purchases,min(day) as first_day,max(day) as last_day,
      (array_agg(customer_name order by completed_at desc,id desc))[1] as last_name,
      sum(total_tzs) as spend,
      percentile_cont(0.5) within group(order by gap)::numeric as personal_gap
    from visits group by phone having count(*)>=2
  ), lines as materialized (
    select p.phone,p.id,p.completed_at,p.day,i.sku,i.quantity,pr.category_id,
      concat_ws(' · ',i.product_name,nullif(i.variant_label,''),nullif(i.pack_size_label,'')) as label
    from paid p join regulars r using(phone)
    join public.order_items i on i.order_id=p.id
    left join public.products pr on pr.id=i.product_id
  ), category_orders as (
    -- A basket counts once per category, even with several matching SKUs.
    select distinct phone,id,completed_at,day,category_id from lines where category_id is not null
  ), category_intervals as (
    select category_id,phone,completed_at,
      day-lag(day) over (partition by phone,category_id order by completed_at,id) as gap
    from category_orders
  ), benchmarks as (
    select category_id,count(gap) as samples,
      percentile_cont(0.5) within group(order by gap)::numeric as days
    from category_intervals group by category_id having count(gap)>=20
  ), preferred as (
    -- Prefer the most frequently ordered category, then the most recent.
    select distinct on (phone) phone,category_id
    from category_intervals
    group by phone,category_id
    order by phone,count(*) desc,max(completed_at) desc,category_id
  ), products as (
    select phone,sku,(array_agg(label order by completed_at desc,id desc))[1] as label,
      row_number() over (partition by phone order by count(distinct id) desc,
        sum(quantity) desc,max(completed_at) desc,sku) as position
    from lines group by phone,sku
  ), favourites as (
    select phone,jsonb_agg(label order by position) as items
      from products where position<=2 group by phone
  ), intervals as (
    select r.*,today-last_day as elapsed,
      case when purchases>=3 then personal_gap else b.days end as days,
      case when purchases=2 then c.name end as category
    from regulars r left join preferred p using(phone)
    left join benchmarks b using(category_id)
    left join public.categories c on c.id=p.category_id
  ), deadlines as (
    -- Compare whole shop dates with the unrounded median. A zero-day
    -- median cannot establish a future reorder date.
    select i.*,case when days>0 then ceil(days*1.25)::integer end as threshold
    from intervals i
  ), cards as (
    select d.phone,d.elapsed-d.threshold as late,
      jsonb_build_object(
        'id',c.id,'name',coalesce(c.full_name,d.last_name),
        'phone',d.phone,'displayPhone',nullif(btrim(c.phone_display),''),
        'marketingOptIn',coalesce(c.marketing_opt_in,false),
        'orders',d.purchases,'spendTzs',d.spend,'firstOrder',d.first_day,
        'lastOrder',d.last_day,'daysSince',d.elapsed,'category',d.category,
        'intervalDays',case when d.days>0 then d.days end,
        'dueDate',d.last_day+d.threshold,
        'status',case when d.threshold is null then 'unknown'
          when d.elapsed>d.threshold then 'overdue'
          when d.elapsed=d.threshold then 'due' else 'later' end,
        'products',coalesce(f.items,'[]'::jsonb)
      ) as card
    from deadlines d left join public.customers c on c.phone_e164=d.phone
    left join favourites f on f.phone=d.phone
  ), totals as (
    select count(*) as n,count(gap) as returning_orders,
      coalesce((select trading_since from public.progress_settings),min(day)) as trading_start
    from visits
  ), weeks as (
    select date_trunc('week',day::timestamp)::date as start_day,
      count(*) as orders,count(gap) as repeats from visits
    where day<this_week
    group by 1
    having date_trunc('week',day::timestamp)::date >= (select trading_start from totals)
    order by 1 desc limit 5
  )
  select jsonb_build_object(
    'today',today,'orders',n,'returningOrders',returning_orders,
    'returningShare',case when returning_orders>=20 then returning_orders::numeric/n end,
    'weeks',coalesce((select jsonb_agg(jsonb_build_object(
        'start',start_day,'orders',orders,'returning',repeats) order by start_day desc)
      from weeks where returning_orders>=20),'[]'::jsonb),
    'categories',coalesce((select jsonb_agg(jsonb_build_object(
        'name',c.name,'days',b.days,'samples',b.samples) order by b.samples desc,c.name)
      from benchmarks b join public.categories c on c.id=b.category_id where b.days>0),'[]'::jsonb),
    'customers',coalesce((select jsonb_agg(card order by late desc nulls last,phone) from cards),'[]'::jsonb)
  ) into result from totals;
  return result;
end;
$$;

revoke all on function public.jojo_customer_rhythm() from public,anon,authenticated,service_role;
grant execute on function public.jojo_customer_rhythm() to authenticated;
notify pgrst,'reload schema';
commit;
