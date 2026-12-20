import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAdminCustomers, getRecentActivity } from "./orders";
import { getServerSupabase } from "@/lib/supabase/server";
vi.mock("./authorize", () => ({ authorize: async () => ({ ok: true, staff: { role: "owner" } }) }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));

function database(results: Record<string, { data: unknown; error: unknown }>) {
  vi.mocked(getServerSupabase).mockResolvedValue({ from: (table: string) => {
    const response = results[table] ?? {data: [], error: null};
    const query = {
      range: () => Promise.resolve({...response,count:Array.isArray(response.data)?response.data.length:0}),
      select: () => query,
      order: () => query,
      limit: () => query,
      then: (resolve: (value: unknown) => unknown) => Promise.resolve(response).then(resolve),
    };
    return query;
  }} as never);
}
beforeEach(() => vi.resetAllMocks());

describe("honest dashboard recovery states", () => {
  it("distinguishes unavailable activity from a genuinely empty log", async () => {
    database({order_events: {data: null, error: {message: "private database detail"}}});
    await expect(getRecentActivity()).rejects.toThrow("Could not load recent activity.");
    database({order_events: {data: [], error: null}});
    await expect(getRecentActivity()).resolves.toEqual([]);
  });
  it("never reports zero customer spend when the order totals could not load", async () => {
    database({
      customers: {data: [{id:"c1",full_name:"Sample customer",phone_e164:"+255700000000"}], error: null},
      orders: {data: null, error: {message:"connection unavailable"}},
    });
    await expect(getAdminCustomers()).rejects.toThrow("Could not load customer order totals.");
  });
  it("allows a successfully loaded customer with no orders", async () => {
    database({customers: {data: [{id:"c1",full_name:"Sample customer",phone_e164:"+255700000000"}], error: null}});
    const rows = await getAdminCustomers();
    expect(rows[0]).toMatchObject({id:"c1",orders:0,spendTzs:0});
  });
});
