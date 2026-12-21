import { describe, expect, it } from "vitest";
import { can } from "./permissions";
import { addDays } from "./progress/index";
import { hoursSchema, speedModel, speedVerdict, stages } from "./order-speed";

const hours = Array.from({ length: 7 }, (_, i) => i === 6 ? null : ["08:00", "18:00"]);
const settings = { tradingSince: "2027-01-04", now: "2027-03-01T10:00:00Z", trackingSince: null, webCountsFrom: null };
const selected = "2027-02-22";

function history(n = 10, last = 40, baseline = 50) {
  return { hours, tradingSince: settings.tradingSince, weeks: Array.from({ length: 8 }, (_, i) => ({
    start: addDays(selected, (i - 7) * 7), due: 3, hits: 2, pending: 0,
    stages: Object.fromEntries(stages.map(k => [k, {
      n, median: i === 7 ? last : baseline, p80: 100,
      four: i === 3 || i === 7 ? { n: n * 4, minutes: baseline } : null,
    }])),
  })) };
}

describe("opening hours", () => {
  it("allows overnight shifts, including into Monday, without overlap", () => {
    const accepts = (end: string) => hoursSchema.safeParse([...hours.slice(0, 6), ["21:00", end]]).success;
    expect(accepts("08:00")).toBe(true);
    for (const end of ["08:01", "21:00", "24:00", "10:60", "", "9:00"]) expect(accepts(end)).toBe(false);
    expect(hoursSchema.safeParse(Array(7).fill(null)).success).toBe(false);
    expect(hoursSchema.safeParse(hours.slice(0, 6)).success).toBe(false);
  });

  it("allows Owner and Manager to edit, without widening other permissions", () => {
    expect(can("owner", "settings.hours")).toBe(true);
    expect(can("manager", "settings.hours")).toBe(true);
    expect(can("manager", "settings.manage")).toBe(false);
    expect(can("order_staff", "settings.hours")).toBe(false);
  });
});

describe("weekly speed", () => {
  it("uses S1's sample, 20% and 10 minute rules", () => {
    const judge = (n: number, current: number, prior: number) =>
      speedVerdict(speedModel(history(n, current, prior), selected, settings), "confirm");
    expect(judge(10, 40, 50).verdict).toBe("better");
    expect(judge(10, 30, 39).verdict).toBe("same");
    expect(judge(10, 50, 60).verdict).toBe("same");
    expect(judge(10, 60, 50).verdict).toBe("worse");
    expect(judge(2, 10, 50).verdict).toBe("tooEarly");
    expect(judge(3, 10, 50)).toMatchObject({ against: "fourWeeks", verdict: "same" });
  });

  it("never judges an unfinished week", () => {
    const weeks = speedModel(history(), selected, { ...settings, now: "2027-02-24T00:00:00Z" });
    expect(speedVerdict(weeks, "prepare").verdict).toBeNull();
  });

  it("rejects stale, incomplete and impossible aggregates", () => {
    for (const change of [
      (h: ReturnType<typeof history>) => h.weeks.reverse(),
      (h: ReturnType<typeof history>) => h.weeks.pop(),
      (h: ReturnType<typeof history>) => h.tradingSince = "2027-01-05",
      (h: ReturnType<typeof history>) => h.weeks[1].hits = 4,
      (h: ReturnType<typeof history>) => h.weeks[0].stages.total.p80 = 10,
      (h: ReturnType<typeof history>) => h.weeks[7].stages.dispatch.four!.n++,
      (h: ReturnType<typeof history>) => h.weeks[5].stages.deliver.n = 0,
    ]) {
      const raw = history();
      change(raw);
      expect(() => speedModel(raw, selected, settings)).toThrow();
    }
  });
});
