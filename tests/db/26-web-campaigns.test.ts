import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { EMAIL, ID, NAMES, SKU } from "./fixtures";
import { serviceClient, signIn } from "./support";
import { localSql } from "../../scripts/lib/local-db-sql.mjs";
import { getServerSupabase } from "@/lib/supabase/server";
import { CAMPAIGNS } from "@/lib/analytics/campaign";
import type { Json } from "@/lib/supabase/types";
import {
  getAnalyticsCustomers, getAnalyticsFunnel, getAnalyticsOverview, getAnalyticsProducts,
  getAnalyticsSearches, getAnalyticsSourcesDevices, getAnalyticsTopPages,
} from "@/lib/admin/analytics";

// Reports go through PostgREST, the staff check and the app reader, as in 24.
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));

// A day of its own, so no other file's traffic or exclusions can reach these counts.
const day = new Date(Date.now() - 20 * 86_400_000).toISOString().slice(0, 10);
const at = (time: string) => day + "T" + time + "+03:00";
const range = { from: at("10:00:00"), to: at("13:00:00") };
const page = { event: "page_view", path: "/shop", locale: "en" };

/** Stored rows for one session as "source campaign event" (psql's header and footer dropped). */
function rows(session: string) {
  return localSql(`select source || ' ' || coalesce(campaign,'-') || ' ' || event from public.web_events
    where session_id='${session}' order by id;`).split(/\r?\n/).map(line => line.trim())
    .filter(line => /^(direct|search|social|referral|campaign) \S+ [a-z_]+$/.test(line));
}

