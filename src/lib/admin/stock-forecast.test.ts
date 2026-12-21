import { beforeEach, expect, it, vi } from "vitest";
import { getServerSupabase } from "@/lib/supabase/server";
import { getStockForecast, parseForecast } from "./stock-forecast";
import { displayDate, reorderRows } from "@/components/admin/reorder/model";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
const rpc = vi.fn();
beforeEach(() => {
  rpc.mockReset();
  vi.mocked(getServerSupabase).mockResolvedValue({ rpc } as never);
});

const row = {
  product_id: "4566af04-c885-43b0-89ea-25f320c85a92", name: "Local fixture", sku: "QA-01",
  lifecycle: "active", available: 6, leadDays: 3, windowDays: 28, units: 16,
  inStockDays: 8, pace: 2, outDays: null, daysLeft: 3, runOut: "2026-12-24",
  orderBy: "2026-12-21", suggested: 28, views: null,
  slow: false, lastSaleDays: 2, stockValueTzs: 2400,
} as const;
const payload = { today: "2026-12-21", defaultLead: 3, cover: 14, suppliers: [], rows: [row] };

it("whitelists staff fields and preserves manager values", async () => {
  rpc.mockResolvedValue({ data: payload, error: null });
  const staff = await getStockForecast("order_staff");
  expect(staff?.rows[0].pace).toBe(2);
  expect(staff?.rows[0]).not.toHaveProperty("stockValueTzs");
  expect(staff).not.toHaveProperty("suppliers");
  expect(await getStockForecast("manager")).toEqual(payload);
  expect(rpc).toHaveBeenCalledWith("jojo_stock_forecast");
});

it("distinguishes an empty catalogue from a failed request", async () => {
  rpc.mockResolvedValueOnce({ data: { ...payload, rows: [] } })
    .mockResolvedValueOnce({ error: { code: "42501" } })
    .mockRejectedValueOnce(new Error("offline"));
  expect((await getStockForecast("owner"))?.rows).toEqual([]);
  expect(await getStockForecast("owner")).toBeNull();
  expect(await getStockForecast("owner")).toBeNull();
});

it("rejects a partial forecast or an unsupported projection", () => {
  for (const invalid of [{ daysLeft: null }, { units: 4 }, { inStockDays: 6.99 }, { suggested: -1 }]) {
    expect(() => parseForecast({ ...payload, rows: [{ ...row, ...invalid }] }, false)).toThrow();
  }
});

it("sorts by order deadline first, keeps unavailable products and filters by SKU or name", () => {
  const rows = [row, { ...row, sku: "QA-02", orderBy: "2026-12-19" },
    { ...row, sku: "QA-03", available: 0, pace: null, suggested: null, orderBy: null },
    { ...row, lifecycle: "archived" as const }];
  expect(reorderRows(rows).map(x => x.sku)).toEqual(["QA-02", "QA-01", "QA-03"]);
  expect(reorderRows(rows, " qa-02 ")).toHaveLength(1);
  expect(reorderRows(rows, "LOCAL")).toHaveLength(3);
  expect(reorderRows(rows, "absent")).toEqual([]);
});

it("keeps the shop date and includes the year across New Year", () => {
  for (const locale of ["en", "sw"] as const) {
    expect(displayDate("2027-01-01", locale, payload.today)).toContain("2027");
    expect(displayDate("2026-12-24", locale, payload.today)).toContain("24");
  }
});
