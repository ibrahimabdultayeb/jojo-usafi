import { describe, expect, it } from "vitest";
import {
  addDays, dayOf, isShopDate, shopDateOf, toInstant, weekday, weekOf, weeksBetween, weekStart,
} from "./calendar";
import {
  coverageCell, coverageReason, dayCells, isPossibleGapDay, shownValue, stateLabelKey, weekCells,
  type CoverageCell, type ProgressSettings,
} from "./coverage";
import { easterSunday, holidaysIn, holidaysInYear, type MoonHoliday } from "./holidays";

/*
 * Analytics plan §3.1 (periods and coverage), §3.4 (holidays) and decision D9
 * (weeks start on Monday, Dar es Salaam time).
 */

/** The plan's own timeline: tracking began Sat 19 Dec, clean counting and trading from Mon 28 Dec. */
const plan: ProgressSettings = {
  now: "2027-01-11T08:00:00+03:00",
  trackingSince: "2026-12-19T09:00:00+03:00",
  retainedFrom: "2025-12-19T00:00:00+03:00",
  webCountsFrom: "2026-12-28",
  tradingSince: "2026-12-28",
};
const row = (c: CoverageCell) => [c.start, c.state, c.why, c.date];

describe("calendar (D9): Monday weeks in Dar es Salaam time", () => {
  it("weeks start on Monday", () => {
    expect(weekStart("2026-12-20")).toBe("2026-12-14"); // Sunday belongs to the week before
    expect(weekStart("2026-12-21")).toBe("2026-12-21"); // Monday starts its own week
    expect(weekday("2026-12-21")).toBe(0);
    expect(weekOf("2026-12-24")).toEqual({ grain: "week", start: "2026-12-21", end: "2026-12-28" });
    expect(dayOf("2026-12-31")).toEqual({ grain: "day", start: "2026-12-31", end: "2027-01-01" });
  });

  it("days and weeks turn over at midnight EAT, not UTC", () => {
    // Sunday 23:59 EAT is still last week; Monday 00:30 EAT (21:30 UTC Sunday) is the new week.
    expect(weekStart(shopDateOf("2026-12-20T20:59:00Z"))).toBe("2026-12-14");
    expect(weekStart(shopDateOf("2026-12-20T21:30:00Z"))).toBe("2026-12-21");
    expect(toInstant("2026-12-28")).toBe(Date.parse("2026-12-27T21:00:00Z"));
    expect(toInstant("2026-12-28T10:00:00+03:00")).toBe(Date.parse("2026-12-28T07:00:00Z"));
  });

  it("lists every week touching a range, across the new year", () => {
    expect(weeksBetween("2026-12-19", "2027-01-04").map(w => w.start))
      .toEqual(["2026-12-14", "2026-12-21", "2026-12-28", "2027-01-04"]);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect([isShopDate("2027-02-29"), isShopDate("2028-02-29")]).toEqual([false, true]);
    expect([isShopDate("2026-13-45"), isShopDate("2026-12-1"), isShopDate("")]).toEqual([false, false, false]);
  });
});

describe("holidays (§3.4): Tanzanian public holidays, with Christmas and New Year notes", () => {
  it("calculates Easter exactly, for Good Friday and Easter Monday", () => {
    expect(["2024", "2025", "2026", "2027"].map(y => easterSunday(Number(y))))
      .toEqual(["2024-03-31", "2025-04-20", "2026-04-05", "2027-03-28"]);
    expect(holidaysIn("2027-03-22", "2027-03-29").map(h => [h.date, h.id])).toEqual([["2027-03-26", "goodFriday"]]);
    expect(holidaysIn("2027-03-29", "2027-04-05").map(h => [h.date, h.id])).toEqual([["2027-03-29", "easterMonday"]]);
  });

  it("lists the 11 fixed-date holidays plus Good Friday and Easter Monday each year", () => {
    expect(holidaysInYear(2027).map(h => h.id)).toEqual([
      "newYear", "zanzibarRevolution", "goodFriday", "easterMonday", "karume", "union", "workers",
      "sabaSaba", "naneNane", "nyerere", "independence", "christmas", "boxingDay",
    ]);
  });

  it("gives Christmas week a Christmas note and New Year week a New Year note", () => {
    expect(holidaysIn("2026-12-21", "2026-12-28").map(h => [h.id, h.note]))
      .toEqual([["christmas", "christmas"], ["boxingDay", "christmas"]]);
    expect(holidaysIn("2026-12-28", "2027-01-04").map(h => [h.id, h.note])).toEqual([["newYear", "newYear"]]);
    expect(holidaysIn("2027-01-11", "2027-01-18").map(h => [h.id, h.note])).toEqual([["zanzibarRevolution", "holiday"]]);
    expect(holidaysIn("2027-02-01", "2027-02-08")).toEqual([]);
  });

  it("uses an Eid or Maulid date only once it is confirmed", () => {
    expect(holidaysIn("2027-03-08", "2027-03-15")).toEqual([]); // expected Eid al-Fitr, not yet confirmed
    const confirmed: MoonHoliday[] = [{ date: "2027-03-10", id: "eidAlFitr", confirmed: true }];
    expect(holidaysIn("2027-03-08", "2027-03-15", confirmed)).toEqual([{ date: "2027-03-10", id: "eidAlFitr", note: "holiday" }]);
  });
});

