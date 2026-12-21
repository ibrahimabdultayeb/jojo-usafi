import { goalValue } from "@/components/admin/progress/goals/format";
import { describe, expect, it } from "vitest";
import { addDays, daysBetween } from "./progress/index";
import { goalSchema, nextStart, reportSchema, suggest, thresholdPace, totalPace, weekdayPattern, type Goal } from "./goals-model";

const goal: Goal = { period: "month", metric: "completedOrders", target: 56, startsOn: "2027-02-01" };
const points = (start: string, n: number, value: number | null = 2) =>
  Array.from({ length: n }, (_, i) => ({ date: addDays(start, i), value }));

describe("S9 straight-line and weekday-weighted pace", () => {
  it("uses the elapsed part of today and the remaining whole dates in a short month", () => {
    expect(totalPace(goal, points(goal.startsOn, 14), "2027-02-14T12:00:00+03:00")).toMatchObject({
      expected: 27, actual: 28, remaining: 14, perDay: 2, status: "ahead", weighted: false,
    });
  });
  it("rounds the daily shortfall up and handles the last day without dividing by zero", () => {
    expect(totalPace(goal, points(goal.startsOn, 28, 1), "2027-02-28T18:00:00+03:00")).toMatchObject({
      expected: 56, remaining: 0, perDay: 28, status: "behind",
    });
    expect(totalPace(goal, points(goal.startsOn, 19, 1), "2027-02-19T18:00:00+03:00")?.perDay).toBe(5);
  });
  it("resets each calendar month in Tanzania including leap February and December", () => {
    expect(nextStart("2027-12-01","month")).toBe("2028-01-01");
    expect(totalPace({ ...goal, target: 58 }, points("2028-02-01", 29), "2028-02-28T21:15:00Z"))
      .toMatchObject({ actual: 58, expected: 56, status: "reached", remaining: 0, fraction: 1 });
  });
  it("uses Monday to Sunday and caps the bar at the target", () => {
    expect(totalPace({ ...goal, period: "week", target: 7 }, points("2027-02-08", 1, 8), "2027-02-08T12:00:00+03:00"))
      .toMatchObject({ status: "reached", perDay: 0, remaining: 6, fraction: 1 });
  });
  it("never substitutes zero for a missing, untracked or late-start day", () => {
    const asOf = "2027-02-03T20:00:00+03:00";
    expect(totalPace(goal, points("2027-02-02",2), asOf)).toBeNull();
    expect(totalPace(goal, points(goal.startsOn,3,null), asOf)).toBeNull();
    expect(totalPace(goal, points(goal.startsOn,3,0), asOf)?.actual).toBe(0);
  });
  it("needs four complete weeks, ignores an outlier and weights by the typical weekday", () => {
    const history = points("2027-01-04",28).map((p,i) => ({ ...p, value: i % 7 === 0 ? (i ? 6 : 240) : 1 }));
    const weekly = { ...goal, period: "week" as const, target: 12 };
    const today = points(goal.startsOn,1,3);
    const now = "2027-02-01T12:00:00+03:00";
    expect(totalPace(weekly, [...history,...today],now)).toMatchObject({ expected: 3, status: "onPace", weighted: true });
    expect(totalPace(weekly, [...history.slice(1),...today],now)).toMatchObject({ expected: 1, weighted: false });
    expect(weekdayPattern(points("2027-01-04",28,0),goal.startsOn)).toBeNull();
  });
  it("normalises the weekday weights over the actual dates of a 31-day month", () => {
    const history = points("2027-02-01",28).map((p,i) => ({ ...p, value: i % 7 === 0 ? 2 : 1 }));
    expect(totalPace({ ...goal, target: 360 }, [...history,...points("2027-03-01",1)],"2027-03-01T12:00:00+03:00"))
      .toMatchObject({ expected: 10, remaining: 30 });
    expect(daysBetween("2027-03-01","2027-03-31")).toHaveLength(31);
  });
});

it("keeps a measured sub-minute confirmation distinct from zero and no sample", () => {
  const sample = { kind: "medianTime" as const, minutes: 0.0004, n: 34 };
  const pace = thresholdPace({ ...goal, metric: "timeToConfirm" }, sample);
  expect(pace?.actual).toBe(sample.minutes);
  expect(goalValue("timeToConfirm", pace!.actual, "en")).toBe("<1 min");
  expect(goalValue("timeToConfirm", pace!.actual, "sw")).toBe("<1 dk");
  expect(goalValue("timeToConfirm", 0, "en")).toBe("0 min");
  expect(goalValue("conversion", 0.05, "sw")).toBe("<0.01%");
});

it("raises volume and percentage targets, caps rates and shortens confirmation time", () => {
  expect(suggest("completedOrders",41)).toBe(45);
  expect(suggest("timeToConfirm",40)).toBe(36);
  expect(suggest("productSales",1000000)).toBe(1100000);
  expect(suggest("conversion",0.025)).toBe(275);
  expect(suggest("firstTimeDelivery",0.96)).toBe(10000);
  expect(suggest("newBuyers",null)).toBeNull();
});
it("compares rates to the full target and treats a lower confirmation median as better", () => {
  const time = { ...goal, metric: "timeToConfirm" as const, target: 20 };
  expect(thresholdPace(time,{ kind: "medianTime", minutes: 15, n: 10 })?.status).toBe("ahead");
  expect(thresholdPace(time,{ kind: "medianTime", minutes: 40, n: 10 })).toMatchObject({ status: "behind", fraction: 0.5 });
  expect(thresholdPace(time,{ kind: "medianTime", minutes: null, n: 0 })).toBeNull();
  expect(thresholdPace({ ...goal, metric: "conversion", target: 750 },{ kind: "rate", hits: 3, total: 40 }))
    .toMatchObject({ actual: 750, expected: 750, status: "onPace" });
});
it("rejects impossible starts, counts, rates and contradictory summaries", () => {
  for (const change of [{ startsOn: "2027-02-02" }, { target: 0 }, { target: 3.5 }, { metric: "conversion", target: 10001 }])
    expect(goalSchema.safeParse({ ...goal, ...change }).success).toBe(false);
  expect(reportSchema.safeParse({ today: goal.startsOn, goals: [], months: [
    { start: goal.startsOn, visits: 3, converted: 4, confirmed: 0, confirm: null },
  ] }).success).toBe(false);
});
