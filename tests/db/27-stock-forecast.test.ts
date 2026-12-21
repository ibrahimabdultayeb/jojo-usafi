import { beforeAll, describe, expect, it } from "vitest";
import { localSql } from "../../scripts/lib/local-db-sql.mjs";
import { EMAIL, ID, NAMES } from "./fixtures";
import { anonClient, signIn } from "./support";
import { parseForecast } from "@/lib/admin/stock-forecast";

// Real logins, permissions, movement snapshots and RPCs on a disposable reset.
describe.runIf(process.env.QA_DB_LOCAL === "1")("S7 stock forecast", () => {
  let owner: ReturnType<typeof anonClient>, manager: typeof owner, staff: typeof owner;
  const sku = (n: number) => NAMES.sku("S7" + n);
  const product = (n: number) => NAMES.uuid(870 + n);
  const report = async (db: typeof owner, money = true) => {
    const { data } = await db.rpc("jojo_stock_forecast").throwOnError();
    return parseForecast(data, money);
  };
  beforeAll(async () => {
    [owner, manager, staff] = await Promise.all([EMAIL.owner, EMAIL.manager, EMAIL.staff].map(signIn));
    // Stock for 8 of 28 days, all sold. A demo reservation during those 8
    // days must not erase the last four days of availability.
    localSql(`
      begin;
      insert into public.products(id,sku,slug,display_name,lifecycle,price_tzs,
        family_id,brand_id,category_id,supplier_id) values
      ${[1,2,3,4,5].map(n => `('${product(n)}','${sku(n)}','${sku(n).toLowerCase()}','LOCAL forecast ${n}',
        'active',1000,'${ID.family}','${ID.brand}','${ID.category}','${ID.supplier}')`).join(",")};
      insert into public.inventory(product_id,on_hand) values
        ('${product(1)}',0),('${product(2)}',0),('${product(3)}',10),('${product(4)}',12),('${product(5)}',40);
      insert into public.product_costs(product_id,unit_cost_tzs) values ('${product(3)}',500);
      insert into public.orders(id,channel,customer_name,customer_phone_e164,delivery_zone_name,
        delivery_address,delivery_zone_id,delivery_fee_tzs,subtotal_tzs,discount_tzs,total_tzs,
        payment_preference,payment_method,payment_status,state,placed_at,confirmed_at,dispatched_at,
        completed_at,paid_at)
      select id,channel,'LOCAL S7','+255700980117','LOCAL','LOCAL','${ID.zone}',0,amount,0,amount,
        'cash_on_delivery','cash','paid','completed',at_time-interval '2 hours',at_time-interval '1 hour',
        at_time-interval '30 minutes',at_time,at_time
      from (values
        ('${NAMES.uuid(881)}'::uuid,'storefront',now()-interval '3 days',36000),
        ('${NAMES.uuid(882)}','demo',now()-interval '9 days',16000),
        ('${NAMES.uuid(883)}','storefront',now()-interval '40 days',20000)
      ) x(id,channel,at_time,amount);
      insert into public.order_items(order_id,product_id,sku,product_name,quantity,unit_price_tzs,line_total_tzs,position) values
      ${[[1,1,16],[1,2,16],[2,3,20],[3,1,10],[4,1,10]].map(([n,o,q]) =>
        `('${NAMES.uuid(880+o)}','${product(n)}','${sku(n)}','LOCAL S7',${q},1000,${q*1000},${n})`).join(",")};

      insert into public.inventory_movements(product_id,kind,on_hand_delta,reserved_delta,
        on_hand_after,reserved_after,occurred_at,order_id) values
        ('${product(1)}','receipt',16,0,16,0,now()-interval '13 days',null),
        ('${product(1)}','reservation',0,16,16,16,now()-interval '9 days','${NAMES.uuid(882)}'),
        ('${product(1)}','reservation_release',0,-16,16,0,now()-interval '6 days','${NAMES.uuid(882)}'),
        ('${product(1)}','reservation',0,16,16,16,now()-interval '5 days','${NAMES.uuid(881)}'),
        ('${product(1)}','sale',-16,-16,0,0,now()-interval '3 days','${NAMES.uuid(881)}'),
        ('${product(2)}','receipt',20,0,20,0,now()-interval '50 days',null),
        ('${product(2)}','reservation',0,20,20,20,now()-interval '40 days','${NAMES.uuid(883)}'),
        ('${product(2)}','sale',-20,-20,0,0,now()-interval '39 days','${NAMES.uuid(883)}'),
        ('${product(3)}','receipt',10,0,10,0,now()-interval '35 days',null),
        ('${product(4)}','receipt',12,0,12,0,now()-interval '6 days',null),
        ('${product(5)}','receipt',40,0,40,0,now()-interval '45 days',null);
      commit;
    `);
  });

  it("uses 8 days, not 28, ignores demos and starts the stockout at reservation", async () => {
    const data = await report(owner);
    expect(data).toMatchObject({ defaultLead: 3, cover: 14 });
    expect(data.rows.find(x => x.sku === sku(1))).toMatchObject({
      available: 0, units: 16, windowDays: 28, inStockDays: 8, pace: 2, outDays: 5,
      daysLeft: 0, runOut: data.today, suggested: 34,
    });
  });

  it("uses 90 days only after a full stockout, enforces both sample floors and rounds up", async () => {
    const data = await report(manager);
    const row = (n: number) => data.rows.find(x => x.sku === sku(n));
    expect(row(2)).toMatchObject({ windowDays: 90, units: 20, inStockDays: 10, pace: 2, suggested: 34 });
    expect(row(3)).toMatchObject({ inStockDays: 28, daysLeft: 28, suggested: 0, stockValueTzs: 5000 });
    expect(row(4)).toMatchObject({ windowDays: 28, pace: null, suggested: null, runOut: null, units: 10 });
    expect(row(5)).toMatchObject({ slow: true, pace: null, daysLeft: null, stockValueTzs: null });
  });

  it("omits money and suppliers at the DB boundary and denies nonstaff", async () => {
    const { data } = await staff.rpc("jojo_stock_forecast").throwOnError();
    // Assert the complete field whitelist. Product names can contain words like "price".
    expect(data).toEqual(parseForecast(data, false));
    expect(parseForecast(data, false).rows.find(x => x.sku === sku(1))?.pace).toBe(2);
    for (const client of [anonClient(), await signIn(EMAIL.nobody)]) {
      expect((await client.rpc("jojo_stock_forecast")).error?.code).toBe("42501");
    }
  });

  it("restricts writes, applies supplier precedence, resets to defaults and audits changes", async () => {
    const settings = { p_lead: 4, p_cover: 30 };
    expect((await staff.rpc("jojo_set_stock_forecast", settings)).error?.code).toBe("42501");
    expect((await manager.rpc("jojo_set_stock_forecast", { ...settings, p_cover: 0 })).error?.code).toBe("23514");
    await manager.rpc("jojo_set_stock_forecast", settings).throwOnError();
    await owner.rpc("jojo_set_stock_forecast", { p_supplier: ID.supplier, p_lead: 5 }).throwOnError();
    const row = (await report(staff, false)).rows.find(x => x.sku === sku(3))!;
    expect(row).toMatchObject({ leadDays: 5, suggested: 3 });
    expect(Date.parse(row.runOut!) - Date.parse(row.orderBy!)).toBe(5*86400000);
    await manager.rpc("jojo_set_stock_forecast", { p_supplier: ID.supplier }).throwOnError();
    expect((await report(owner)).rows.find(x => x.sku === sku(1))?.leadDays).toBe(4);
    await owner.rpc("jojo_set_stock_forecast", { p_lead: 3, p_cover: 14 }).throwOnError();
    expect(localSql("select count(*) as changes from public.audit_events where action='stock.forecast_settings'")).toMatch(/\b4\b/);
  });
});
