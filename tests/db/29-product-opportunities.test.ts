import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { EMAIL, ID, NAMES } from "./fixtures";
import { anonClient, serviceClient, signIn } from "./support";
import { localSql } from "../../scripts/lib/local-db-sql.mjs";
import { getServerSupabase } from "@/lib/supabase/server";
import { getAnalyticsProductOpportunities } from "@/lib/admin/analytics";
import { opportunities, type Opportunity } from "@/lib/admin/product-opportunities";

// Analytics S16: product opportunities (plan F12). Every read goes through PostgREST, the
// staff check and the app reader; the flags come from the same function the screen uses.
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));

// A day of its own for the period figures (23 today, 24 -10, 26 -20, 28 -30, 25 whole weeks
// 6 to 12 back). The out-of-stock flag reads the last 7 days, so its views sit near now.
const day = new Date(Date.now() - 33 * 86_400_000).toISOString().slice(0, 10);
const at = (time: string) => day + "T" + time + "+03:00";
const range = { from: at("10:00:00"), to: at("14:00:00") };

// [key, period viewing sessions, of them added, add-only sessions, removals, stock now,
//  views 2 days ago, views today]. Comments give what each one proves.
const PLAN = {
  A: [30, 0, 0, 0, 10, 0, 0], // 30 viewing sessions, none added: rarely added
  B: [29, 0, 0, 0, 10, 0, 0], // 29: too few to judge (plus 5 more inside a test window)
  C: [57, 40, 0, 0, 10, 0, 0], // a healthy product that sets the shop's rate
  H: [40, 5, 0, 0, 10, 0, 0], // exactly half the shop's rate (12.5% of 25%): not below
  L: [40, 4, 0, 0, 10, 0, 0], // 10%: below half
  R5: [0, 0, 16, 5, 10, 0, 0], // 5 removals, 31% of 16 adds: often removed
  R4: [0, 0, 0, 4, 10, 0, 0], // 4 removals: too few
  R6A: [0, 0, 20, 6, 10, 0, 0], // exactly 30% of adds: often removed
  R6B: [0, 0, 21, 6, 10, 0, 0], // 28.6%: not
  O10: [0, 0, 0, 0, 0, 10, 0], // none in stock, 10 views this week: out of stock while viewed
  O9: [0, 0, 0, 0, 0, 7, 2], // 9 this week, 2 today: not yet
  O3: [0, 0, 0, 0, 0, 0, 3], // 3 today: out of stock while viewed
  S1: [0, 0, 0, 0, 1, 50, 0], // 1 left: not out of stock
} as const;
type Key = keyof typeof PLAN | "OX" | "D1" | "NI";
const KEYS = [...Object.keys(PLAN), "OX", "D1", "NI"] as Key[];
const product = (k: Key) => NAMES.uuid(900 + KEYS.indexOf(k));
const sku = (k: Key) => NAMES.sku("S16" + k);
const MINE = new Set(KEYS.map(sku));

