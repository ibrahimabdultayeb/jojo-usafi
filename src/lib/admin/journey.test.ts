import { expect, it } from "vitest";
import { getDictionary } from "@/lib/i18n";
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

const hour = day / 24;
const at = (offset: number) => new Date(Date.parse("2026-12-17T00:00:00+03:00") + offset * hour).toISOString();
const windowAt = (start: number, end: number) => ({ starts_at: at(start), ends_at: at(end) });

it("reads a tagged-link filter only from the fixed list and keeps it in drilldowns", () => {
  const filters = parseFilters({ campaign: "wa-status", device: "mobile" });
  expect(filters.campaign).toBe("wa-status");
  expect(journeyHref(range, "en", filters)).toBe("/admin/more/analytics/website-journey?from=2026-12-15&to=2026-12-17&device=mobile&campaign=wa-status");
  for (const campaign of ["WA-STATUS", "whatsapp", "Asha 0712", ["wa-status"], ""]) {
    expect(parseFilters({ campaign } as never).campaign).toBeUndefined();
  }
});

it("marks only the excluded hour untracked, including either side of a comparison", () => {
  const data = { ...meta, exclusions: [windowAt(11, 12)] };
  const gap = coverage(data, at(11), at(12));
  expect(gap.observed).toBe(false);
  expect(getDictionary("en").journey[gap.state]).toBe("Not tracked");
  expect(getDictionary("sw").journey[gap.state]).toBe("Haikufuatiliwa");
  expect(coverage(data, at(10), at(11)).state).toBe("covered");
  expect(coverage(data, at(12), at(13)).state).toBe("covered");
  expect(coverage(data, at(10), at(13))).toMatchObject({
    state: "partial", observed: true, excludedMs: hour, spans: [0, 2 * hour, hour],
  });
});

it("unions overlapping and adjacent windows and clips them to observable time", () => {
  const data = { ...meta, tracking_since: at(10), refreshed_at: at(14),
    exclusions: [windowAt(12, 13), windowAt(9, 11), windowAt(10, 12), windowAt(13, 16)] };
  expect(coverage(data, at(8), at(17))).toMatchObject({
    state: "missing", observed: false, excludedMs: 4 * hour, spans: [6 * hour, 0, 3 * hour],
  });
  expect(coverage({ ...data, exclusions: [windowAt(9, 11), windowAt(13, 16)] }, at(8), at(17)))
    .toMatchObject({ state: "partial", observed: true, excludedMs: 2 * hour, spans: [3 * hour, 2 * hour, 4 * hour] });
  expect(coverage({ ...data, retained_from: at(12) }, at(9), at(11)).state).toBe("expired");
});

it("keeps a tracked week with up to three excluded hours eligible and flags longer gaps", () => {
  const week = { ...meta, tracking_since: at(-72), refreshed_at: at(96) };
  const check = (end: number) => coverage({ ...week, exclusions: [windowAt(8, 10), windowAt(9, end)] }, at(-72), at(96));
  expect(check(11)).toMatchObject({ state: "covered", excludedMs: 3 * hour, spans: [0, 165 * hour, 3 * hour] });
  expect(check(11.5).state).toBe("partial");
  expect(coverage({ ...week, exclusions: [windowAt(-72, 96)] }, at(-72), at(96)).observed).toBe(false);
});
