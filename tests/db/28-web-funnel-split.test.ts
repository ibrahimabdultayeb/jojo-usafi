import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { EMAIL, ID, NAMES, SKU } from "./fixtures";
import { anonClient, serviceClient, signIn } from "./support";
import { localSql } from "../../scripts/lib/local-db-sql.mjs";
import { getServerSupabase } from "@/lib/supabase/server";
import { getAnalyticsFunnel, getAnalyticsFunnelBy, getAnalyticsOverview, type AnalyticsRange } from "@/lib/admin/analytics";
import { checkoutTotal, exitRows, splitRows, splitTotals } from "@/lib/admin/funnel-split";
import { FUNNEL_SPLITS } from "@/lib/admin/journey";

// Analytics S15: the buying steps split by source, device, language and tagged link; exit
// pages; abandoned checkouts. Every report goes through PostgREST, the staff check and the
// app reader, as in 24 and 26.
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));

// A day of its own (23 uses today, 24 ten days back, 26 twenty, 25 whole weeks 6 to 12 back).
const day = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
const at = (time: string) => day + "T" + time + "+03:00";
const range = { from: at("10:00:00"), to: at("13:00:00") };
const excluded = { p_starts_at: at("12:30:00"), p_ends_at: at("12:45:00"), p_reason: "LOCAL S15 test run" };

type Step = "page" | "view" | "add" | "checkout" | "order";
type Visit = { locale: "en" | "sw"; device: "mobile" | "tablet" | "desktop"; source: string; campaign?: string; landing: string;
  steps: Step[]; start?: string; addPath?: string };

/**
 * The fixture, by group. Counts per group: [sessions, then how many reach each step].
 * Paths: landing page first, product events on /product/…, checkout and order on /checkout.
 */
function visits(): Visit[] {
  const out: Visit[] = [];
  const funnel = (n: number, views: number, adds: number, checkouts: number, orders: number,
    base: Omit<Visit, "steps">) => {
    for (let i = 0; i < n; i++) out.push({ ...base, steps: ["page",
      ...(i < views ? ["view" as const] : []), ...(i < adds ? ["add" as const] : []),
      ...(i < checkouts ? ["checkout" as const] : []), ...(i < orders ? ["order" as const] : [])] });
  };
  // A: 40 English phone visits, direct.
  funnel(40, 30, 12, 8, 5, { locale: "en", device: "mobile", source: "direct", landing: "/" });
  // B: exactly 30 Kiswahili desktop visits from a WhatsApp Status link (stays its own group).
  funnel(30, 20, 6, 4, 1, { locale: "sw", device: "desktop", source: "campaign", campaign: "wa-status", landing: "/shop" });
  // C: 29 Kiswahili tablet visits from social media (one short of a group: goes to Other).
  funnel(29, 10, 3, 2, 0, { locale: "sw", device: "tablet", source: "social", landing: "/contact" });
  // D: 3 adds from the shop grid with no product page, then checkout; one sends the order.
  for (let i = 0; i < 3; i++) out.push({ locale: "en", device: "mobile", source: "search", landing: "/shop", addPath: "/shop",
    steps: i === 0 ? ["page", "add", "checkout", "order"] : ["page", "add", "checkout"] });
  // E: 2 visits that added before viewing: no funnel add, but a checkout with a cart.
  for (let i = 0; i < 2; i++) out.push({ locale: "en", device: "mobile", source: "direct", landing: "/", steps: ["add", "view", "checkout"] });
  // X: an order, then a second checkout that was never sent: still not abandoned.
  out.push({ locale: "en", device: "mobile", source: "direct", landing: "/", steps: ["page", "view", "add", "checkout", "order", "view", "add", "checkout"] });
  // F: one TikTok visit that only opened Track order.
  out.push({ locale: "en", device: "mobile", source: "campaign", campaign: "tiktok", landing: "/track-order", steps: ["page"] });
  // Z: 2 full visits inside the excluded test window: they must count nowhere.
  for (let i = 0; i < 2; i++) out.push({ locale: "en", device: "mobile", source: "direct", landing: "/", start: "12:31:00",
    steps: ["page", "view", "add", "checkout"] });
  return out;
}

