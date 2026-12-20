import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { EMAIL, ID, NAMES, SKU } from "./fixtures";
import { anonClient, serviceClient, signIn } from "./support";
import { localSql } from "../../scripts/lib/local-db-sql.mjs";
import { getServerSupabase } from "@/lib/supabase/server";
import {
  getAnalyticsCustomers, getAnalyticsFunnel, getAnalyticsOverview, getAnalyticsProducts,
  getAnalyticsSearches, getAnalyticsSourcesDevices, getAnalyticsTopPages,
} from "@/lib/admin/analytics";
import { coverage } from "@/lib/admin/journey";

// Supply the actual signed-in local client in place of Next's request cookies.
// Every report still goes through PostgREST, its staff check and the app reader.
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));

const day = new Date(Date.now() - 10 * 86_400_000).toISOString().slice(0, 10);
const at = (time: string) => day + "T" + time + "+03:00";
const hour = { from: at("11:00:00"), to: at("12:00:00") };
const whole = { from: at("10:00:00"), to: at("13:00:00") };
const windowArgs = { p_starts_at: hour.from, p_ends_at: hour.to, p_reason: "LOCAL private test run" };

async function readHour() {
  const query = { ...hour, source: "campaign" as const };
  const [overview, groups, pages, searches, funnel, products, buyers] = await Promise.all([
    getAnalyticsOverview(query), getAnalyticsSourcesDevices(query), getAnalyticsTopPages(query),
    getAnalyticsSearches(query), getAnalyticsFunnel(query), getAnalyticsProducts(query), getAnalyticsCustomers(query),
  ]);
  return { overview, groups, pages, searches, funnel, products, buyers };
}