describe("coverage cells per week (§3.1)", () => {
  it("follows the plan's timeline for website weeks", () => {
    expect(weekCells("2026-12-07", "2027-01-11", "web", plan).map(row)).toEqual([
      ["2026-12-07", "untracked", "beforeTracking", "2026-12-19"],
      ["2026-12-14", "beforeClean", "beforeClean", "2026-12-28"], // tracking began Sat 19 Dec, before clean counting
      ["2026-12-21", "beforeClean", "beforeClean", "2026-12-28"],
      ["2026-12-28", "covered", "whole", null],
      ["2027-01-04", "covered", "whole", null],
      ["2027-01-11", "partial", "inProgress", null], // this week is not over yet
    ]);
  });

  it("follows the plan's timeline for order weeks: not trading yet, then covered", () => {
    expect(weekCells("2026-12-14", "2027-01-11", "trading", plan).map(row)).toEqual([
      ["2026-12-14", "notTrading", "beforeTrading", "2026-12-28"],
      ["2026-12-21", "notTrading", "beforeTrading", "2026-12-28"],
      ["2026-12-28", "covered", "whole", null],
      ["2027-01-04", "covered", "whole", null],
      ["2027-01-11", "partial", "inProgress", null],
    ]);
  });

  it("marks a week partial when trading starts mid-week, in EAT", () => {
    expect(row(weekCells("2026-12-28", "2026-12-28", "trading", { ...plan, tradingSince: "2026-12-30" })[0]))
      .toEqual(["2026-12-28", "partial", "started", "2026-12-30"]);
    // 23:30 EAT on Sunday 27 Dec is still Sunday in Dar es Salaam.
    const late = { ...plan, tradingSince: "2026-12-27T20:30:00Z" };
    expect(row(coverageCell(weekOf("2026-12-21"), "trading", late))).toEqual(["2026-12-21", "partial", "started", "2026-12-27"]);
    expect(coverageCell(weekOf("2026-12-28"), "trading", late).state).toBe("covered");
  });

  it("takes 'not trading yet' and 'before clean counting' from the settings passed in", () => {
    expect(row(coverageCell(weekOf("2027-01-04"), "trading", { ...plan, tradingSince: null })))
      .toEqual(["2027-01-04", "notTrading", "noTrading", null]);
    expect(row(coverageCell(weekOf("2027-01-04"), "web", { ...plan, webCountsFrom: null })))
      .toEqual(["2027-01-04", "beforeClean", "beforeClean", null]);
    expect(row(coverageCell(weekOf("2027-01-04"), "web", { ...plan, trackingSince: null })))
      .toEqual(["2027-01-04", "untracked", "noTracking", null]);
  });

  it("never reports a week that has not started as anything but not tracked", () => {
    for (const family of ["web", "trading"] as const) {
      expect(coverageCell(weekOf("2027-01-18"), family, plan)).toMatchObject({ state: "untracked", why: "future" });
    }
  });

  it("marks weeks older than the 13-month retention as expired, and the boundary week partial", () => {
    const old: ProgressSettings = {
      now: "2027-01-11T08:00:00+03:00", trackingSince: "2025-01-01T00:00:00+03:00",
      retainedFrom: "2026-01-07T00:00:00+03:00", webCountsFrom: "2025-01-06", tradingSince: null,
    };
    expect(weekCells("2025-12-29", "2026-01-12", "web", old).map(row)).toEqual([
      ["2025-12-29", "expired", "expired", "2026-01-07"],
      ["2026-01-05", "partial", "retention", "2026-01-07"],
      ["2026-01-12", "covered", "whole", null],
    ]);
  });
});