describe.runIf(process.env.QA_DB_LOCAL === "1")("funnel split, exits and abandoned checkouts (disposable Docker only)", () => {
  const sessions: string[] = [];

  beforeAll(async () => {
    vi.mocked(getServerSupabase).mockResolvedValue(await signIn(EMAIL.staff));
    const db = serviceClient();
    const all = visits();
    const orders: string[] = [];
    for (let i = 0; i < all.filter(v => v.steps.includes("order")).length; i++) {
      const stamp = at("11:00:00");
      const { data } = await db.from("orders").insert({
        customer_name: "LOCAL S15 funnel split", customer_phone_e164: "+2557009802" + String(i).padStart(2, "0"),
        delivery_zone_id: ID.zone, delivery_zone_name: "LOCAL zone", delivery_address: "LOCAL fixture",
        subtotal_tzs: 2000, discount_tzs: 0, delivery_fee_tzs: 400, total_tzs: 2400,
        payment_preference: "cash_on_delivery", payment_method: "cash", payment_status: "paid",
        state: "completed", placed_at: stamp, paid_at: stamp, completed_at: stamp,
      }).select("id").single().throwOnError();
      orders.push(data!.id);
    }
    const category = NAMES.slug("category");
    const rows: string[] = [];
    let second = 0;
    for (const visit of all) {
      const session = randomUUID();
      sessions.push(session);
      const base = Date.parse(at(visit.start ?? "10:00:00")) + (visit.start ? 0 : (second += 60) * 1000);
      visit.steps.forEach((step, i) => {
        const time = new Date(base + i * 1000).toISOString();
        const path = step === "page" ? visit.landing : step === "checkout" || step === "order" ? "/checkout"
          : step === "add" && visit.addPath ? visit.addPath : "/product/local-s15";
        const product = step === "view" || step === "add";
        const event = { page: "page_view", view: "product_view", add: "cart_add", checkout: "checkout_start", order: "order_placed" }[step];
        rows.push(`('${session}','${event}','${path}','${visit.locale}','${visit.source}','${visit.device}',` +
          `${visit.campaign ? `'${visit.campaign}'` : "null"},'${time}',` +
          `${product ? `'${ID.productPublic}','${SKU.public}','${category}'` : "null,null,null"},` +
          `${step === "add" ? 1 : "null"},${step === "order" ? `'${orders.shift()}'` : "null"})`);
      });
    }
    localSql(`insert into public.web_events(session_id,event,path,locale,source,device,campaign,occurred_at,
      product_id,sku,category,quantity,order_id) values ${rows.join(",\n")};`);
    await serviceClient().rpc("jojo_add_web_exclusion", excluded).throwOnError();
  });

  const read = (dimension: typeof FUNNEL_SPLITS[number], filters: Partial<AnalyticsRange> = {}) =>
    getAnalyticsFunnelBy({ ...range, ...filters }, dimension);

  it("splits by every dimension into rows that add up exactly to the existing funnel and visits", async () => {
    const filters: Partial<AnalyticsRange>[] = [{}, { device: "mobile" }, { source: "campaign" }, { source: "direct" },
      { campaign: "wa-status" }, { category: NAMES.slug("category") }, { zone: NAMES.slug("zone") }];
    let checked = 0;
    for (const filter of filters) {
      const [funnel, overview] = await Promise.all([getAnalyticsFunnel({ ...range, ...filter }), getAnalyticsOverview({ ...range, ...filter })]);
      expect(funnel).not.toBeNull();
      for (const dimension of FUNNEL_SPLITS) {
        const split = await read(dimension, filter);
        expect(split, `${dimension} ${JSON.stringify(filter)}`).not.toBeNull();
        expect(splitTotals(split!), `${dimension} ${JSON.stringify(filter)}`).toMatchObject({
          sessions: overview!.current.sessions, product_view: funnel!.product_view, cart_add: funnel!.cart_add,
          checkout_start: funnel!.checkout_start, order_placed: funnel!.order_placed,
        });
        checked++;
      }
    }
    expect(checked).toBe(filters.length * FUNNEL_SPLITS.length);
    // The unfiltered totals, worked out by hand from the fixture (the excluded window adds nothing).
    expect(await getAnalyticsFunnel(range)).toMatchObject({ product_view: 63, cart_add: 22, checkout_start: 15, order_placed: 7 });
    expect((await getAnalyticsOverview(range))?.current.sessions).toBe(106);
  });

  it("keeps a group of exactly 30 sessions and merges 29 or fewer into Other, naming them", async () => {
    const device = await read("device");
    expect(device).toMatchObject({ dimension: "device", min_sessions: 30 });
    expect(device!.groups.map(g => [g.group, g.sessions])).toEqual([["mobile", 47], ["desktop", 30]]);
    expect(device!.other).toMatchObject({ sessions: 29, members: ["tablet"], product_view: 10, cart_add: 3, checkout_start: 2, order_placed: 0 });

    const source = await read("source");
    expect(source!.groups.map(g => [g.group, g.sessions])).toEqual([["direct", 43], ["campaign", 31]]);
    expect(source!.other).toMatchObject({ sessions: 32, members: ["social", "search"] });

    const language = await read("locale");
    expect(language!.groups.map(g => [g.group, g.sessions])).toEqual([["sw", 59], ["en", 47]]);
    expect(language!.other).toBeNull();

    const tagged = await read("campaign");
    expect(tagged!.groups.map(g => [g.group, g.sessions])).toEqual([["untagged", 75], ["wa-status", 30]]);
    expect(tagged!.other).toMatchObject({ sessions: 1, members: ["tiktok"] });
    expect(tagged!.groups[1]).toMatchObject({ product_view: 20, cart_add: 6, checkout_start: 4, order_placed: 1 });
  });

  it("lists where visits without an order ended, with every product page as one", async () => {
    const split = await read("locale");
    expect(split!.exits).toEqual([
      { path: "/product", sessions: 46 }, { path: "/contact", sessions: 19 }, { path: "/checkout", sessions: 12 },
      { path: "/", sessions: 10 }, { path: "/shop", sessions: 10 }, { path: "/track-order", sessions: 1 }]);
    const { total, rows } = exitRows(split!);
    expect(total).toBe(106 - 8); // every session without an order, each once
    expect(rows.find(row => row.path === "/track-order")?.share).toMatchObject({ ok: false, reason: "orders" });
    expect(rows.find(row => row.path === "/product")?.share).toMatchObject({ ok: true });
  });

  it("counts a checkout with a cart even without a product page, and abandoned only with no order at all", async () => {
    const split = await read("device");
    // A 8, B 4, C 2, shop-grid adds 3, add-before-view 2, the second checkout 1.
    expect(checkoutTotal(split!)).toMatchObject({ reached: 20, abandoned: 12, rate: { ok: false, reason: "sessions" } });
    const mobile = splitRows(split!).find(row => row.group === "mobile")!;
    expect(mobile.checkout).toMatchObject({ reached: 14, abandoned: 7 }); // A 8/3, D 3/2, E 2/2, X 1/0
    // It can only be higher than the funnel's checkout step, never lower.
    const funnel = await getAnalyticsFunnel(range);
    expect(checkoutTotal(split!).reached).toBeGreaterThanOrEqual(funnel!.checkout_start);
  });

  it("leaves the excluded test window out, and counts it again once the window is gone", async () => {
    const inWindow = { from: excluded.p_starts_at, to: excluded.p_ends_at };
    const hidden = await getAnalyticsFunnelBy(inWindow, "device");
    expect(hidden).toMatchObject({ groups: [], other: null, exits: [] });
    expect(hidden!.exclusions).toHaveLength(1);
    // Remove the window inside a transaction that always rolls back: the 2 visits return.
    const counted = localSql(`begin;
      delete from jojo_private.web_exclusions where starts_at='${excluded.p_starts_at}' and ends_at='${excluded.p_ends_at}';
      select count(*) filter (where device='mobile') as mobile
        from jojo_private.web_funnel_sessions('${range.from}','${range.to}',null,null,null,null,null);
      rollback;`);
    expect(counted).toMatch(/^\s*49\s*$/m); // mobile 47 plus the 2 hidden visits
    expect((await read("device"))!.groups[0]).toMatchObject({ group: "mobile", sessions: 47 });
  });

  it("is for active staff only and accepts only the four splits", async () => {
    const args = { p_from: range.from, p_to: range.to, p_dimension: "device" };
    for (const caller of [anonClient(), await signIn(EMAIL.nobody)]) {
      const { error } = await caller.rpc("jojo_analytics_funnel_by", args);
      expect(error?.code).toMatch(/^(42501|PGRST202)$/);
    }
    const staff = await signIn(EMAIL.staff);
    for (const dimension of ["landing", "category", "", "Device"]) {
      expect((await staff.rpc("jojo_analytics_funnel_by", { ...args, p_dimension: dimension })).error?.code).toBe("22023");
    }
    expect((await staff.rpc("jojo_analytics_funnel_by", { ...args, p_to: range.from })).error?.code).toBe("22023");
    expect(localSql(`select not exists (select from unnest(array['anon','authenticated','service_role']) r
      where has_function_privilege(r,'jojo_private.web_funnel_sessions(timestamptz,timestamptz,text,text,text,text,text)','EXECUTE')) as locked;`))
      .toMatch(/\bt\b/);
  });

  it("leaves the existing funnel report and its old call unchanged", async () => {
    const staff = await signIn(EMAIL.staff);
    const { data } = await staff.rpc("jojo_analytics_funnel", { p_from: range.from, p_to: range.to }).throwOnError();
    expect(data).toMatchObject({ product_view: 63, cart_add: 22, checkout_start: 15, order_placed: 7,
      drop_off: { product_view: 41, cart_add: 7, checkout_start: 8 } });
    expect(sessions.length).toBe(108);
  });
});