describe.runIf(process.env.QA_DB_LOCAL === "1")("website test windows (disposable Docker only)", () => {
  let owner: ReturnType<typeof serviceClient>;
  let before: Awaited<ReturnType<typeof readHour>>, after: typeof before;

  beforeAll(async () => {
    const db = serviceClient();
    owner = await signIn(EMAIL.owner);
    vi.mocked(getServerSupabase).mockResolvedValue(await signIn(EMAIL.staff));
    const stamp = at("11:30:00");
    const { data: sale } = await db.from("orders").insert({
      customer_name: "LOCAL exclusion test", customer_phone_e164: "+255700980104",
      delivery_zone_id: ID.zone, delivery_zone_name: "LOCAL zone", delivery_address: "LOCAL fixture",
      subtotal_tzs: 2000, discount_tzs: 0, delivery_fee_tzs: 400, total_tzs: 2400,
      payment_preference: "cash_on_delivery", payment_method: "cash", payment_status: "paid",
      state: "completed", placed_at: stamp, paid_at: stamp, completed_at: stamp,
    }).select("id").single().throwOnError();
    await db.from("order_items").insert({ order_id: sale!.id, product_id: ID.productPublic,
      sku: SKU.public, product_name: "LOCAL", quantity: 2, unit_price_tzs: 1000, line_total_tzs: 2000,
    }).throwOnError();

    const inside = randomUUID(), across = randomUUID();
    const category = NAMES.slug("category");
    // One synthetic conversion plus a session continuing after the window.
    // Move the disposable first-event marker back so a pre-tracking gap cannot
    // make the coverage assertions pass accidentally.
    localSql(`
      insert into jojo_private.web_coverage(started) values ('${whole.from}')
        on conflict(singleton) do update set started=least(web_coverage.started, excluded.started);
      insert into public.web_events(session_id,event,path,locale,source,device,occurred_at) values
        (gen_random_uuid()::text,'page_view','/','sw','campaign','mobile','${at("10:59:59.999")}'),
        ('${inside}','page_view','/shop','en','campaign','mobile','${hour.from}'),
        ('${across}','page_view','/cart','en','campaign','mobile','${at("11:59:59.999")}'),
        ('${across}','page_view','/contact','sw','campaign','mobile','${hour.to}');
      insert into public.web_events(session_id,event,path,locale,source,device,occurred_at,search_query,search_results)
        values ('${inside}','search','/shop','en','campaign','mobile','${stamp}','soap',0);
      insert into public.web_events(session_id,event,path,locale,source,device,occurred_at,product_id,sku,category,quantity)
        values ('${inside}','product_view','/product','en','campaign','mobile','${stamp}','${ID.productPublic}','${SKU.public}','${category}',null),
               ('${inside}','cart_add','/cart','en','campaign','mobile','${stamp}','${ID.productPublic}','${SKU.public}','${category}',2);
      insert into public.web_events(session_id,event,path,locale,source,device,occurred_at,order_id)
        values ('${inside}','checkout_start','/checkout','en','campaign','mobile','${stamp}',null),
               ('${inside}','order_placed','/checkout','en','campaign','mobile','${stamp}','${sale!.id}');
    `);
    before = await readHour();
    await owner.rpc("jojo_add_web_exclusion", windowArgs).throwOnError();
    after = await readHour();
  });

  it("returns just the bounds and changes observed traffic to untracked in all seven reports", () => {
    for (const report of Object.values(before)) {
      expect(report?.exclusions).toEqual([]);
      expect(coverage(report!, hour.from, hour.to)).toMatchObject({ state: "covered", observed: true });
    }
    for (const report of Object.values(after)) {
      expect(report?.exclusions).toHaveLength(1);
      const [window] = report!.exclusions!;
      expect(Date.parse(window.starts_at)).toBe(Date.parse(hour.from));
      expect(Date.parse(window.ends_at)).toBe(Date.parse(hour.to));
      expect(coverage(report!, hour.from, hour.to)).toMatchObject({
        state: "untracked", observed: false, tracked: [], excludedMs: 3_600_000,
      });
    }
    expect(before.overview?.current).toMatchObject({ sessions: 2, sessions_with_order: 1, completed_orders: 1 });
    expect(after.overview?.current).toEqual({ sessions: 0, sessions_with_order: 0, completed_orders: 0, conversion: null });
    expect(before.groups).toMatchObject({ sources: [{ sessions: 2 }], devices: [{ sessions: 2 }] });
    expect(after.groups).toMatchObject({ sources: [], devices: [] });
    expect(before.pages?.pages).toHaveLength(2);
    expect(after.pages?.pages).toEqual([]);
    expect(before.searches).toMatchObject({ total: 1, zero_total: 1 });
    expect(after.searches).toMatchObject({ total: 0, zero_total: 0, top: [], zero_results: [] });
    expect(before.funnel).toMatchObject({ product_view: 1, cart_add: 1, checkout_start: 1, order_placed: 1 });
    expect(after.funnel).toMatchObject({ product_view: 0, cart_add: 0, checkout_start: 0, order_placed: 0 });
    expect(before.products?.products).toMatchObject([{ views: 1, adds: 1, purchased_units: 2 }]);
    expect(after.products).toMatchObject({ products: [], categories: [] });
    expect(before.buyers?.purchasers).toBe(1);
    expect(after.buyers?.purchasers).toBe(0);
  });

  it("keeps both neighbouring visits, the first eligible page and comparison coverage", async () => {
    const next = { from: hour.to, to: whole.to };
    const report = await getAnalyticsOverview(next);
    expect(report).toMatchObject({ current: { sessions: 1 }, previous: { sessions: 0 } });
    expect(coverage(report!, hour.from, hour.to).observed).toBe(false);
    expect(coverage(report!, next.from, next.to).observed).toBe(true);
    expect(await getAnalyticsTopPages(whole)).toMatchObject({
      pages: [{ path: "/", sessions: 1 }, { path: "/contact", sessions: 1 }],
    });
    expect(await getAnalyticsOverview(whole)).toMatchObject({ current: { sessions: 2, sessions_with_order: 0 } });
    expect(await getAnalyticsOverview({ ...whole, category: NAMES.slug("category") }))
      .toMatchObject({ current: { sessions: 0 } });
  });

  it("keeps paid sales and buyers without attribution and hides the private reason in raw responses", async () => {
    const { data } = await owner.rpc("jojo_analytics_overview", { p_from: hour.from, p_to: hour.to }).throwOnError();
    expect(data).toMatchObject({ current: { completed_orders: 1, aov_tzs: 2000 } });
    expect(JSON.stringify(data)).not.toMatch(/reason|created_at|private test run/);
    expect(await getAnalyticsProducts(hour)).toMatchObject({ products: [{ views: 0, adds: 0, purchased_units: 2 }] });
    expect(await getAnalyticsCustomers(hour)).toMatchObject({ purchasers: 1 });
    expect(await getAnalyticsCustomers({ ...hour, device: "mobile" })).toMatchObject({ purchasers: 0 });
  });

  it("denies non-owners, validates bounds and reasons, and accepts service maintenance", async () => {
    const other = { ...windowArgs, p_starts_at: at("14:00:00"), p_ends_at: at("15:00:00") };
    for (const caller of [anonClient(), ...await Promise.all([EMAIL.nobody, EMAIL.staff, EMAIL.manager].map(signIn))]) {
      expect((await caller.rpc("jojo_add_web_exclusion", other)).error?.code).toBe("42501");
    }
    for (const invalid of [{ p_ends_at: other.p_starts_at }, { p_ends_at: hour.from },
      { p_starts_at: "-infinity" }, { p_reason: "  \t " }]) {
      expect((await owner.rpc("jojo_add_web_exclusion", { ...other, ...invalid })).error?.code).toBe("23514");
    }
    await serviceClient().rpc("jojo_add_web_exclusion", other).throwOnError();
    expect((await getAnalyticsOverview(whole))?.exclusions).toHaveLength(1);
    expect(localSql(`
      select relrowsecurity and not exists (
        select from unnest(array['anon','authenticated','service_role']) role_name
        where has_table_privilege(role_name,'jojo_private.web_exclusions','SELECT,INSERT,UPDATE,DELETE')
      ) as locked from pg_class where oid='jojo_private.web_exclusions'::regclass;
    `)).toMatch(/\bt\b/);
  });
});
