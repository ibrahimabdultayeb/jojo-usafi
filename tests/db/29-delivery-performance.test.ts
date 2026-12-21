import { beforeAll, describe, expect, it, vi } from "vitest";
import { localSql } from "../../scripts/lib/local-db-sql.mjs";
import { getServerSupabase } from "@/lib/supabase/server";
import { getDeliveryWeeks } from "@/lib/admin/delivery-performance";
import { getProgressWeeks } from "@/lib/admin/progress";
import { addDays, shopDateOf, weekStart } from "@/lib/admin/progress/index";
import { buildScorecard } from "@/components/admin/progress/scorecard-model";
import { buildService } from "@/components/admin/progress/service-model";
import { EMAIL, NAMES, ensureOwnerProfile } from "./fixtures";
import { anonClient, serviceClient, signIn } from "./support";

// S12 review checks against the real function, reader and model. Only Next's
// cookie lookup is replaced. Fixtures live in two zones of their own, in last
// week, and belong to a disposable local reset.
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
const monday = weekStart(shopDateOf(Date.now()));
const day = (offset: number) => addDays(monday, offset);
const at = (offset: number, time: string) => day(offset) + "T" + time + ":00+03:00";
const LAST = day(-7);
const ZONE = { big: NAMES.uuid(9101), small: NAMES.uuid(9102) };
const RETRIED = NAMES.uuid(9201);
const DEMO = NAMES.uuid(9202);