describe.runIf(process.env.QA_DB_LOCAL === "1")("product opportunities (disposable Docker only)", () => {
  let owner: Awaited<ReturnType<typeof signIn>>, staff: typeof owner;
  let saved = "";
  const read = async (who: typeof owner) => {
    vi.mocked(getServerSupabase).mockResolvedValue(who);
    const report = await getAnalyticsProductOpportunities(range);
    expect(report).not.toBeNull();
    return report!;
  };
  const mine = (rows: Opportunity[]) => rows.filter(r => MINE.has(r.sku)).map(r => [r.sku, r.flags]);

  beforeAll(async () => {
    [owner, staff] = await Promise.all([signIn(EMAIL.owner), signIn(EMAIL.staff)]);
    saved = localSql(`select coalesce(web_counts_from::text,'') from public.progress_settings;`).split(/\r?\n/)[2]?.trim() ?? "";
    const sale = NAMES.uuid(930), demo = NAMES.uuid(931);
    const rows: string[] = [];
    let n = 0;
    const event = (key: Key, session: string, name: string, time: string) =>
      rows.push(`('${session}','${name}','/product/${sku(key).toLowerCase()}','en','direct','mobile','${time}','${product(key)}','${sku(key)}',null,${name === "product_view" ? "null" : 1})`);
    const stamp = (seconds: number) => new Date(Date.parse(at("10:00:00")) + seconds * 1000).toISOString();
    for (const [key, [viewed, added, addOnly, removals, , week, today]] of Object.entries(PLAN) as [Key, readonly number[]][]) {
      for (let i = 0; i < viewed; i++) {
        const s = randomUUID();
        event(key, s, "product_view", stamp(n++));
        if (i < added) event(key, s, "cart_add", stamp(n++));
      }
      for (let i = 0; i < Math.max(addOnly, removals); i++) {
        const s = randomUUID();
        if (i < addOnly) event(key, s, "cart_add", stamp(n++));
        if (i < removals) event(key, s, "cart_remove", stamp(n++));
      }
      for (let i = 0; i < week; i++) event(key, randomUUID(), "product_view", new Date(Date.now() - 2 * 86_400_000 + i * 1000).toISOString());
      for (let i = 0; i < today; i++) event(key, randomUUID(), "product_view", new Date(Date.now() - 1000 - i).toISOString());
    }
    // 5 more viewing sessions of B inside a test window on the period day, and 10 views of OX
    // (out of stock) inside a test window three days ago: neither may count anywhere.
    for (let i = 0; i < 5; i++) event("B", randomUUID(), "product_view", at("13:1" + i + ":00"));
    const threeDays = Date.now() - 3 * 86_400_000;
    for (let i = 0; i < 10; i++) event("OX", randomUUID(), "product_view", new Date(threeDays + i * 1000).toISOString());
    // D1: nothing available only because a demo order holds 2: a real shopper could buy them.
    for (let i = 0; i < 12; i++) event("D1", randomUUID(), "product_view", new Date(Date.now() - 2 * 86_400_000 + i * 1000).toISOString());
    // NI: no stock record at all.
    for (let i = 0; i < 20; i++) event("NI", randomUUID(), "product_view", new Date(Date.now() - 2 * 86_400_000 + i * 1000).toISOString());

    const stock = KEYS.filter(k => k !== "NI" && k !== "D1").map(k =>
      `('${product(k)}',${k === "OX" ? 0 : PLAN[k as keyof typeof PLAN][4]},0)`);
    localSql(`
      begin;
      insert into public.products(id,sku,slug,display_name,variant_label,pack_size_label,lifecycle,price_tzs,family_id,brand_id,category_id,supplier_id)
      values ${KEYS.map(k => `('${product(k)}','${sku(k)}','${sku(k).toLowerCase()}','LOCAL S16 ${k}',null,'1L','active',1000,
        '${ID.family}','${ID.brand}','${ID.category}','${ID.supplier}')`).join(",")};
      insert into public.inventory(product_id,on_hand,reserved) values ${stock.join(",")},('${product("D1")}',2,2);
      insert into public.orders(id,channel,customer_name,customer_phone_e164,delivery_zone_name,delivery_address,delivery_zone_id,
        delivery_fee_tzs,subtotal_tzs,discount_tzs,total_tzs,payment_preference,payment_method,payment_status,state,
        placed_at,confirmed_at,dispatched_at,completed_at,paid_at)
      select id,channel,'LOCAL S16','+255700980216','LOCAL','LOCAL','${ID.zone}',0,amount,0,amount,'cash_on_delivery','cash',
        'paid','completed',t-interval '2 hours',t-interval '1 hour',t-interval '30 minutes',t,t
      from (values ('${sale}'::uuid,'storefront',2000,'${at("11:00:00")}'::timestamptz),
                   ('${demo}','demo',5000,'${at("11:00:00")}')) x(id,channel,amount,t);
      insert into public.order_items(order_id,product_id,sku,product_name,quantity,unit_price_tzs,line_total_tzs,position) values
        ('${sale}','${product("A")}','${sku("A")}','LOCAL S16',2,1000,2000,1),
        ('${demo}','${product("A")}','${sku("A")}','LOCAL S16',5,1000,5000,1);
      insert into public.inventory_movements(product_id,kind,on_hand_delta,reserved_delta,on_hand_after,reserved_after,occurred_at,order_id) values
        ('${product("D1")}','receipt',2,0,2,0,now()-interval '5 days',null),
        ('${product("D1")}','reservation',0,2,2,2,now()-interval '4 days','${demo}');
      insert into public.audit_events(action,entity_table,entity_id,entity_key,actor_label,changed_fields,occurred_at) values
        ('product.updated','products','${product("A")}','${sku("A")}','LOCAL S16','{price_tzs}','${at("11:30:00")}'),
        ('product.updated','products','${product("C")}','${sku("C")}','LOCAL S16','{display_name}','${at("11:30:00")}'),
        ('product.updated','products','${product("H")}','${sku("H")}','LOCAL S16','{offer_price_tzs}','${at("09:00:00")}');
      insert into public.web_events(session_id,event,path,locale,source,device,occurred_at,product_id,sku,category,quantity)
        values ${rows.join(",\n")};
      insert into jojo_private.web_coverage(started) values (now()-interval '60 days')
        on conflict(singleton) do update set started=least(web_coverage.started,excluded.started);
      update public.progress_settings set web_counts_from=null;
      commit;`);
    const svc = serviceClient();
    for (const [starts, ends] of [[at("13:00:00"), at("13:30:00")],
      [new Date(threeDays - 3_600_000).toISOString(), new Date(threeDays + 3_600_000).toISOString()]]) {
      await svc.rpc("jojo_add_web_exclusion", { p_starts_at: starts, p_ends_at: ends, p_reason: "LOCAL S16 test window" }).throwOnError();
    }
  });

  afterAll(() => {
    localSql(`update public.progress_settings set web_counts_from=${saved ? `'${saved}'` : "null"};`);
  });

  it("says nothing about stock until clean counting has started, like the Overview alert", async () => {
    const report = await read(owner);
    expect(report.clean_from).toBeNull();
    for (const k of ["O10", "O3", "O9", "S1"] as Key[]) {
      expect(report.products.find(p => p.sku === sku(k)), k).toBeUndefined(); // no counted views: no row
    }
    expect(mine(opportunities(report).rows).filter(([, f]) => (f as string[]).includes("outOfStock"))).toEqual([]);
  });

  it("counts the period's viewing sessions, adds, removals and bought units, leaving out test windows and demo orders", async () => {
    const { products } = await read(owner);
    const p = (k: Key) => products.find(x => x.sku === sku(k));
    expect(p("A")).toMatchObject({ name: "LOCAL S16 A 1L", viewed: 30, viewed_added: 0, adds: 0, removals: 0, units: 2, available: 10 });
    expect(p("B")).toMatchObject({ viewed: 29 }); // the 5 sessions in the test window are not counted
    expect(p("C")).toMatchObject({ viewed: 57, viewed_added: 40, adds: 40 });
    expect(p("H")).toMatchObject({ viewed: 40, viewed_added: 5 });
    expect(p("R5")).toMatchObject({ viewed: 0, adds: 16, removals: 5 });
    expect(p("R4")).toMatchObject({ adds: 0, removals: 4 });
  });

  it("applies each threshold exactly, including the too-small cases that say nothing", async () => {
    localSql(`update public.progress_settings set web_counts_from=((now() at time zone 'Africa/Dar_es_Salaam')::date-8);`);
    const report = await read(owner);
    expect(report.clean_from).not.toBeNull();
    const { shop, rows } = opportunities(report);
    // Only this file's products are on the period day, so the shop's rate is 49 of 196 = 25%.
    expect(shop).toMatchObject({ viewed: 196, added: 49 });
    expect(mine(rows)).toEqual([
      [sku("O10"), ["outOfStock"]], [sku("O3"), ["outOfStock"]],
      [sku("L"), ["rarelyAdded"]], [sku("A"), ["rarelyAdded"]],
      [sku("R5"), ["removed"]], [sku("R6A"), ["removed"]],
    ]);
    const p = (k: Key) => report.products.find(x => x.sku === sku(k));
    expect(p("O9")).toMatchObject({ available: 0, views_7d: 9, views_today: 2 });
    expect(p("O3")).toMatchObject({ available: 0, views_7d: 3, views_today: 3 });
    expect(p("S1")).toMatchObject({ available: 1, views_7d: 50 });
    expect(p("D1")).toMatchObject({ available: 2, views_7d: 12 }); // the demo order's hold is taken back out
    expect(p("OX")).toBeUndefined(); // its only views fell inside a test window
    expect(p("NI")).toBeUndefined(); // no stock record: never "out of stock"
  });

  it("names the same out-of-stock products as the Overview alert", async () => {
    const { data } = await staff.rpc("jojo_alerts").throwOnError();
    const alerted = (data as { kind: string; subject: string }[]).filter(a => a.kind === "out_of_stock" && MINE.has(a.subject)).map(a => a.subject).sort();
    const flagged = mine(opportunities(await read(staff)).rows).filter(([, f]) => (f as string[]).includes("outOfStock")).map(([s]) => s as string).sort();
    expect(alerted).toEqual([sku("O10"), sku("O3")].sort());
    expect(flagged).toEqual(alerted);
  });

  it("gives price changes to the Owner and Manager only, and only price fields in the period", async () => {
    const asOwner = await read(owner);
    const p = (k: Key) => asOwner.products.find(x => x.sku === sku(k))!;
    expect(Date.parse(p("A").price_changed_at!)).toBe(Date.parse(at("11:30:00")));
    expect(p("C").price_changed_at).toBeNull(); // a name change is not a price change
    expect(p("H").price_changed_at).toBeNull(); // before the period
    const asStaff = await read(staff);
    expect(asStaff.products.every(x => !("price_changed_at" in x))).toBe(true);
    // Order staff see the same products and flags otherwise.
    expect(mine(opportunities(asStaff).rows)).toEqual(mine(opportunities(asOwner).rows));
  });

  it("is for active staff only", async () => {
    const args = { p_from: range.from, p_to: range.to };
    for (const caller of [anonClient(), await signIn(EMAIL.nobody)]) {
      expect((await caller.rpc("jojo_analytics_product_opportunities", args)).error?.code).toMatch(/^(42501|PGRST202)$/);
    }
    expect((await staff.rpc("jojo_analytics_product_opportunities", { ...args, p_to: range.from })).error?.code).toBe("22023");
    expect(localSql(`select not exists (select from unnest(array['anon','authenticated','service_role']) r
      where has_function_privilege(r,'jojo_private.web_stock_views(timestamptz)','EXECUTE')
         or has_function_privilege(r,'jojo_private.web_clean_from()','EXECUTE')) as locked;`)).toMatch(/\bt\b/);
  });
});
