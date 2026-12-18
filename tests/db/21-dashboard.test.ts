import { beforeAll, describe, expect, it } from "vitest";
import { EMAIL, ID, SKU, TEST_PHONE } from "./fixtures";
import { anonClient, serviceClient, signIn } from "./support";

const range = { p_from: "2020-01-02T21:00:00Z", p_to: "2020-01-05T21:00:00Z" };

describe.runIf(process.env.QA_DB_LOCAL === "1")("D1 local dashboard", () => {
  let owner: ReturnType<typeof serviceClient>;
  let manager: typeof owner;
  let staff: typeof owner;
  let sale: string;
  const cost = { product_id: ID.productPublic, unit_cost_tzs: 30 };

  beforeAll(async () => {
    const db = serviceClient();
    [owner, manager, staff] = await Promise.all([EMAIL.owner, EMAIL.manager, EMAIL.staff].map(signIn));
    await owner.from("product_costs").insert(cost).throwOnError();
    await manager.from("product_costs").insert({
      ...cost, unit_cost_tzs: 90, effective_from: "2099-01-01",
    }).throwOnError();

    const base = {
      customer_id: ID.customer, customer_name: "D1 LOCAL fixture",
      customer_phone_e164: TEST_PHONE, delivery_zone_name: "LOCAL fixture",
      delivery_address: "LOCAL fixture", delivery_fee_tzs: 40, subtotal_tzs: 400,
      discount_tzs: 40, total_tzs: 400, payment_preference: "cash_on_delivery",
      payment_status: "paid", payment_method: "cash", paid_at: range.p_from,
      placed_at: range.p_from, confirmed_at: "2020-01-02T21:01:00Z",
      preparing_at: "2020-01-02T21:03:00Z", dispatched_at: "2020-01-02T21:06:00Z",
    } as const;
    const { data } = await db.from("orders").insert({
      ...base, state: "completed", completed_at: "2020-01-03T21:00:00Z",
    }).select("id").single().throwOnError();
    sale = data!.id;
    const prior = "2020-01-02T20:59:59Z";
    await db.from("orders").insert([
      { ...base, state: "cancelled", cancelled_at: range.p_from, cancellation_reason: "LOCAL" },
      { ...base, state: "confirmed", paid_at: prior, placed_at: prior, confirmed_at: prior,
        preparing_at: null, dispatched_at: null, subtotal_tzs: 100, total_tzs: 100 },
    ]).throwOnError();
    const item = { order_id: sale, product_name: "LOCAL", unit_cost_tzs: 999, line_total_tzs: 200 };
    await db.from("order_items").insert([
      { ...item, sku: SKU.public, product_id: ID.productPublic, quantity: 2, unit_price_tzs: 100 },
      { ...item, sku: SKU.hidden, product_id: ID.productHidden, quantity: 1, unit_price_tzs: 200 },
    ]).throwOnError();
    await manager.from("product_costs").insert({ ...cost, unit_cost_tzs: 70 }).throwOnError();
  });

  it("captures the effective cost or null and keeps later changes separate", async () => {
    const history = await owner.from("product_costs").select("unit_cost_tzs")
      .eq("product_id", cost.product_id).order("effective_from").throwOnError();
    expect(history.data?.map(c => c.unit_cost_tzs)).toEqual([30, 70, 90]);
    const items = await serviceClient().from("order_items").select("unit_cost_tzs")
      .eq("order_id", sale).order("quantity").throwOnError();
    expect(items.data).toEqual([{ unit_cost_tzs: null }, { unit_cost_tzs: 30 }]);
    expect((await manager.from("product_costs").update(cost).eq("product_id", cost.product_id)).error).toBeTruthy();
    expect((await owner.from("product_costs").delete().eq("product_id", cost.product_id)).error).toBeTruthy();
    expect((await owner.from("order_items").update({ unit_cost_tzs: 1 }).eq("order_id", sale)).error).toBeTruthy();
  });

  it("blocks non-staff RPCs and private fields outside financial roles", async () => {
    for (const client of [anonClient(), await signIn(EMAIL.nobody)]) {
      for (const rpc of ["jojo_dashboard_summary", "jojo_dashboard_timeseries", "jojo_dashboard_best_sellers"] as const) {
        expect((await client.rpc(rpc, range)).error).toBeTruthy();
      }
    }
    expect((await anonClient().from("product_costs").select()).error).toBeTruthy();
    expect((await staff.from("product_costs").select().throwOnError()).data).toEqual([]);
    expect((await staff.from("product_costs").insert(cost)).error).toBeTruthy();
    expect((await staff.from("order_items").select("unit_cost_tzs")).error).toBeTruthy();
    expect((await staff.from("jojo_dashboard_lines").select()).error).toBeTruthy();
  });

  it("excludes cancellations, compares equal periods and margins only covered sales", async () => {
    for (const client of [owner, manager]) {
      const { data } = await client.rpc("jojo_dashboard_summary", range).throwOnError();
      expect(data).toMatchObject({
        current: { orders: 1, completed_orders: 1, cancelled: 1, failed: 0,
          revenue_collected: 400, delivery_fees: 40, units_sold: 3, product_sales: 360,
          avg_order: 360, cogs: 60, gross_profit: 120, cost_coverage_pct: 50, margin_pct: 66.67,
          median_stage_seconds: { new: 60, confirmed: 120, preparing: 180, dispatched: 86040 } },
        previous: { orders: 1, revenue_collected: 100, product_sales: 0 },
        now: { to_collect_today: expect.any(Number) },
      });
    }
  });

  it("counts unpaid dispatched orders independently of the date picker", async () => {
    const read = async () => (await manager.rpc("jojo_dashboard_summary", range).throwOnError())
      .data as { now: { dispatched: number; to_collect_today: number } };
    const before = (await read()).now;
    await serviceClient().from("orders").insert({
      customer_id: ID.customer, customer_name: "D1 LOCAL delivery",
      customer_phone_e164: TEST_PHONE, delivery_zone_name: "LOCAL fixture",
      delivery_address: "LOCAL fixture", delivery_fee_tzs: 40, subtotal_tzs: 400,
      discount_tzs: 40, total_tzs: 400, payment_preference: "cash_on_delivery",
      state: "out_for_delivery", dispatched_at: new Date().toISOString(),
    }).throwOnError();
    expect((await read()).now).toMatchObject({
      dispatched: before.dispatched + 1, to_collect_today: before.to_collect_today + 400,
    });
  });

  it("separates EAT placement, payment and completion and fills the empty day", async () => {
    const { data } = await manager.rpc("jojo_dashboard_timeseries", range).throwOnError();
    expect(data).toEqual([
      { day: "2020-01-03", orders: 1, revenue: 400, product_sales: 0, gross_profit: 0 },
      { day: "2020-01-04", orders: 0, revenue: 0, product_sales: 360, gross_profit: 120 },
      { day: "2020-01-05", orders: 0, revenue: 0, product_sales: 0, gross_profit: 0 },
    ]);
  });

  it("limits after calculating shares and forces staff to units only", async () => {
    const args = { ...range, p_by: "profit", p_limit: 1 };
    const top = await owner.rpc("jojo_dashboard_best_sellers", args).throwOnError();
    expect(top.data).toMatchObject([{ sku: SKU.public, revenue: 180, profit: 120, share_pct: 100 }]);
    const sellers = await staff.rpc("jojo_dashboard_best_sellers", args).throwOnError();
    expect(sellers.data).toMatchObject([{ sku: SKU.public, units: 2, share_pct: 66.67 }]);
    const summary = await staff.rpc("jojo_dashboard_summary", range).throwOnError();
    expect(summary.data).toMatchObject({ current: { orders: 1 }, previous: { orders: 1 } });
    const days = await staff.rpc("jojo_dashboard_timeseries", range).throwOnError();
    expect(days.data?.[0]).toEqual({ day: "2020-01-03", orders: 1 });
    expect(JSON.stringify([summary.data, days.data, sellers.data]))
      .not.toMatch(/revenue|profit|cost|cogs|margin|sales|avg_order|fees|collect_today/);
  });
});
