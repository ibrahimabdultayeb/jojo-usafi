import { describe, expect, it } from "vitest";
import { boundsFor, keyDays, shiftDays, snapDay, tickIndices, toDates } from "./range";
import { chartPeriod, pairedSeries } from "./period";

describe("shop dates", () => {
  const dates = ["2024-02-28", "2024-02-29", "2024-03-01"];
  const rows = dates.map((day, orders) => ({ day, orders, revenue: 1000 }));
  const range = { start: dates[0], days: 3 };
  it("aligns by shop calendar and strips financial fields for order staff", () => {
    const period = chartPeriod([...rows].reverse(), range, "order_staff");
    expect(period?.dates).toEqual(dates);
    expect(period?.series).toEqual([{ metric: "orders", values: [0, 1, 2], total: 3, best: 2 }]);
    expect(pairedSeries({ current: period, previous: period, metric: "orders" })?.prior).toBeNull();
    expect(pairedSeries({ current: period, metric: "profit" })).toBeNull();
  });
  it("rejects failed, incomplete and duplicate rows", () => {
    for (const data of [null, [], rows.slice(1), [rows[0], rows[0], rows[2]]]) {
      expect(chartPeriod(data, range, "owner")).toBeNull();
    }
  });
  it("keeps the inclusive last date and rejects stale history", () => {
    const value = { start: dates[1], end: dates[1] };
    expect(boundsFor(dates, value)).toEqual([1, 2]);
    expect(toDates(dates, [1, 2])).toEqual(value);
    expect(boundsFor(dates.slice(2), value)).toBeNull();
    expect(boundsFor(dates, { start: dates[1], end: dates[0] })).toBeNull();
  });
});

describe("ruler, bars and point selection", () => {
  it("snaps the nearest whole day symmetrically from the drag origin", () => {
    expect(shiftDays([3, 5], "move", -.5, 7)).toEqual([2, 4]);
    expect(shiftDays([3, 5], "end", .5, 7)).toEqual([3, 6]);
    expect(shiftDays([3, 5], "start", -.49, 7)).toEqual([3, 5]);
  });
  it("uses slots for bars, nearest points for a mini, and clamps outside touches", () => {
    expect([-.1, 0, .24, .25, .99, 1.1].map(x => snapDay(x, 4))).toEqual([0, 0, 0, 1, 3, 3]);
    expect(snapDay(.24, 4, true)).toBe(1);
    expect(snapDay(.99, 1, true)).toBe(0);
    expect(tickIndices(50, 3)).toEqual([0, 25, 49]);
    expect(tickIndices(1, 4)).toEqual([0]);
  });
  it("supports four arrows, Shift weeks and passes other keys through", () => {
    expect(["Left", "Right", "Up", "Down"].map(d => keyDays("Arrow" + d, false, 30))).toEqual([-1, 1, 1, -1]);
    expect(keyDays("ArrowLeft", true, 30)).toBe(-7);
    expect(keyDays("ArrowUp", true, 30)).toBe(7);
    expect(keyDays("Tab", false, 30)).toBeNull();
  });
  it("Home and End meet but never cross, and move preserves duration", () => {
    const left = keyDays("Home", false, 10)!;
    const right = keyDays("End", true, 10)!;
    expect(shiftDays([3, 7], "start", right, 10)).toEqual([6, 7]);
    expect(shiftDays([3, 7], "end", left, 10)).toEqual([3, 4]);
    expect(shiftDays([3, 7], "move", left, 10)).toEqual([0, 4]);
    expect(shiftDays([3, 7], "move", right, 10)).toEqual([6, 10]);
    expect(shiftDays([0, 1], "move", 7, 1)).toEqual([0, 1]);
  });
});
