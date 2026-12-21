import { beforeEach, expect, it, vi } from "vitest";
import { getServerSupabase } from "@/lib/supabase/server";
import { getProgressDays, getProgressWeeks } from "./progress";
import { addDays, judgeDay, judgeWeek } from "./progress/index";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
const rpc = vi.fn();
beforeEach(() => {
  rpc.mockReset();
  vi.mocked(getServerSupabase).mockResolvedValue({ rpc } as never);
});

const settings = {
  now: "2027-02-15T12:00:00+03:00", tradingSince: "2027-01-01",
  trackingSince: "2027-01-01T12:00:00+03:00", webCountsFrom: "2027-01-04",
  retainedFrom: "2026-01-15T12:00:00+03:00", exclusions: [],
};
function fixture(start: string, size = 7) {
  const state = start === "2027-02-15" ? "partial" : "covered";
  return {
    start, end: addDays(start, size), settings, hasDemoOrders: false,
    tradingCoverage: state, webCoverage: state,
    web: { visits: 0, converted: 0, viewers: 0, adds: 0, checkouts: 0, finished: 0, searches: 0, misses: 0, days: [] },
    trading: { placed: 23, completed: 20, cancelled: 2, newBuyers: 15, confirmed: 20, confirmMinutes: 25,
      timed: 20, deliveryMinutes: 100, dispatched: 21, firstTime: 18, issues: 1, stockOutDays: 3, fourWeeks: null },
  };
}
const first = fixture("2027-02-08"), current = fixture("2027-02-15");
const metric = { kind: "count", better: "higher" } as const;
function reply(data: unknown) { rpc.mockResolvedValueOnce({ data, error: null }); }

it("feeds weekly counts, rates and times to S1 and keeps money absent", async () => {
  reply([first, current]);
  const rows = await getProgressWeeks(2);
  expect(rpc).toHaveBeenCalledWith("jojo_progress_weeks", { p_weeks: 2 });
  expect(rows?.[0]).not.toHaveProperty("money");
  expect(rows?.[0].ordersPlaced.sample).toEqual({ kind: "count", value: 21 });
  expect(rows?.[0].returningShare.sample).toEqual({ kind: "rate", hits: 5, total: 20 });
  expect(rows?.[0].timeToConfirm.sample).toEqual({ kind: "medianTime", minutes: 25, n: 20 });
  const visits = rows!.map(r => r.visits);
  expect(judgeWeek(metric, visits, { at: first.start })).toMatchObject({ shown: 0, state: "covered" });
  expect(judgeWeek(metric, visits)).toMatchObject({ state: "partial", headline: { verdict: null } });
});

it("keeps null distinct from zero before clean counting, without settings and during exclusions", async () => {
  const before = { ...settings, webCountsFrom: current.start };
  const erased = { ...settings, exclusions: [
    { startsAt: "2027-02-08T00:00:00+03:00", endsAt: "2027-02-15T00:00:00+03:00" },
  ] };
  for (const config of [before, erased, { ...settings, webCountsFrom: null }, { ...settings, trackingSince: null }]) {
    const unavailable = { webCoverage: "untracked", web: null };
    reply([{ ...first, ...unavailable, settings: config },
      { ...current, ...(!config.webCountsFrom || !config.trackingSince ? unavailable : {}), settings: { ...config, exclusions: [] } }]);
    const rows = await getProgressWeeks(2);
    expect(rows?.[0].conversion).toMatchObject({ sample: null, cell: { state: "untracked" } });
    expect(judgeWeek(metric, rows!.map(r => r.visits), { at: first.start })).toMatchObject({
      shown: null, headline: { verdict: null },
    });
    expect(rows?.[0].completedOrders.sample).toMatchObject({ value: 20 });
  }
});

it("flags a possible gap on a zero day with orders or a busy same-weekday history", async () => {
  const days = Array.from({ length: 23 }, (_, i) => {
    const day = addDays(current.start, i - 22);
    const raw = fixture(day, 1);
    const visits = i === 0 || i === 7 ? 24 : 0;
    const evidence = { day, visits, storefrontOrders: i === 20 ? 1 : 0 };
    return { ...raw, web: { ...raw.web, visits, days: i === 22 ? [] : [evidence] } };
  });
  reply(days);
  const rows = await getProgressDays(23);
  expect(rpc).toHaveBeenCalledWith("jojo_progress_days", { p_days: 23 });
  expect(rows?.[20].coverage.web.state).toBe("possibleGap");
  expect(judgeDay(metric, rows!.map(r => r.visits), { at: days[21].start })).toMatchObject({
    shown: 0, state: "possibleGap", headline: { verdict: null },
  });
});

it("withholds profit below 80% and preserves a genuine loss", async () => {
  const money = { productSales: 40000, revenue: 44000, payments: 20, averageOrder: 2000 };
  reply([{ ...first, money: { ...money, costCoverage: 0.79, grossProfit: null } },
    { ...current, money: { ...money, costCoverage: 0.8, grossProfit: -1500 } }]);
  const rows = await getProgressWeeks(2);
  expect(rows?.[0].money?.grossProfit).toBeNull();
  expect(rows?.[1].money?.grossProfit?.sample).toEqual({ kind: "moneyTotal", n: 20, tzs: -1500 });
});

it("returns unavailable for failed requests, wrong ranges, missing or inconsistent data", async () => {
  expect(await getProgressDays(0)).toBeNull();
  expect(await getProgressWeeks(105)).toBeNull();
  expect(rpc).not.toHaveBeenCalled();
  vi.mocked(getServerSupabase).mockRejectedValueOnce(new Error("signed out"));
  rpc.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ error: { code: "42501" } });
  for (let i = 0; i < 3; i++) expect(await getProgressDays()).toBeNull();
  for (const bad of [[], [first], [current, first], [first, first], [first, { ...current, web: null }],
    [{ ...first, webCoverage: "untracked" }, current],
    [{ ...first, settings: { ...settings, webCountsFrom: null } }, current],
    [first, { ...current, trading: { ...current.trading, cancelled: 25 } }]]) {
    reply(bad);
    expect(await getProgressWeeks(2)).toBeNull();
  }
});