describe.runIf(process.env.QA_DB_LOCAL === "1")("S12 delivery by zone and reason", () => {
  let owner: ReturnType<typeof serviceClient>, manager: typeof owner, staff: typeof owner;
  const read = async (client: typeof owner, from = LAST, to = LAST) =>
    (await client.rpc("jojo_delivery_performance", { p_from: from, p_to: to }).throwOnError()).data as Record<string, unknown>[];
  const zoneOf = (week: Record<string, unknown>, id: string) =>
    (week.zones as { id: string }[]).find(z => z.id === id) as Record<string, unknown> | undefined;

  beforeAll(async () => {
    await ensureOwnerProfile();
    [owner, manager, staff] = await Promise.all([EMAIL.owner, EMAIL.manager, EMAIL.staff].map(signIn));
    vi.mocked(getServerSupabase).mockResolvedValue(owner);
    await owner.from("progress_settings").update({ trading_since: day(-35) }).eq("singleton", true).throwOnError();

    const order = (who: string, zone: string, id: string, state: string, sent: string, done: string | null, failure: string | null, channel = "storefront") => `(
      ${id}, '${channel}', '${who}', '+255700981200', '${zone === ZONE.big ? "LOCAL S12 big" : "LOCAL S12 small"}', 'LOCAL only',
      '${zone}', 400, 2000, 0, 2400, 'cash_on_delivery',
      ${done ? "'cash'" : "null"}, '${done ? "paid" : "unpaid"}', '${state}',
      '${sent}'::timestamptz - interval '2 hours', '${sent}'::timestamptz - interval '1 hour', '${sent}',
      ${done ? `'${done}'` : "null"}, ${done ? `'${done}'` : "null"},
      ${failure ? `'${failure}'` : "null"}, ${failure ? `'${sent}'::timestamptz + interval '2 hours'` : "null"})`;
    const columns = `(id, channel, customer_name, customer_phone_e164, delivery_zone_name, delivery_address,
      delivery_zone_id, delivery_fee_tzs, subtotal_tzs, discount_tzs, total_tzs, payment_preference,
      payment_method, payment_status, state, placed_at, confirmed_at, dispatched_at, completed_at, paid_at,
      delivery_failure_reason, failed_at)`;
    const failures = ["Delivery declined", "Delivery failed: Other: gate locked",
      "Delivery failed: Rider had a flat tyre", "Delivery failed: wrong or unclear ADDRESS"];
    localSql(`
      begin;
      insert into public.delivery_zones(id, slug, name, fee_tzs, active) values
        ('${ZONE.big}', '${NAMES.slug("s12-big")}', 'LOCAL S12 big', 400, true),
        ('${ZONE.small}', '${NAMES.slug("s12-small")}', 'LOCAL S12 small', 400, true);
      insert into public.orders ${columns} values
        ${Array.from({ length: 19 }, () => order("LOCAL S12 delivered", ZONE.big, "gen_random_uuid()", "completed", at(-6, "10:00"), at(-6, "11:00"), null)).join(",")},
        ${order("LOCAL S12 retried", ZONE.big, `'${RETRIED}'`, "completed", at(-5, "09:00"), at(-5, "10:00"), null)},
        ${order("LOCAL S12 demo", ZONE.big, `'${DEMO}'`, "delivery_failed", at(-6, "10:00"), null, "Nobody at the address", "demo")},
        ${Array.from({ length: 15 }, () => order("LOCAL S12 delivered", ZONE.small, "gen_random_uuid()", "completed", at(-4, "10:00"), at(-4, "10:45"), null)).join(",")},
        ${failures.map(text => order("LOCAL S12 failed", ZONE.small, "gen_random_uuid()", "delivery_failed", at(-4, "10:00"), null, "Other")).join(",")};
      -- One dispatch per order at its dispatch time; the retried order gets its own history below.
      insert into public.order_events(order_id, kind, from_state, to_state, occurred_at)
        select id, 'state_changed', 'preparing', 'out_for_delivery', dispatched_at from public.orders
        where customer_name in ('LOCAL S12 delivered', 'LOCAL S12 failed', 'LOCAL S12 demo');
      -- Small zone: four failed attempts, worded as staff and old demo data wrote them.
      insert into public.order_events(order_id, kind, from_state, to_state, summary, payload, occurred_at)
        select o.id, 'delivery_failed', 'out_for_delivery', 'delivery_failed', f.text, '{"items_returned": true}', o.failed_at
        from (select id, failed_at, row_number() over (order by id) as n from public.orders
              where customer_name = 'LOCAL S12 failed') o
        join (select text, row_number() over () as n from unnest(array[${failures.map(f => `'${f}'`).join(",")}]) text) f using (n);
      insert into public.order_events(order_id, kind, from_state, to_state, summary, payload, occurred_at) values
        ('${DEMO}', 'delivery_failed', 'out_for_delivery', 'delivery_failed', 'Delivery failed: Nobody at the address', '{"items_returned": false}', '${at(-6, "12:00")}'),
        -- Sent three times: postponed (items back), nobody at the address (items NOT back), then delivered.
        ('${RETRIED}', 'state_changed', 'preparing', 'out_for_delivery', null, '{}', '${at(-7, "10:00")}'),
        ('${RETRIED}', 'delivery_failed', 'out_for_delivery', 'delivery_failed', 'Delivery failed: Customer postponed', '{"items_returned": true}', '${at(-7, "12:00")}'),
        ('${RETRIED}', 'state_changed', 'delivery_failed', 'out_for_delivery', null, '{}', '${at(-6, "09:00")}'),
        ('${RETRIED}', 'delivery_failed', 'out_for_delivery', 'delivery_failed', 'Delivery failed: Nobody at the address', '{"items_returned": false}', '${at(-6, "12:00")}'),
        ('${RETRIED}', 'state_changed', 'delivery_failed', 'out_for_delivery', null, '{}', '${at(-5, "09:00")}');
      commit;
    `);
  });

  it("counts each failed attempt of a retried order, with its retries and items not returned", async () => {
    const [week] = await read(owner);
    expect(week).toMatchObject({ start: LAST, end: day(0) });
    expect(zoneOf(week, ZONE.big)).toEqual({
      id: ZONE.big, name: "LOCAL S12 big", sent: 20, firstTime: 19, rate: 0.95,
      attempts: 22, retries: 2, failed: 2, notReturned: 1,
      trips: 20, tripMinutes: 60, reasons: { nobody: 1, postponed: 1 },
    });
  });

  it("maps picklist texts to their reason in any letter case, and every other text to Other", async () => {
    const [week] = await read(manager);
    expect(zoneOf(week, ZONE.small)?.reasons).toEqual({ other: 3, address: 1 });
    const reasons = week.reasons as { reason: string; failed: number }[];
    expect(reasons.map(r => r.reason)).toEqual(["nobody", "postponed", "address", "refused", "other"]);
    expect(reasons.find(r => r.reason === "other")!.failed).toBeGreaterThanOrEqual(3);
  });

  it("withholds a zone's rate under 20 orders sent, so the page shows counts only and no verdict", async () => {
    const [week] = await read(owner);
    expect(zoneOf(week, ZONE.small)).toMatchObject({ sent: 19, firstTime: 15, failed: 4, rate: null });
    const rows = await getProgressWeeks(13);
    const weeks = await getDeliveryWeeks(rows![0].start, rows![12].start);
    expect(weeks).not.toBeNull();
    const service = buildService({ card: buildScorecard(rows!, "owner", LAST), rows: rows!, weeks: weeks! });
    expect(service.zones.find(z => z.id === ZONE.small)).toMatchObject({ rate: null, verdict: null, firstTime: 15, sent: 19 });
    expect(service.zones.find(z => z.id === ZONE.big)).toMatchObject({ rate: 0.95, verdict: expect.objectContaining({ reason: expect.any(Object) }) });
  });

  it("excludes demo orders, and agrees with the scorecard's Delivered first time", async () => {
    const [week] = await read(owner);
    expect(JSON.stringify(week)).not.toContain(DEMO);
    expect(zoneOf(week, ZONE.big)?.failed).toBe(2);
    const scorecard = (await getProgressWeeks(13))!.find(r => r.start === LAST)!;
    expect(scorecard.firstTimeDelivery.sample).toEqual({ kind: "rate", hits: week.firstTime, total: week.sent });
  });

  it("counts nothing before the trading start", async () => {
    await owner.from("progress_settings").update({ trading_since: day(0) }).eq("singleton", true).throwOnError();
    const [week] = await read(owner);
    expect(week).toMatchObject({ sent: 0, attempts: 0, failed: 0, zones: [] });
    await owner.from("progress_settings").update({ trading_since: day(-35) }).eq("singleton", true).throwOnError();
    expect((await read(owner))[0].sent).toBeGreaterThanOrEqual(39);
  });

  it("is staff-only, gives order staff no money keys, and rejects bad periods", async () => {
    for (const client of [anonClient(), await signIn(EMAIL.nobody), serviceClient()]) {
      const { data, error } = await client.rpc("jojo_delivery_performance", { p_from: LAST, p_to: LAST });
      expect(error).toBeTruthy();
      expect(data).toBeNull();
    }
    const seen = await read(staff, day(-14), LAST);
    expect(seen).toHaveLength(2);
    expect(JSON.stringify(seen)).not.toMatch(/tzs|money|revenue|price|cost|sales|total|amount|payment|profit/i);
    expect(JSON.stringify(seen)).toBe(JSON.stringify(await read(manager, day(-14), LAST)));
    vi.mocked(getServerSupabase).mockResolvedValue(staff);
    expect((await getDeliveryWeeks(LAST, LAST))?.[0].zones.find(z => z.id === ZONE.big)?.failed).toBe(2);
    // Backwards, and 105 weeks (the limit is 104, as for the scorecard).
    for (const [from, to] of [[LAST, day(-8)], [day(-7 * 105), LAST]]) {
      expect((await owner.rpc("jojo_delivery_performance", { p_from: from, p_to: to })).error?.code).toBe("22023");
    }
  });
});
