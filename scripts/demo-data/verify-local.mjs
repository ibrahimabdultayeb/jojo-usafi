// After local.mjs prepare and seed.mjs. Only localSql can execute these files.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { client, db, sql } from "./local.mjs";
import { randomUUID } from "node:crypto";

const seed = readFileSync("tmp/demo-seed.sql", "utf8");
const remove = readFileSync("scripts/demo-data/remove.sql", "utf8");
const tables = ["orders","customers","order_items","order_events","inventory_movements","inventory",
  "order_issues","product_costs","delivery_zones","jojo_private.checkout_attempts","auth.users"];
// Compare the complete PostgreSQL binary record of the control order and the
// ordered binary contents of all affected tables, including inventory timestamps.
function snapshot() {
  return sql(tables.map(t => `select '${t}',count(*),encode(sha256(convert_to(
    coalesce(string_agg(b,',' order by b),''),'UTF8')),'hex')
    from (select encode(record_send(r),'hex') b from ${t} r) s`).join(" union all ") + `;
    select last_value,is_called from public.order_number_seq;
    select encode(record_send(o),'hex') from public.orders o where order_number='JU-000001';`);
}
const loadedChecks = `
do $$
begin
  if (select count(*) from public.orders where channel='demo')<>260
    or (select count(*) from public.customers where notes='[DEMO] jojo-demo-1')<>52
    or (select count(*) from public.order_issues where status='open')<>4
    or (select count(*) from public.order_issues where status='resolved')<>4
    or (select count(*) from public.product_costs where note='[DEMO]')<>81
    or exists(select from public.inventory_ledger_check where not matches)
    or exists(select from public.orders o where channel='demo' and (
      placed_at < current_date-89 or updated_at>now() or confirmed_at<=placed_at or preparing_at<=confirmed_at
      or dispatched_at<=preparing_at or completed_at<=dispatched_at or paid_at>completed_at
      or cancelled_at<=placed_at or failed_at<=dispatched_at
      or (select count(*) from public.order_items where order_id=o.id) not between 1 and 6
      or subtotal_tzs<>(select sum(line_total_tzs) from public.order_items where order_id=o.id)
      or not exists(select from public.order_events where order_id=o.id and to_state=o.state)
      or not exists(select from public.delivery_zones where id=o.delivery_zone_id and fee_tzs=o.delivery_fee_tzs)))
    or exists(select from public.order_items l join public.orders o on o.id=l.order_id
      left join public.product_shelf p on p.id=l.product_id
      left join public.product_costs c on c.product_id=p.id where o.channel='demo'
      and (p.id is null or p.effective_price_tzs<>l.unit_price_tzs or l.quantity not between 1 and 6
        or l.unit_cost_tzs is distinct from c.unit_cost_tzs))
    or exists(select from public.order_events e join public.orders o on o.id=e.order_id
      where o.channel='demo' and (actor_type<>'system' or actor_label is distinct from 'Demo data'
        or actor_admin_id is not null or occurred_at>now()))
    or exists(select from public.orders o cross join lateral (values
      ('order_created',placed_at),('confirmed',confirmed_at),('preparing',preparing_at),
      ('out_for_delivery',dispatched_at),('completed',completed_at),('cancelled',cancelled_at),
      ('delivery_failed',failed_at),('payment_recorded',paid_at)) event(label,stamp)
      where channel='demo' and stamp is not null and not exists(select from public.order_events e
        where e.order_id=o.id and e.occurred_at=stamp and (kind::text=label or to_state::text=label)))
  then raise exception 'Local demo invariant failed'; end if;
end $$;
select count(*) as items,count(unit_cost_tzs) as costed_lines,min(quantity),max(quantity)
  from public.order_items i join public.orders o on o.id=i.order_id where channel='demo';
select kind,count(*) from public.inventory_movements where reason='[DEMO]' group by kind order by kind;
select count(*) as events from public.order_events where actor_label='Demo data';
select payment_method,count(*) from public.orders where channel='demo' and state='completed' group by payment_method;
select count(distinct delivery_zone_id) as zones,count(*) filter(where discount_tzs>0) as discounted,
  count(*) filter(where delivery_instructions like 'Preferred delivery time:%') as preferred
  from public.orders where channel='demo';
select count(*) as ledger_rows,bool_and(matches) as all_match from public.inventory_ledger_check;
`;

