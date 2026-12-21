import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { fill, getDictionary } from "@/lib/i18n";
import { activityLabels, activityRecords, recordedActions } from "./activity-page";
import { actionLabel } from "./audit-activity";
import { customerRecords } from "./customer-page";
import { rhythmRecords } from "./customer-rhythm-page";
import { rhythmLane } from "./customer-rhythm-model";
import { parsePaged } from "./list-page";

const { auth, rpc, locale } = vi.hoisted(() => ({ auth: vi.fn(), rpc: vi.fn(), locale: { current: "en" as "en" | "sw" } }));
vi.mock("server-only", () => ({}));
vi.mock("./authorize", () => ({ authorize: auth }));
vi.mock("./locale", () => ({ adminCopy: async () => getDictionary(locale.current), adminLocale: async () => locale.current }));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: async () => ({ rpc }) }));

const as = (role: string) => auth.mockResolvedValue({ ok: true, staff: { role } });
const get = (handler: (r: Request) => Promise<Response>, query: string) => handler(new Request("http://localhost/records?" + query));
const person = { id: "6f0d1f0e-2d3b-4c1a-9f7e-1a2b3c4d5e6f", name: "Amina", phone: "0712 345 678", orders: 2, lastOrder: "2026-12-20T09:00:00+00:00", demo: false };
const list = (rows: unknown[], total = rows.length) => ({ total, page: 1, rows, columns: {}, all: total, outside: 0 });

beforeEach(() => {
  locale.current = "en";
  auth.mockReset();
  as("owner");
  rpc.mockReset();
});

describe("Customers endpoint", () => {
  it("sends one page request with search, filter and sort, and returns it", async () => {
    as("order_staff");
    rpc.mockResolvedValue({ data: list([person], 40), error: null });
    const response = await get(customerRecords, "q=%25+am&filter=first&filter=bogus&sort=most&per=25&page=2&view=list");
    expect(rpc).toHaveBeenCalledWith("jojo_customer_page", { p_q: "% am", p_groups: ["first"], p_sort: "most",
      p_page: 2, p_per: 25, p_view: "list", p_column: undefined });
    expect(response.status).toBe(503); // page 2 of 40 must hold 15 rows, not 1
    rpc.mockResolvedValue({ data: { ...list(Array(15).fill(0).map((_, i) => ({ ...person, id: person.id.slice(0, -1) + (i % 10) })), 40), page: 2 }, error: null });
    expect((await get(customerRecords, "per=25&page=2")).status).toBe(200);
  });

  it("never lets money through for order staff, and keeps the Board from them", async () => {
    as("order_staff");
    rpc.mockResolvedValue({ data: list([{ ...person, spendTzs: 5000 }]), error: null });
    expect((await get(customerRecords, "")).status).toBe(503);
    rpc.mockClear();
    expect((await get(customerRecords, "view=board")).status).toBe(403);
    expect((await get(customerRecords, "view=board&column=due&page=2")).status).toBe(403);
    expect(rpc).not.toHaveBeenCalled();
    as("owner");
    rpc.mockResolvedValue({ data: list([{ ...person, spendTzs: 5000 }]), error: null });
    expect(await (await get(customerRecords, "")).json()).toMatchObject({ rows: [{ spendTzs: 5000 }] });
  });

  it("asks for one Board column only on Show more and rejects stray column requests", async () => {
    expect((await get(customerRecords, "column=due")).status).toBe(400);
    expect((await get(customerRecords, "view=board&column=nope")).status).toBe(400);
    rpc.mockResolvedValue({ data: { total: 30, page: 2, rows: [], all: 99, outside: 3,
      columns: { due: { total: 30, rows: Array(5).fill({ ...person, spendTzs: 1, status: "overdue", dueDate: "2026-12-01",
        paidOrders: 3, paidLast: "2026-11-21T09:00:00+00:00" }) } } }, error: null });
    const response = await get(customerRecords, "view=board&column=due&page=2&per=25");
    expect(rpc).toHaveBeenLastCalledWith("jojo_customer_page", expect.objectContaining({ p_view: "board", p_column: "due", p_page: 2 }));
    expect(response.status).toBe(200);
    auth.mockResolvedValue({ ok: false, reason: "signed_out" });
    expect((await get(customerRecords, "")).status).toBe(401);
  });
});

