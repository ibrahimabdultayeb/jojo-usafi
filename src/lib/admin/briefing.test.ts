import { describe, expect, it } from "vitest";
import { buildBriefing, briefingPeriod } from "./briefing";
import { addDays, coverageCell, type Entry } from "./progress/index";
import type { Locale } from "@/lib/i18n";

const monday = new Date("2027-03-07T21:01:00Z"); // Dar es Salaam, Monday 00:01
const tuesday = new Date("2027-03-09T09:00:00Z");
type Data = Parameters<typeof buildBriefing>[0];

function series(counts: (number | null)[], now = tuesday): Entry[] {
  const { start, monday } = briefingPeriod(now);
  return counts.map((value, i) => {
    const date = addDays(start, 7 * (i + 1 - counts.length));
    const cell = coverageCell({
      grain: monday ? "week" : "day", start: date, end: addDays(date, monday ? 7 : 1),
    }, "trading", { now: now.toISOString(), tradingSince: value === null ? null : "2026-01-01",
      webCountsFrom: null, trackingSince: null });
    return { cell, sample: value === null ? null : { kind: "count", value } };
  });
}

const actions = { new: 0, awaiting_confirmation: 0, failed: 0, confirmed: 0, preparing: 0, dispatched: 0, to_collect_today: 0 };
const item = {
  product_id: "p1", name: "Multix 5L", sku: "M/5", lifecycle: "active", available: 11,
  units: 16, inStockDays: 8, windowDays: 28, pace: 2, daysLeft: 5.5, outDays: null, views: null,
  leadDays: 4, runOut: "2027-03-14", orderBy: "2027-03-10", suggested: 25,
} as const;
const forecast = { today: "2027-03-09", rows: [item] };
function brief(locale: Locale, data: Partial<Data> = {}) {
  const result = buildBriefing({ now: tuesday, history: series([null]), actions, stock: { ...forecast, rows: [] }, queue: { count: 0 },
    role: "owner", locale, ...data });
  for (const line of result.lines) {
    expect(line.text).not.toMatch(/[{}]|undefined|NaN/);
    expect(line.text.replace(/(\d)\.(?=\d)/g, "$1")).toMatch(/^[^.]+\.$/);
    expect(line.href).toMatch(/^(\/admin\/|#overview-)/);
  }
  return result;
}

describe.each(["en", "sw"] as const)("morning briefing in %s", locale => {
  const sw = locale === "sw";
  const first = (data: Partial<Data>) => brief(locale, data).lines[0]?.text;
  const completed = (counts: number[], now = tuesday) => first({ history: series(counts, now), now });

  it("keeps a quiet queue distinct from failed reads and unavailable history", () => {
    expect(first({})).toMatch(sw ? /^Hali ni shwari/ : /^All quiet/);
    for (const data of [{ actions: null }, { stock: null }, { queue: null }, { history: null }, { history: [] }]) {
      expect(brief(locale, data)).toEqual({ incomplete: true, lines: [] });
    }
    const partial = brief(locale, { stock: null, queue: { count: 1 } });
    expect(partial.incomplete).toBe(true);
    expect(partial.lines.map(l => l.topic)).toEqual(["deliveries"]);
  });

  it("skips partial and untracked periods even if they carry a zero", () => {
    for (const state of ["untracked", "partial", "notTrading"] as const) {
      const history = series([100, 0]);
      history[1].cell.state = state;
      expect(brief(locale, { history }).lines.map(l => l.topic)).toEqual(["quiet"]);
    }
  });

  it("inflects zero, one and many completions without calling a tiny change a trend", () => {
    const end = sw ? ", lakini bado ni mapema kulinganisha." : ", but it’s too early to compare.";
    expect(completed([0])).toBe((sw ? "Jana hakuna agizo lililokamilika" : "Yesterday, no orders were completed") + end);
    expect(completed([1])).toBe((sw ? "Jana agizo 1 lilikamilika" : "Yesterday, 1 order was completed") + end);
    expect(completed([2, 5])).toBe((sw ? "Jana maagizo 5 yalikamilika" : "Yesterday, 5 orders were completed") + end);
    expect(completed([20, 26])).toBe(sw ? "Jana maagizo 26 yalikamilika." : "Yesterday, 26 orders were completed.");
  });

  it("uses the same weekday, filters small changes and links to the day", () => {
    const history = series([20, 20, 36]);
    const otherDay = series([200])[0];
    otherDay.cell.start = "2027-03-07";
    otherDay.cell.end = "2027-03-08";
    const [line] = brief(locale, { history: [...history, otherDay] }).lines;
    expect(line.href).toBe("/admin/orders?by=completed&from=2027-03-08&to=2027-03-08");
    expect(line.text).toContain(sw ? "zaidi ya 20 ya kawaida siku ya Jumatatu" : "more than the usual 20 for a Monday");
    expect(completed([36, 36, 20])).toContain(sw ? "chini ya 36 ya kawaida siku ya Jumatatu" : "fewer than the usual 36 for a Monday");
    expect(completed([20, 36])).toContain(sw ? "zaidi ya 20 ya siku kama hiyo" : "more than the 20 a week earlier");
    expect(completed([36, 20])).toContain(sw ? "chini ya 36 ya siku kama hiyo" : "fewer than the 36 a week earlier");
  });

  it("switches to the closed week on Monday, naming the actual baseline", () => {
    const week = (counts: number[]) => completed(counts, monday);
    expect(week([20, 20, 36])).toContain(sw ? "zaidi ya 20 ya kawaida kwa wiki" : "more than the usual 20 per week");
    expect(week([36, 36, 20])).toContain(sw ? "chini ya 36 ya kawaida kwa wiki" : "fewer than the usual 36 per week");
    expect(week([20, 36])).toContain(sw ? "zaidi ya 20 ya wiki iliyotangulia" : "more than the 20 the week before");
    expect(week([36, 20])).toContain(sw ? "chini ya 36 ya wiki iliyotangulia" : "fewer than the 36 the week before");
    expect(week([2, 5])).toMatch(sw ? /^Wiki iliyopita .*mapema/ : /^Last week, .*too early/);
    expect(brief(locale, { now: monday, history: series([1], monday) }).lines[0].href)
      .toBe("/admin/more/analytics/progress?week=2027-03-01");
    expect(week([2, 2, 2, 2, 9, 9, 9, 9])).toMatch(sw ? /wiki 4 .*36 .*zaidi ya 8/ : /4 full weeks.*36 .*more than the 8/);
    expect(week([9, 9, 9, 9, 2, 2, 2, 2])).toMatch(sw ? /wiki 4 .*8 .*chini ya 36/ : /4 full weeks.*8 .*fewer than the 36/);
  });

  it("uses the oldest waiting order, with whole minutes, hours or days", () => {
    const waiting = (minutes: number, count = 1) => first({ actions: { ...actions, new: count - 1, awaiting_confirmation: 1 },
      queue: { count: 0, oldest: new Date(tuesday.getTime() - minutes * 60000).toISOString() } });
    expect(waiting(0)).toBe(sw ? "Agizo 1 linasubiri kuthibitishwa." : "1 order is waiting for confirmation.");
    expect(waiting(0, 3)).toBe(sw ? "Maagizo 3 yanasubiri kuthibitishwa." : "3 orders are waiting for confirmation.");
    expect(waiting(1)).toContain(sw ? "Agizo 1 limesubiri kuthibitishwa kwa dakika 1" : "1 order has waited 1 minute");
    expect(waiting(5)).toContain(sw ? "dakika 5" : "5 minutes");
    expect(waiting(60)).toContain(sw ? "saa 1" : "1 hour ");
    expect(waiting(120, 3)).toMatch(sw ? /maagizo 3 .*limesubiri saa 2/ : /oldest of 3 orders .*waited 2 hours/);
    expect(waiting(1440)).toContain(sw ? "siku 1" : "1 day ");
    expect(waiting(2880)).toContain(sw ? "siku 2" : "2 days");
  });

  it("uses the S7 pace, run-out date and supplier deadline without rounding cover", () => {
    const line = brief(locale, { stock: forecast }).lines[0];
    expect(line.text).toMatch(sw ? /mauzo ya 2 .*14 .*kufikia 10 / : /sells 2 per day .*14 .*reorder by 10 /);
    expect(line.href).toBe("/admin/more/analytics/reorder" + (sw ? "?lang=sw" : ""));
    const staff = brief(locale, { role: "order_staff", stock: forecast }).lines[0];
    expect(staff.href).toBe(line.href);
    expect(staff.text).toContain("14 ");
    expect(staff.text).not.toMatch(/agiza tena|reorder|TZS/);
  });

  it("keeps unknown pace unknown and distinguishes today, overdue and no order due", () => {
    const stock = (overrides: Partial<NonNullable<Data["stock"]>["rows"][number]>) =>
      brief(locale, { stock: { ...forecast, rows: [{ ...item, ...overrides }] } }).lines[0];
    const unknown = { pace: null, daysLeft: null, orderBy: null, suggested: null, runOut: null };
    expect(stock(unknown).topic).toBe("quiet");
    expect(stock({ ...unknown, available: 0 }).text).toBe(sw ? "Multix 5L imeisha." : "Multix 5L is out of stock.");
    expect(stock({ daysLeft: 0.5, runOut: forecast.today, orderBy: "2027-03-05" }).text)
      .toContain(sw ? "kuisha leo — agiza tena sasa" : "run out today — reorder now");
    expect(stock({ orderBy: forecast.today }).text).toContain(sw ? "agiza tena leo" : "reorder today");
    expect(stock({ pace: 1.25 }).text).toContain("1.25");
    expect(stock({ suggested: 0 }).text).not.toMatch(/agiza tena|reorder/);
  });

  it("inflects deliveries and excludes zero counts", () => {
    expect(first({ queue: { count: 1 } })).toMatch(sw ? /^Agizo 1 lipo/ : /^1 delivery is/);
    expect(first({ queue: { count: 4 } })).toMatch(sw ? /^Maagizo 4 yapo/ : /^4 deliveries are/);
    expect(first({ actions: { ...actions, failed: 1 } })).toMatch(sw ? /^Agizo 1 halikufikishwa/ : /^1 failed delivery needs/);
    expect(first({ actions: { ...actions, failed: 4 } })).toMatch(sw ? /^Maagizo 4 hayakufikishwa/ : /^4 failed deliveries need/);
    expect(brief(locale).lines.map(l => l.topic)).toEqual(["quiet"]);
  });

  it("omits money for order staff even if the caller provides it", () => {
    const data = { queue: { count: 3 }, actions: { ...actions, to_collect_today: 86000 } };
    for (const role of ["owner", "manager"] as const) {
      expect(brief(locale, { ...data, role }).lines[1].text).toBe(sw
        ? "Kusanya TZS 86,000 kwa maagizo yaliyo njiani." : "Collect TZS 86,000 on orders out for delivery.");
    }
    const staff = brief(locale, { ...data, role: "order_staff" });
    expect(staff.lines.map(l => l.topic)).toEqual(["deliveries"]);
    expect(JSON.stringify(staff)).not.toMatch(/86,?000|TZS|unpaid|cash/);
  });

  it("limits six eligible sentences to five in priority order", () => {
    const data = { queue: { count: 6 }, stock: forecast, history: series([12]),
      actions: { ...actions, new: 1, failed: 2, to_collect_today: 86000 } };
    expect(brief(locale, data).lines.map(l => l.topic)).toEqual(["waiting", "progress", "stock", "failed", "deliveries"]);
    expect(brief(locale, data).lines[4].text).toBe(sw
      ? "Maagizo 6 yapo kwenye foleni ya leo na kiasi cha kukusanya ni TZS 86,000."
      : "6 deliveries are in today’s queue with TZS 86,000 to collect.");
    expect(brief(locale, { ...data, queue: { count: 1 } }).lines[4].text).toBe(sw
      ? "Agizo 1 lipo kwenye foleni ya leo na kiasi cha kukusanya ni TZS 86,000."
      : "1 delivery is in today’s queue with TZS 86,000 to collect.");
    expect(brief(locale, { ...data, role: "order_staff" }).lines[4].text).not.toContain("TZS");
  });
});