describe("test windows (DQ3): not tracked, never zero", () => {
  const later = { ...plan, now: "2027-02-01T00:00:00+03:00" };
  const window = (from: string, to: string) => ({ startsAt: `${from}+03:00`, endsAt: `${to}+03:00` });
  const week = (exclusions: ProgressSettings["exclusions"]) => coverageCell(weekOf("2027-01-04"), "web", { ...later, exclusions });

  it("windows of 3 hours or less only add a footnote", () => {
    expect(week([window("2027-01-05T10:00:00", "2027-01-05T12:00:00")])).toMatchObject({ state: "covered", excludedMinutes: 120 });
    expect(week([window("2027-01-05T10:00:00", "2027-01-05T13:00:00")])).toMatchObject({ state: "covered", excludedMinutes: 180 });
  });

  it("more than 3 hours in the week makes it partial (overlaps counted once)", () => {
    const cell = week([window("2027-01-05T10:00:00", "2027-01-05T13:00:00"), window("2027-01-05T12:00:00", "2027-01-05T14:00:00")]);
    expect(cell).toMatchObject({ state: "partial", why: "excluded", excludedMinutes: 240 });
    expect(coverageReason(cell)).toEqual({ reason: "partialExcluded", values: { duration: 240 } });
  });

  it("a week wholly inside a window is not tracked, and its zero is never shown", () => {
    const cell = week([window("2027-01-03T00:00:00", "2027-01-12T00:00:00")]);
    expect(cell).toMatchObject({ state: "untracked", why: "excluded" });
    expect(shownValue(cell, 0)).toBeNull();
  });

  it("works per day too, and ignores windows outside the period", () => {
    const s = { ...later, exclusions: [window("2027-01-05T00:00:00", "2027-01-06T00:00:00"), window("2026-11-01T00:00:00", "2026-11-02T00:00:00")] };
    expect(dayCells("2027-01-04", "2027-01-06", "web", s).map(c => c.state)).toEqual(["covered", "untracked", "covered"]);
    expect(coverageCell(weekOf("2027-01-04"), "web", s)).toMatchObject({ state: "partial", excludedMinutes: 1440 });
    expect(coverageCell(weekOf("2026-12-28"), "web", s)).toMatchObject({ state: "covered", excludedMinutes: 0 });
  });

  it("does not touch order weeks: test windows are a website matter", () => {
    expect(coverageCell(weekOf("2027-01-04"), "trading", { ...later, exclusions: [window("2027-01-03T00:00:00", "2027-01-12T00:00:00")] }).state)
      .toBe("covered");
  });
});

describe("possible tracking gaps (§3.1)", () => {
  it("flags zero visits on a day with storefront orders, or when a typical same weekday has 20 or more", () => {
    expect(isPossibleGapDay({ visits: 0, storefrontOrders: 2, typicalVisits: 5 })).toBe(true);
    expect(isPossibleGapDay({ visits: 0, storefrontOrders: 0, typicalVisits: 25 })).toBe(true);
    expect(isPossibleGapDay({ visits: 0, storefrontOrders: 0, typicalVisits: 12 })).toBe(false);
    expect(isPossibleGapDay({ visits: 0, storefrontOrders: 0, typicalVisits: null })).toBe(false);
    expect(isPossibleGapDay({ visits: 3, storefrontOrders: 4, typicalVisits: 30 })).toBe(false);
  });

  it("withholds the verdict until the Lead confirms the day", () => {
    const flagged = { ...plan, possibleGapDays: ["2027-01-06"] };
    expect(row(coverageCell(weekOf("2027-01-04"), "web", flagged))).toEqual(["2027-01-04", "possibleGap", "gap", "2027-01-06"]);
    expect(dayCells("2027-01-05", "2027-01-07", "web", flagged).map(c => c.state)).toEqual(["covered", "possibleGap", "covered"]);
    expect(coverageCell(weekOf("2027-01-04"), "web", { ...flagged, confirmedDays: ["2027-01-06"] }).state).toBe("covered");
  });
});

describe("coverage cells per day", () => {
  it("covers finished days and marks today in progress, in EAT", () => {
    expect(dayCells("2027-01-10", "2027-01-11", "trading", plan).map(row)).toEqual([
      ["2027-01-10", "covered", "whole", null],
      ["2027-01-11", "partial", "inProgress", null],
    ]);
    expect(stateLabelKey(dayCells("2027-01-11", "2027-01-11", "trading", plan)[0])).toBe("partialDay");
    expect(stateLabelKey(weekCells("2027-01-11", "2027-01-11", "trading", plan)[0])).toBe("partial");
  });
});

describe("an untracked period NEVER becomes zero", () => {
  const cell = (start: string, family: "web" | "trading" = "web") => coverageCell(weekOf(start), family, plan);

  it("shows no number (a gap, not 0) for not tracked, not trading yet and expired periods", () => {
    expect(shownValue(cell("2026-12-07"), 0)).toBeNull(); // before tracking
    expect(shownValue(cell("2026-12-21", "trading"), 0)).toBeNull(); // not trading yet
    expect(shownValue({ ...cell("2027-01-04"), state: "expired" }, 0)).toBeNull();
    expect(shownValue(cell("2027-01-18"), 0)).toBeNull(); // not started
  });

  it("keeps a real zero in a covered week, and the number in partial or greyed weeks", () => {
    expect(shownValue(cell("2027-01-04"), 0)).toBe(0);
    expect(shownValue(cell("2027-01-11"), 12)).toBe(12); // partial: number + "partial week"
    expect(shownValue(cell("2026-12-21"), 40)).toBe(40); // before clean counting: greyed number
  });

  it("gives every uncovered state a reason instead of a verdict", () => {
    expect(coverageReason(cell("2026-12-07"))).toEqual({ reason: "notTracked", values: { date: "2026-12-19" } });
    expect(coverageReason(cell("2026-12-21"))).toEqual({ reason: "beforeClean", values: {} });
    expect(coverageReason(cell("2026-12-21", "trading"))).toEqual({ reason: "notTrading", values: { date: "2026-12-28" } });
    expect(coverageReason(cell("2027-01-11"))).toEqual({ reason: "inProgress", values: {} });
    expect(coverageReason(cell("2027-01-18"))).toEqual({ reason: "notStarted", values: {} });
    expect(coverageReason(cell("2027-01-04"))).toBeNull();
  });
});
