import { expect, it } from "vitest";
import { coverage, drop, journeyHref, parseFilters, rate, salesFor } from "./journey";
import { parseOverviewRange } from "./dashboard-range";

const day = 86400000;
const meta = { tracking_since: "2026-12-16T09:00:00+03:00", retained_from: "2025-11-19T00:00:00Z", refreshed_at: "2026-12-19T12:00:00+03:00" };
const range = parseOverviewRange({ from:"2026-12-15", to:"2026-12-17" });
it("separates the hatched interval, including the partial EAT day, from recorded time", () => {
  expect(coverage(meta,range.query.from,range.query.to)).toMatchObject({
    spans:[day*1.375,day*1.625,0], state:"partial", observed:true,
  });
  expect(coverage(meta,"2026-12-12","2026-12-15").observed).toBe(false);
  expect(coverage({...meta,tracking_since:null},"2026-12-16","2026-12-18").observed).toBe(false);
  expect(coverage({...meta,tracking_since:"2024-01-01"},"2025-02-01","2025-03-01").state).toBe("expired");
  expect(coverage(meta,"2026-12-17","2026-12-18").state).toBe("covered");
});
it("distinguishes zero, missing denominator and a fractional rate", () => {
  expect([rate(0),rate(null),drop(1,3),drop(0,0)]).toEqual(["0%","—","33.3%","—"]);
});
it("only shapes money for finance staff even with an overbroad payload", () => {
  const period = { sessions:0, sessions_with_order:0, conversion:null, completed_orders:2, aov_tzs:8000 };
  expect(salesFor("order_staff",period)).toEqual({completed:2});
  for(const role of ["owner","manager"] as const) expect(salesFor(role,period).average).toBe(8000);
});
it("keeps date, language and valid filters in drilldowns", () => {
  const filters = parseFilters({device:"mobile",category:"laundry-care",source:"bogus",zone:["bad"]});
  expect(journeyHref(range,"sw",filters)).toBe("/admin/more/analytics/website-journey?from=2026-12-15&to=2026-12-17&lang=sw&device=mobile&category=laundry-care");
});
