import { beforeEach, expect, it, vi } from "vitest";
import { getDemoOrderCount, getDashboardSummary, getDashboardTimeseries, getDashboardBestSellers } from "./dashboard";
import { getServerSupabase } from "@/lib/supabase/server";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
const range = { from: "2026-12-01T00:00:00+03:00", to: "2026-12-02T00:00:00+03:00" };
const args = { p_from: range.from, p_to: range.to };
const rpc = vi.fn();
beforeEach(() => {
  rpc.mockReset();
  vi.mocked(getServerSupabase).mockResolvedValue({ rpc } as never);
});

it("only counts demo orders for finance roles and distinguishes errors from zero", async () => {
  const eq = vi.fn().mockResolvedValueOnce({ count: 260, error: null })
    .mockResolvedValueOnce({ count: 0, error: null })
    .mockResolvedValueOnce({ count: 0, error: { code: "42501" } });
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
  vi.mocked(getServerSupabase).mockResolvedValue({ from } as never);
  expect(await getDemoOrderCount("order_staff")).toBeNull();
  expect(from).not.toHaveBeenCalled();
  expect(await getDemoOrderCount("owner")).toBe(260);
  expect(await getDemoOrderCount("manager")).toBe(0);
  expect(await getDemoOrderCount("owner")).toBeNull();
  expect(from).toHaveBeenCalledWith("orders");
  expect(select).toHaveBeenCalledWith("id", { count: "exact", head: true });
  expect(eq).toHaveBeenCalledWith("channel", "demo");
});

it("uses session RPCs and preserves missing financial fields and genuine empty results", async () => {
  const summary = { current: { orders: 2 } };
  rpc.mockResolvedValueOnce({ data: summary }).mockResolvedValue({ data: [] });
  expect(await getDashboardSummary(range)).toEqual(summary);
  expect(await getDashboardTimeseries(range)).toEqual([]);
  expect(await getDashboardBestSellers(range)).toEqual([]);
  await getDashboardBestSellers(range, "profit", 5);
  expect(rpc.mock.calls).toEqual([
    ["jojo_dashboard_summary", args],
    ["jojo_dashboard_timeseries", args],
    ["jojo_dashboard_best_sellers", { ...args, p_by: "units", p_limit: 10 }],
    ["jojo_dashboard_best_sellers", { ...args, p_by: "profit", p_limit: 5 }],
  ]);
});

it.each([getDashboardSummary, getDashboardTimeseries, getDashboardBestSellers])(
  "%s returns null on permission, network or session errors", async read => {
    rpc.mockResolvedValueOnce({ error: { code: "42501" }, data: [] });
    expect(await read(range)).toBeNull();
    rpc.mockRejectedValueOnce(new Error("offline"));
    expect(await read(range)).toBeNull();
    vi.mocked(getServerSupabase).mockRejectedValueOnce(new Error("no session"));
    expect(await read(range)).toBeNull();
  },
);