describe("Regular customers endpoint", () => {
  const regular = { id: null, name: "Juma", phone: "+255712345678", displayPhone: null, marketingOptIn: false, orders: 3,
    spendTzs: 9000, firstOrder: "2026-11-01", lastOrder: "2026-12-10", daysSince: 11, category: null, intervalDays: 8,
    dueDate: "2026-12-20", status: "overdue", products: [], lane: "now" };
  const page = (rows: unknown[]) => ({ today: "2026-12-21", orders: 9, returningOrders: 6, returningShare: null,
    categories: [], weeks: [], regulars: 1, counts: { now: 1, soon: 0, later: 0 }, total: rows.length, page: 1, rows, columns: {} });

  it("checks every row against S8's timing and its lane", async () => {
    rpc.mockResolvedValue({ data: page([regular]), error: null });
    expect((await get(rhythmRecords, "timing=now&sort=name")).status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("jojo_customer_rhythm_page", expect.objectContaining({ p_lanes: ["now"], p_sort: "name" }));
    rpc.mockResolvedValue({ data: page([{ ...regular, lane: "later" }]), error: null });
    expect((await get(rhythmRecords, "")).status).toBe(503);
    rpc.mockResolvedValue({ data: page([{ ...regular, status: "later" }]), error: null });
    expect((await get(rhythmRecords, "")).status).toBe(503);
  });

  it("is Owner and Manager only, at the endpoint and in the database", async () => {
    auth.mockResolvedValue({ ok: false, reason: "forbidden" });
    expect((await get(rhythmRecords, "")).status).toBe(403);
    as("owner");
    rpc.mockResolvedValue({ data: null, error: { code: "42501", message: "Owner or Manager required" } });
    expect((await get(rhythmRecords, "")).status).toBe(403);
  });

  it("places customers in Due now, Due soon or Later from S8's own numbers", () => {
    expect(rhythmLane({ status: "overdue", daysSince: 40, intervalDays: 8 })).toBe("now");
    expect(rhythmLane({ status: "due", daysSince: 10, intervalDays: 8 })).toBe("now");
    expect(rhythmLane({ status: "later", daysSince: 8, intervalDays: 8 })).toBe("soon");
    expect(rhythmLane({ status: "later", daysSince: 9, intervalDays: 8.5 })).toBe("soon");
    expect(rhythmLane({ status: "later", daysSince: 8, intervalDays: 8.5 })).toBe("later");
    expect(rhythmLane({ status: "unknown", daysSince: 90, intervalDays: null })).toBe("later");
  });
});

describe("Activity Log endpoint", () => {
  const row = { key: "order-1", source: "orders", at: "2026-12-20T09:00:00.123456+00:00", text: "JU-000001 — Order received",
    by: "Website", orderId: "6f0d1f0e-2d3b-4c1a-9f7e-1a2b3c4d5e6f" };
  const page = (rows: unknown[]) => ({ total: rows.length, page: 1, rows, columns: {}, all: rows.length, actors: ["Website"] });

  it("offers event types to Owner and Manager only", async () => {
    rpc.mockResolvedValue({ data: page([row]), error: null });
    await get(activityRecords, "filter=audit&actor=Asha&sort=oldest");
    expect(rpc).toHaveBeenLastCalledWith("jojo_activity_page", expect.objectContaining({
      p_sources: ["audit"], p_actors: ["Asha"], p_sort: "oldest", p_labels: activityLabels("en") }));
    as("order_staff");
    const response = await get(activityRecords, "filter=audit");
    expect(rpc).toHaveBeenLastCalledWith("jojo_activity_page", expect.objectContaining({ p_sources: [] }));
    expect(await response.json()).toMatchObject({ rows: [{ href: "/admin/orders/" + row.orderId, changes: null }] });
    rpc.mockResolvedValue({ data: page([{ ...row, source: "inventory", sku: "QA-1" }]), error: null });
    expect((await get(activityRecords, "")).status).toBe(503);
  });

  it("rejects oversized actor lists and Board requests", async () => {
    expect((await get(activityRecords, Array(51).fill("actor=a").join("&"))).status).toBe(400);
    expect((await get(activityRecords, "column=x")).status).toBe(400);
  });

  it("hands the database the dictionary's own words", () => {
    for (const lang of ["en", "sw"] as const) {
      const labels = activityLabels(lang);
      const template = labels.stock.map(part => "v" in part ? "{" + part.v + "}" : part.t).join("");
      expect(template).toBe(getDictionary(lang).admin.activity.stock);
      expect(fill(template, { name: "N", reason: "R", delta: "+1", reserved: "0" })).not.toContain("{");
      for (const [action, label] of Object.entries(labels.actions)) expect(actionLabel(action, lang)).toBe(label);
    }
    expect(activityLabels("en").actions).toEqual({});
    expect(recordedActions("productMediaUpload")).toEqual(["product.media.upload", "product.media_upload", "product_media.upload", "product_media_upload"]);
    expect(Object.keys(activityLabels("sw").actions)).toContain("settings.logo.set");
  });
});

describe("parsePaged", () => {
  const request = { q: "", selected: {}, sort: "newest", page: 3, per: 10 as const, view: "list" as const };
  const rows = (n: number) => Array.from({ length: n }, (_, i) => i);
  const schema = z.int();
  it("accepts exactly one page and refuses partial or mixed responses", () => {
    expect(parsePaged({ total: 25, page: 3, rows: rows(5), columns: {} }, request, schema, [])).toBeTruthy();
    expect(() => parsePaged({ total: 25, page: 3, rows: rows(10), columns: {} }, request, schema, [])).toThrow();
    expect(() => parsePaged({ total: 25, page: 2, rows: rows(10), columns: {} }, request, schema, [])).toThrow();
    expect(() => parsePaged({ total: 25, page: 3, rows: rows(5), columns: { a: { total: 1, rows: [1] } } }, request, schema, [])).toThrow();
    const board = { ...request, view: "board" as const, page: 1 };
    expect(parsePaged({ total: 3, page: 1, rows: [], columns: { a: { total: 1, rows: [1] }, b: { total: 2, rows: [1, 2] } } }, board, schema, ["a", "b"])).toBeTruthy();
    expect(() => parsePaged({ total: 4, page: 1, rows: [], columns: { a: { total: 1, rows: [1] }, b: { total: 2, rows: [1, 2] } } }, board, schema, ["a", "b"])).toThrow();
  });
});
