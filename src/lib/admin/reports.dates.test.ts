import { expect, it, vi } from "vitest";
import { reportWindow } from "./reports";
import { getServerSupabase } from "@/lib/supabase/server";
import { formatPeriod } from "./format";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({getServerSupabase:vi.fn()}));

function aggregates(orders: number, completed: number, revenue: number, net: number, average: number | null) {
  const period = {sessions:0, sessions_with_order:0, conversion:null, completed_orders:completed, aov_tzs:average};
  const rpc = vi.fn(async (name: string, range: {p_from:string; p_to:string}) => {
    if (name === "jojo_dashboard_summary") return {data:{current:{
      orders, revenue_collected:revenue, product_sales:net,
    }}};
    if (name !== "jojo_analytics_overview") throw new Error(name);
    return {data:{from:range.p_from, to:range.p_to, time_zone:"Africa/Dar_es_Salaam",
      tracking_since:null, refreshed_at:range.p_to, retained_from:range.p_from, current:period, previous:period}};
  });
  vi.mocked(getServerSupabase).mockResolvedValue({rpc} as never);
  return rpc;
}

// Independent FINAL-QA-1 snapshot, before subsequent local order mutations.
it.each([
  [7, "2026-12-13", 41, 1, 18, 5167330, 4745130, 263618],
  [30, "2026-11-20", 116, 9, 81, 25476840, 24802640, 306205],
  [90, "2026-09-21", 261, 21, 208, 63497800, 62315600, 299594],
] as const)("uses the same EAT window and authoritative amounts for %i days",
  async (days, start, placed, cancelled, completed, collected, sales, average) => {
    expect(Math.round(sales / completed)).toBe(average);
    const rpc = aggregates(placed-cancelled, completed, collected, sales, average);
    const result = await reportWindow(new Date("2026-12-18T21:01:00Z"),days);
    expect(result).toEqual({orders:placed-cancelled,completed,revenueTzs:collected,productSalesTzs:sales,averageTzs:average});
    for (const name of ["jojo_dashboard_summary","jojo_analytics_overview"]) {
      expect(rpc).toHaveBeenCalledWith(name,expect.objectContaining({
        p_from:start+"T00:00:00+03:00",p_to:"2026-12-20T00:00:00+03:00",
      }));
    }
  });

it("collects prepayments now and recognises merchandise net of discount at completion",async()=>{
  aggregates(1,0,12000,0,null);
  expect(await reportWindow(new Date(),1)).toEqual({
    orders:1,completed:0,revenueTzs:12000,productSalesTzs:0,averageTzs:null,
  });
  const net = 10000-2000;
  aggregates(0,1,0,net,net);
  expect(await reportWindow(new Date(),1)).toEqual({
    orders:0,completed:1,revenueTzs:0,productSalesTzs:8000,averageTzs:8000,
  });
});

it("never turns an unavailable aggregate into a zero",async()=>{
  vi.mocked(getServerSupabase).mockRejectedValue(new Error("offline"));
  await expect(reportWindow(new Date(),7)).resolves.toBeNull();
});

it.each(["en","sw"] as const)("localises inclusive calendar labels in %s", locale=>{
  const text = formatPeriod("2026-12-13","2026-12-19",locale);
  expect(text).toContain("13");
  expect(text).toContain("19");
  expect(text).toContain(locale==="sw" ? "Des" : "Dec");
  expect(text).not.toContain("2026-12");
});

it("names both months of a Kiswahili range across months (ICU drops the first)",()=>{
  expect(formatPeriod("2026-09-28","2026-10-04","sw")).toBe("28 Sep – 4 Okt 2026");
  expect(formatPeriod("2026-10-19","2026-11-08","sw")).toBe("19 Okt – 8 Nov 2026");
  expect(formatPeriod("2026-12-28","2027-01-03","sw")).toBe("28 Des 2026 – 3 Jan 2027");
  expect(formatPeriod("2026-12-14","2026-12-20","sw")).toMatch(/^14\s–\s20 Des 2026$/u);
  expect(formatPeriod("2026-10-19","2026-11-08","en")).toMatch(/^19 Oct\s–\s8 Nov 2026$/u);
});
