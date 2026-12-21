import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { localSql } from "../../scripts/lib/local-db-sql.mjs";
import { getServerSupabase } from "@/lib/supabase/server";
import { getProgressDays, getProgressWeeks } from "@/lib/admin/progress";
import { addDays, judgeDay, judgeWeek, shopDateOf, weekStart } from "@/lib/admin/progress/index";
import { EMAIL, ID, SKU } from "./fixtures";
import { anonClient, serviceClient, signIn } from "./support";

// Only replace Next's cookie lookup. The session, RPCs, RLS and response
// validation are real. All fixtures belong to a disposable local reset.
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
const monday = weekStart(shopDateOf(Date.now()));
const day = (offset: number) => addDays(monday, offset);
const at = (offset: number, time = "00:00") => day(offset) + "T" + time + ":00+03:00";
const metric = { kind: "count", better: "higher" } as const;

describe.runIf(process.env.QA_DB_LOCAL === "1")("S2 local Progress scorecard", () => {
  let owner: ReturnType<typeof serviceClient>, staff: typeof owner, manager: typeof owner;
  let weeks: NonNullable<Awaited<ReturnType<typeof getProgressWeeks>>>;
  let days: NonNullable<Awaited<ReturnType<typeof getProgressDays>>>;
  let unset: typeof weeks;
  const db = serviceClient();

  beforeAll(async () => {
    [owner, manager, staff] = await Promise.all([EMAIL.owner, EMAIL.manager, EMAIL.staff].map(signIn));
    vi.mocked(getServerSupabase).mockResolvedValue(owner);
    await owner.from("product_costs").insert({ product_id: ID.productPublic, unit_cost_tzs: 300 }).throwOnError();

    const sale = async (channel: string, date: number) => {
      const stamp = at(date, "11:00");
      const { data } = await db.from("orders").insert({
        channel, customer_name: "LOCAL S2 fixture", customer_phone_e164: "+255700980115",
        delivery_zone_name: "LOCAL zone", delivery_address: "LOCAL only", delivery_zone_id: ID.zone,
        delivery_fee_tzs: 400, subtotal_tzs: 2000, discount_tzs: 200, total_tzs: 2200,
        payment_preference: "cash_on_delivery", payment_method: "cash", payment_status: "paid",
        state: "completed", placed_at: at(date, "09:00"), confirmed_at: at(date, "09:15"),
        dispatched_at: at(date, "10:00"), completed_at: stamp, paid_at: stamp,
      }).select("id").single().throwOnError();
      const order_id = data!.id;
      await db.from("order_items").insert({ order_id, product_id: ID.productPublic,
        sku: SKU.public, product_name: "LOCAL S2", quantity: 2, unit_price_tzs: 1000, line_total_tzs: 2000,
      }).throwOnError();
      return order_id;
    };
    // Earlier and simultaneous demos must not affect first purchase, totals,
    // line costs, sales ranking or attribution.
    await sale("demo", -84);
    const demo = await sale("demo", -56);
    const real = await sale("storefront", -56);
    await sale("storefront", -49);
    const session = randomUUID();
    localSql(`
      insert into jojo_private.web_coverage(started) values ('${at(-77)}')
        on conflict(singleton) do update set started=excluded.started;
      insert into public.web_events(session_id,event,path,locale,source,device,occurred_at) values
        ('${session}','page_view','/','en','direct','mobile','${at(-70)}'),
        ('${session}','page_view','/','en','direct','mobile','${at(-56)}'),
        ('${session}','checkout_start','/checkout','en','direct','mobile','${at(-56, "08:30")}'),
        ('${session}','page_view','/','en','direct','mobile','${at(-49)}'),
        ('${randomUUID()}','page_view','/','en','direct','mobile','${at(-42, "10:00")}'),
        ('${randomUUID()}','page_view','/','en','direct','mobile','${at(-42, "14:00")}');
      insert into public.web_events(session_id,event,path,locale,source,device,occurred_at,order_id) values
        ('${session}','order_placed','/checkout','en','direct','mobile','${at(-56, "09:00")}','${real}'),
        ('${randomUUID()}','order_placed','/checkout','en','direct','mobile','${at(-56, "09:00")}','${demo}');
      insert into public.order_events(order_id,kind,to_state,occurred_at) values
        ('${real}','state_changed','out_for_delivery','${at(-56, "10:00")}'),
        ('${demo}','state_changed','out_for_delivery','${at(-56, "10:00")}');
      insert into public.order_issues(order_id,kind,message,created_at)
        values ('${real}','other','LOCAL S2','${at(-56)}'), ('${demo}','other','LOCAL S2','${at(-56)}');
      insert into public.inventory_movements(product_id,kind,on_hand_delta,on_hand_after,reserved_after,occurred_at,reason)
        values ('${ID.productPublic}','stock_count',-1,0,0,'${at(-56, "13:00")}','LOCAL S2'),
               ('${ID.productPublic}','receipt',1,1,0,'${at(-55)}','LOCAL S2');
    `);
    const initial = await getProgressWeeks();
    expect(initial).not.toBeNull();
    unset = initial!;
    await db.from("progress_settings").update({ web_counts_from: day(-63) }).eq("singleton", true).throwOnError();
    for (const [from, to] of [
      [at(-49), at(-45)], [at(-46), at(-42)],
      [at(-42, "10:00"), at(-42, "13:00")], [at(-42, "12:00"), at(-42, "14:00")],
    ]) {
      await owner.rpc("jojo_add_web_exclusion", {
        p_starts_at: from, p_ends_at: to, p_reason: "LOCAL S2 private reason",
      }).throwOnError();
    }
    const weekly = await getProgressWeeks();
    const daily = await getProgressDays(90);
    expect(weekly).not.toBeNull();
    expect(daily).not.toBeNull();
    weeks = weekly!;
    days = daily!;
  });

  it("excludes demos, uses first non-demo completion, and keeps service samples and discounted costs", () => {
    const sample = weeks.find(r => r.start === day(-56))!;
    expect(weeks).toHaveLength(13);
    expect(sample.hasDemoOrders).toBe(true);
    const first = localSql("select (min(completed_at) at time zone 'Africa/Dar_es_Salaam')::date from public.orders where channel<>'demo' and state='completed' and payment_status='paid'");
    expect(first).toContain(sample.settings.tradingSince);
    expect(sample).toMatchObject({
      completedOrders: { sample: { value: 1 } }, ordersPlaced: { sample: { value: 1 } },
      newBuyers: { sample: { value: 1 } }, returningShare: { sample: { hits: 0, total: 1 } },
      visits: { sample: { value: 1 } }, conversion: { sample: { hits: 1, total: 1 } },
      checkoutCompletion: { sample: { hits: 1, total: 1 } },
      timeToConfirm: { sample: { n: 1, minutes: 15 } }, timeToDeliver: { sample: { n: 1, minutes: 120 } },
      firstTimeDelivery: { sample: { hits: 1, total: 1 } }, issueRate: { sample: { hits: 1, total: 1 } },
      stockOutDays: { sample: { value: 1 } },
      money: { productSales: { sample: { tzs: 1800, n: 1 } }, revenue: { sample: { tzs: 2200, n: 1 } },
        averageOrder: { sample: { tzs: 1800, n: 1 } }, costCoverage: 1, grossProfit: { sample: { tzs: 1200 } } },
    });
    expect(weeks.find(r => r.start === day(-49))?.returningShare.sample).toMatchObject({ hits: 1, total: 1 });
  });

  it("sends nulls before clean counting, including a missing date, while a tracked zero stays zero", async () => {
    expect(unset.every(r => r.visits.sample === null && r.coverage.web.state === "untracked")).toBe(true);
    const { data } = await owner.rpc("jojo_progress_weeks", {}).throwOnError();
    expect(data).toContainEqual(expect.objectContaining({ start: day(-70), webCoverage: "untracked", web: null }));
    expect(data).toContainEqual(expect.objectContaining({ start: day(-49), webCoverage: "untracked", web: null }));
    expect(JSON.stringify(data)).not.toContain("LOCAL S2 private");
    expect(weeks.find(r => r.start === day(-84))?.visits.sample).toBeNull();
    expect(days.find(r => r.start === day(-70))?.visits.sample).toBeNull();
    expect(weeks.find(r => r.start === day(-63))?.visits.sample).toEqual({ kind: "count", value: 0 });
  });

  it("merges overlapping windows, keeps paid orders, and discounts only the missing hours", () => {
    const week = judgeWeek(metric, weeks.map(r => r.visits), { at: day(-49) });
    expect(week).toMatchObject({ state: "untracked", shown: null, headline: { reason: "excludedWindow" } });
    expect(judgeDay(metric, days.map(r => r.visits), { at: day(-49) }).shown).toBeNull();
    expect(days.find(r => r.start === day(-49))?.completedOrders.sample).toMatchObject({ value: 1 });
    for (const rows of [weeks, days]) {
      expect(rows.find(r => r.start === day(-42))?.visits).toMatchObject({
        cell: { state: "partial", excludedMinutes: 240 }, sample: { value: 1 },
      });
    }
  });

  it("omits every money key at the database boundary and rejects non-staff and excessive ranges", async () => {
    for (const rpc of ["jojo_progress_days", "jojo_progress_weeks"] as const) {
      for (const client of [anonClient(), await signIn(EMAIL.nobody), db]) {
        expect((await client.rpc(rpc, {})).error).toBeTruthy();
      }
      const result = await staff.rpc(rpc, {}).throwOnError();
      expect(result.data?.length).toBe(rpc === "jojo_progress_days" ? 35 : 13);
      expect(JSON.stringify(result.data)).not.toMatch(/money|revenue|cost|profit|sales|tzs|payments|averageOrder/i);
      const finance = await manager.rpc(rpc, {}).throwOnError();
      expect(finance.data?.[0]).toHaveProperty("money");
    }
    vi.mocked(getServerSupabase).mockResolvedValue(staff);
    expect((await getProgressWeeks())?.every(r => !("money" in r))).toBe(true);
    expect((await owner.rpc("jojo_progress_weeks", { p_weeks: 0 })).error?.code).toBe("22023");
    expect((await owner.rpc("jojo_progress_days", { p_days: 731 })).error?.code).toBe("22023");
  });

  it("restricts the singleton and honours an Owner trading override independently of tracking", async () => {
    for (const client of [staff, manager]) {
      expect((await client.from("progress_settings").select().throwOnError()).data).toEqual([]);
      const edit = await client.from("progress_settings").update({ trading_since: day(-1) }).eq("singleton", true).select();
      expect(edit.data).toEqual([]);
    }
    expect((await owner.from("progress_settings").insert({})).error).toBeTruthy();
    expect((await owner.from("progress_settings").update({ web_counts_from: day(0) }).eq("singleton", true)).error).toBeTruthy();
    await owner.from("progress_settings").update({ trading_since: day(-20) }).eq("singleton", true).throwOnError();
    const { data } = await owner.rpc("jojo_progress_weeks", {}).throwOnError();
    expect(data).toContainEqual(expect.objectContaining({
      start: day(-56), tradingCoverage: "notTrading", trading: null, money: null, webCoverage: "covered",
    }));
    expect(data).toContainEqual(expect.objectContaining({ start: day(-21), tradingCoverage: "partial" }));
  });
});
