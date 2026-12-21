import { beforeEach, expect, it, vi } from "vitest";
import { getServerSupabase } from "@/lib/supabase/server";
import { getStockForecast, parseForecast } from "./stock-forecast";
import { reorderRows } from "@/components/admin/reorder/model";
import { displayDate, forecastFigures } from "./forecast-display";
import { forecastLoader } from "./forecast-page";
import { stockWatch } from "./dashboard-operations";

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

it("uses unrounded S7 cover for active, sold, known stock and puts sellouts last", () => {
  const watched = stockWatch([
    { ...row, available: 0, daysLeft: 0, windowDays: 90 },
    { ...row, available: null }, { ...row, units: 0 }, { ...row, lifecycle: "hidden" },
    { ...row, daysLeft: null }, { ...row, daysLeft: 7 }, { ...row, daysLeft: 6.999 }, row,
  ]);
  expect(watched.map(r => r.daysLeft)).toEqual([3, 6.999, 0]);
  expect(forecastFigures(watched[1], payload.today, "en").days).toBe(7);
});

it("shows identical pace and suggestions for the eight-day and fallback stockouts", () => {
  for (const locale of ["en", "sw"] as const) {
    for (const long of [false, true]) {
      const sold = { ...row, available: 0, daysLeft: 0, suggested: 34, runOut: payload.today,
        units: long ? 20 : 16, inStockDays: long ? 10 : 8, orderBy: "2026-12-18" };
      expect(forecastFigures({ ...sold, windowDays: long ? 90 : 28 }, payload.today, locale))
        .toMatchObject({ pace: "2", days: 0, suggested: "+34", orderBy: locale === "sw" ? "Sasa" : "Now", long });
    }
    expect(forecastFigures({ ...row, pace: null, daysLeft: null, runOut: null, orderBy: null, suggested: null },
      payload.today, locale)).toMatchObject({ pace: "—", orderBy: "—", runsOut: "—", days: null, suggested: "—" });
  }
});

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

const request: import("@/components/admin/toolbar/model").PageRequest = { q:"  qa ", selected:{ urgency:["now"], filter:["slow"] }, sort:"priority",
  per:10, page:1, view:"list" };
const paged = { ...payload, page:1, total:1, counts:{out:0,now:1,soon:0,stocked:0}, columns:{},
  slowCount:0, slowValue:null };

it("limits the server response to order staff fields even if the database sends a privileged board", async () => {
  rpc.mockResolvedValue({ data:{ ...paged, rows:[], columns:{ out:[], now:[row], soon:[], stocked:[] } } });
  const result = await forecastLoader(false)({ ...request, view:"board" });
  expect(rpc).toHaveBeenCalledWith("jojo_stock_forecast_page",expect.objectContaining({
    p_q:"qa", p_stages:["now"], p_sort:"priority", p_per:10, p_view:"board", p_slow:false,
  }));
  expect(result.columns.now.rows[0].sku).toBe(row.sku);
  expect(result.columns.now.rows[0]).not.toHaveProperty("stockValueTzs");
  expect(result).not.toHaveProperty("suppliers");
  expect(result).not.toHaveProperty("slowValue");
});

it("never turns incomplete pages, missing columns or failed requests into empty stock", async () => {
  const load = forecastLoader(true);
  rpc.mockResolvedValueOnce({ data:{ ...paged, rows:[] } })
    .mockResolvedValueOnce({ data:{ ...paged, rows:[], columns:{ now:[row] } } })
    .mockResolvedValueOnce({ error:new Error("offline") });
  await expect(load(request)).rejects.toThrow();
  await expect(load({ ...request, view:"board" })).rejects.toThrow();
  await expect(load(request)).rejects.toThrow("offline");
});