describe.runIf(process.env.QA_DB_LOCAL === "1")("tagged-link capture (disposable Docker only)", () => {
  const db = () => serviceClient();
  const ingest = (args: { p_session_id: string; p_source: string; p_device: string; p_events: Json[]; p_campaign?: string }) =>
    db().rpc("jojo_ingest_web_events", args).throwOnError();

  beforeAll(async () => {
    vi.mocked(getServerSupabase).mockResolvedValue(await signIn(EMAIL.staff));
  });

  it("stores a wa-status landing as a campaign visit, whatever source the batch claimed", async () => {
    const session = randomUUID();
    await ingest({ p_session_id: session, p_source: "direct", p_device: "mobile", p_campaign: "wa-status",
      p_events: [{ ...page, event: "session_start" }, page] });
    expect(rows(session)).toEqual(["campaign wa-status session_start", "campaign wa-status page_view"]);
  });

  it("stores an unknown value as other and never its text; only exact labels pass", async () => {
    for (const value of ["Asha +255 712 234 567", "WA-STATUS", "wa_status", "x".repeat(300)]) {
      const session = randomUUID();
      await ingest({ p_session_id: session, p_source: "social", p_device: "desktop", p_campaign: value, p_events: [page] });
      expect(rows(session)).toEqual(["campaign other page_view"]);
    }
    expect(localSql(`select count(*) from public.web_events where campaign ~* 'asha|255|x{20}';`)).toMatch(/^\s*0\s*$/m);
  });

  it("accepts every label on the app's fixed list as itself", async () => {
    for (const label of CAMPAIGNS) {
      const session = randomUUID();
      await ingest({ p_session_id: session, p_source: "campaign", p_device: "tablet", p_campaign: label, p_events: [page] });
      expect(rows(session)).toEqual([`campaign ${label} page_view`]);
    }
  });

  it("keeps untagged and pre-S0c calls exactly as before", async () => {
    const plain = randomUUID(), blank = randomUUID(), positional = randomUUID();
    await ingest({ p_session_id: plain, p_source: "search", p_device: "mobile", p_events: [page] });
    await ingest({ p_session_id: blank, p_source: "referral", p_device: "mobile", p_campaign: "  ", p_events: [page] });
    localSql(`select public.jojo_ingest_web_events('${positional}','direct','mobile','[{"event":"page_view","path":"/","locale":"sw"}]');`);
    expect(rows(plain)).toEqual(["search - page_view"]);
    expect(rows(blank)).toEqual(["referral - page_view"]);
    expect(rows(positional)).toEqual(["direct - page_view"]);
  });

  it("refuses free text, or a label without the campaign source, at the table itself", () => {
    const insert = (source: string, campaign: string) => () => localSql(`insert into public.web_events
      (session_id,event,path,locale,source,device,campaign) values
      ('${randomUUID()}','page_view','/','en','${source}','mobile','${campaign}');`);
    expect(insert("campaign", "my secret flyer")).toThrow(/web_events_campaign_check/);
    expect(insert("direct", "wa-status")).toThrow(/web_events_campaign_source_check/);
  });

  describe("reports filtered by tagged link", () => {
    beforeAll(async () => {
      const stamp = at("11:30:00");
      const { data: sale } = await db().from("orders").insert({
        customer_name: "LOCAL campaign test", customer_phone_e164: "+255700980105",
        delivery_zone_id: ID.zone, delivery_zone_name: "LOCAL zone", delivery_address: "LOCAL fixture",
        subtotal_tzs: 2000, discount_tzs: 0, delivery_fee_tzs: 400, total_tzs: 2400,
        payment_preference: "cash_on_delivery", payment_method: "cash", payment_status: "paid",
        state: "completed", placed_at: stamp, paid_at: stamp, completed_at: stamp,
      }).select("id").single().throwOnError();
      await db().from("order_items").insert({ order_id: sale!.id, product_id: ID.productPublic,
        sku: SKU.public, product_name: "LOCAL", quantity: 2, unit_price_tzs: 1000, line_total_tzs: 2000,
      }).throwOnError();
      const [buyer, looker, tiktok, plain] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
      const category = NAMES.slug("category");
      const event = (session: string, source: string, campaign: string | null, name: string, path: string, time: string) =>
        `('${session}','${name}','${path}','en','${source}','mobile',${campaign ? `'${campaign}'` : "null"},'${at(time)}')`;
      // A wa-status buyer, a wa-status looker who searched, a TikTok visit and an untagged visit.
      localSql(`
        insert into public.web_events(session_id,event,path,locale,source,device,campaign,occurred_at) values
          ${event(buyer, "campaign", "wa-status", "page_view", "/shop", "11:00:00")},
          ${event(looker, "campaign", "wa-status", "page_view", "/", "11:05:00")},
          ${event(tiktok, "campaign", "tiktok", "page_view", "/contact", "11:10:00")},
          ${event(plain, "direct", null, "page_view", "/cart", "11:15:00")};
        insert into public.web_events(session_id,event,path,locale,source,device,campaign,occurred_at,search_query,search_results)
          values ('${looker}','search','/shop','en','campaign','mobile','wa-status','${at("11:06:00")}','soap',0);
        insert into public.web_events(session_id,event,path,locale,source,device,campaign,occurred_at,product_id,sku,category,quantity)
          values ('${buyer}','product_view','/product','en','campaign','mobile','wa-status','${at("11:20:00")}','${ID.productPublic}','${SKU.public}','${category}',null),
                 ('${buyer}','cart_add','/product','en','campaign','mobile','wa-status','${at("11:21:00")}','${ID.productPublic}','${SKU.public}','${category}',2);
        insert into public.web_events(session_id,event,path,locale,source,device,campaign,occurred_at,order_id)
          values ('${buyer}','checkout_start','/checkout','en','campaign','mobile','wa-status','${at("11:25:00")}',null),
                 ('${buyer}','order_placed','/checkout','en','campaign','mobile','wa-status','${stamp}','${sale!.id}');
      `);
    });

    it("narrows all seven reports to the chosen link", async () => {
      const wa = { ...range, campaign: "wa-status" as const };
      const [overview, groups, pages, searches, funnel, products, buyers] = await Promise.all([
        getAnalyticsOverview(wa), getAnalyticsSourcesDevices(wa), getAnalyticsTopPages(wa), getAnalyticsSearches(wa),
        getAnalyticsFunnel(wa), getAnalyticsProducts(wa), getAnalyticsCustomers(wa),
      ]);
      expect(overview?.current).toMatchObject({ sessions: 2, sessions_with_order: 1, completed_orders: 1, conversion: 0.5 });
      expect(groups).toMatchObject({ sources: [{ source: "campaign", sessions: 2 }],
        campaigns: [{ campaign: "wa-status", sessions: 2, sessions_with_order: 1 }] });
      expect(pages?.pages).toEqual([{ path: "/", locale: "en", sessions: 1 }, { path: "/shop", locale: "en", sessions: 1 }]);
      expect(searches).toMatchObject({ total: 1, zero_total: 1, top: [{ query: "soap", searches: 1 }] });
      expect(funnel).toMatchObject({ product_view: 1, cart_add: 1, checkout_start: 1, order_placed: 1 });
      expect(products?.products).toMatchObject([{ sku: SKU.public, views: 1, adds: 1, added_units: 2, purchased_units: 2 }]);
      expect(buyers).toMatchObject({ purchasers: 1, new_purchasers: 1 });

      const tiktok = await getAnalyticsOverview({ ...range, campaign: "tiktok" });
      expect(tiktok?.current).toMatchObject({ sessions: 1, sessions_with_order: 0, completed_orders: 0 });
      expect((await getAnalyticsOverview({ ...range, campaign: "flyer-qr" }))?.current)
        .toMatchObject({ sessions: 0, completed_orders: 0, conversion: null });
    });

    it("groups tagged visits by label beside the usual sources, and leaves old calls unchanged", async () => {
      expect(await getAnalyticsSourcesDevices(range)).toMatchObject({
        sources: [{ source: "campaign", sessions: 3 }, { source: "direct", sessions: 1 }],
        campaigns: [{ campaign: "wa-status", sessions: 2, sessions_with_order: 1 },
          { campaign: "tiktok", sessions: 1, sessions_with_order: 0 }],
      });
      expect((await getAnalyticsOverview(range))?.current).toMatchObject({ sessions: 4, sessions_with_order: 1 });
      // A caller that predates S0c sends no p_campaign and gets every visit.
      const staff = await signIn(EMAIL.staff);
      const { data } = await staff.rpc("jojo_analytics_overview", { p_from: range.from, p_to: range.to }).throwOnError();
      expect(data).toMatchObject({ current: { sessions: 4 } });
      // An unknown filter value matches nothing rather than failing.
      const { data: none } = await staff.rpc("jojo_analytics_overview",
        { p_from: range.from, p_to: range.to, p_campaign: "Asha" }).throwOnError();
      expect(none).toMatchObject({ current: { sessions: 0 } });
    });
  });
});