export async function localStaff(role) {
  const email = role + "-" + randomUUID() + "@jojo-usafi.test";
  const password = "Local!" + randomUUID();
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm:true });
  assert.ifError(error);
  const staff = client(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  assert.ifError((await staff.auth.signInWithPassword({ email,password })).error);
  await db.from("admin_profiles").insert({auth_user_id:data.user.id, full_name:"Local " + role, role, email}).throwOnError();
  return { staff, email, password };
}

async function proof() {
  sql(`do $$ begin if (select count(*) from public.orders)<>1 or not exists(
    select from public.orders where order_number='JU-000001' and channel='storefront')
    then raise exception 'Run local preparation first'; end if; end $$;`);
  const { staff } = await localStaff("owner");
  const before = snapshot();
  console.log(sql(seed));
  console.log(sql(loadedChecks));
  const params = {p_from:new Date(Date.now()-30*86400000).toISOString(),p_to:new Date().toISOString()};
  const rpc = async (name, extra) => (await staff.rpc("jojo_dashboard_"+name,{...params,...extra}).throwOnError()).data;
  const summary = await rpc("summary");
  const days = await rpc("timeseries");
  const sellers = await rpc("best_sellers",{p_limit:200});
  console.log("Authenticated Owner",summary);
  const watch = {
    out:sellers.filter(s=>s.available===0).length,
    low:sellers.filter(s=>s.available>0 && s.days_of_cover<7).length,
    healthy:sellers.filter(s=>s.days_of_cover>=7).length,
    distinctDailyTotals:new Set(days.map(d=>d.revenue)).size,
  };
  console.log("30-day sellers",sellers.length,watch);
  assert.ok(Object.values(watch).every(x=>x>0) && watch.distinctDailyTotals>10);
  const c = summary.current;
  assert.ok(c.gross_profit>0 && c.revenue_collected>0 && c.cost_coverage_pct>0 && c.cost_coverage_pct<100
    && summary.previous.orders>0 && summary.now.to_collect_today>0
    && Object.values(c.median_stage_seconds).every(v=>v>0));
  assert.equal(summary.now.new,7); // six demos plus the control
  const loaded = snapshot();
  // Insert an unrelated dependent row inside the same transaction. A correct
  // refusal rolls it back with all trigger changes. Never commit the probe.
  const probe = remove.replace("begin;",`begin;
    insert into public.order_staff_notes(order_id,note)
      select id,'Local safety probe' from public.orders where order_number='JU-900001';`)
    .replace("commit;","rollback;");
  assert.throws(()=>sql(probe),/Non-demo records reference demo rows/);
  assert.ok(loaded===snapshot(),"Guard changed data");
  // Simulate a later non-demo receipt. The projection must keep it. Roll the
  // entire probe back to allow an exact comparison against the first snapshot.
  const receiptProbe = remove.replace("begin;",`begin;
    create temp table restock on commit drop as
      select product_id, sum(on_hand_delta) filter(where reason is distinct from '[DEMO]') as baseline
      from public.inventory_movements where location_code='main'
      group by product_id having bool_or(reason='[DEMO]') order by product_id limit 1;
    insert into public.inventory_movements(product_id,kind,on_hand_delta,reference)
      select product_id,'receipt',13,'Local receipt probe' from restock;
    update public.inventory set on_hand=on_hand+13
      where product_id in (select product_id from restock) and location_code='main';`)
    .replace("commit;",()=>`do $$ begin
      if not exists(select from public.inventory join restock using(product_id)
        where location_code='main' and on_hand=coalesce(baseline,0)+13)
        or not exists(select from public.inventory_movements where reference='Local receipt probe')
      then raise exception 'Later receipt was lost'; end if;
    end $$;
    rollback;`);
  sql(receiptProbe);
  assert.ok(loaded===snapshot(),"Receipt probe changed data");
  console.log("Unmarked dependency refused and later receipt preserved");
  console.log(sql(remove));
  assert.ok(before===snapshot(),"Non-demo bytes changed");
  sql(remove);
  assert.ok(before===snapshot(),"Repeat removal changed data");
  console.log("Binary control and table snapshots unchanged, repeated removal safe");
  sql(seed);
  const again=snapshot();
  sql(seed);
  assert.ok(again===snapshot(),"Repeated seed changed data");
  sql(loadedChecks);
  console.log("Re-seed and no-op re-run PASS");
}
if (process.argv[2]==="verify") await proof();
