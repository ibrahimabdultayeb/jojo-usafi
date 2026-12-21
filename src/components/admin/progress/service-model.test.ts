import { describe, expect, it } from "vitest";
import type { ProgressRow } from "@/lib/admin/progress";
import { deliveryWeek, REASONS, type DeliveryWeek, type ReasonCode } from "@/lib/admin/delivery";
import { addDays, type CoverageState } from "@/lib/admin/progress/index";
import { en } from "@/lib/i18n/dictionaries/en";
import { sw } from "@/lib/i18n/dictionaries/sw";
import { attemptsCaption, failedCaption, retriesLine, sentLine } from "./format";
import type { Scorecard } from "./scorecard-model";
import { buildService } from "./service-model";

/*
 * Slice S12 (analytics plan F10): delivery success by zone and reason, with the
 * plan's small-number honesty. The database withholds a zone's rate under 20
 * orders sent; the model must then show counts only and never a verdict.
 */

const MONDAY = "2026-11-02";
const NOW = "2026-12-21T10:00:00+03:00";
const ZONE = { a: "00000000-0000-4000-8000-00000000000a", b: "00000000-0000-4000-8000-00000000000b" };
type Z = { id?: string | null; sent: number; firstTime: number; failed?: Partial<Record<ReasonCode, number>>;
  retries?: number; notReturned?: number; trips?: number; tripMinutes?: number };

/** A delivery week exactly as the database may return it (checked by the real schema). */
function week(start: string, zones: Z[]): DeliveryWeek {
  const rows = zones.map(z => {
    const failed = Object.values(z.failed ?? {}).reduce((a, b) => a + b, 0);
    const id = z.id === undefined ? ZONE.a : z.id;
    return {
      id, name: id === null ? null : "Zone " + id.slice(-1), sent: z.sent, firstTime: z.firstTime,
      rate: z.sent >= 20 ? Number((z.firstTime / z.sent).toFixed(6)) : null,
      attempts: z.sent + (z.retries ?? 0), retries: z.retries ?? 0, failed, notReturned: z.notReturned ?? 0,
      trips: z.trips ?? 0, tripMinutes: z.trips ? z.tripMinutes ?? 40 : null, reasons: z.failed ?? {},
    };
  });
  const total = (key: "sent" | "firstTime" | "attempts" | "retries" | "failed" | "notReturned") => rows.reduce((a, z) => a + z[key], 0);
  return deliveryWeek.parse({
    start, end: addDays(start, 7),
    sent: total("sent"), firstTime: total("firstTime"), attempts: total("attempts"), retries: total("retries"),
    failed: total("failed"), notReturned: total("notReturned"),
    reasons: REASONS.map(reason => ({
      reason, failed: rows.reduce((a, z) => a + (z.reasons[reason] ?? 0), 0),
      notReturned: reason === "nobody" ? total("notReturned") : 0,
    })),
    zones: rows,
  });
}

/** Just the parts of S2's weekly row the Service section reads. */
function row(start: string, state: CoverageState = "covered", why = state === "covered" ? "whole" : "inProgress"): ProgressRow {
  const cell = { grain: "week", start, end: addDays(start, 7), family: "trading", state, why, date: null, excludedMinutes: 0 };
  return {
    grain: "week", start, end: addDays(start, 7), hasDemoOrders: false,
    settings: { now: NOW, tradingSince: "2026-09-21", trackingSince: null, webCountsFrom: null, retainedFrom: null, exclusions: [], possibleGapDays: [] },
    coverage: { trading: cell, web: { ...cell, family: "web" } },
  } as unknown as ProgressRow;
}

/** Five covered weeks of zone history, then the week being judged. */
function service(history: Z[], now: Z[], options: { hold?: boolean; state?: CoverageState; why?: string } = {}) {
  const starts = Array.from({ length: history.length + 1 }, (_, i) => addDays(MONDAY, 7 * i));
  const weeks = starts.map((start, i) => week(start, i < history.length ? [history[i]] : now));
  const rows = starts.map((start, i) => i < history.length ? row(start) : row(start, options.state ?? "covered", options.why));
  const card = { selected: starts[starts.length - 1], verdictsFrom: options.hold ? "2027-01-11" : null, rows: [] } as unknown as Scorecard;
  return buildService({ card, rows, weeks });
}
const steady = (n = 5): Z[] => Array.from({ length: n }, () => ({ sent: 40, firstTime: 39 }));

describe("zones: small numbers show counts only (F10)", () => {
  it("gives a zone under 20 orders sent no percentage and no verdict, however its history looks", () => {
    const [zone] = service(steady(), [{ sent: 19, firstTime: 9, failed: { nobody: 10 } }]).zones;
    expect(zone).toMatchObject({ sent: 19, firstTime: 9, failed: 10, rate: null, verdict: null });
  });

  it("judges a zone with 20 or more sent against its own typical week, by S1's rate rule", () => {
    const [zone] = service(steady(), [{ sent: 40, firstTime: 30, failed: { address: 10 } }]).zones;
    expect(zone.rate).toBe(0.75);
    expect(zone.verdict).toMatchObject({ verdict: "worse", direction: "down", reason: { key: "belowTypical" } });
  });

  it("still says Too early when the zone's earlier weeks are too small, naming deliveries", () => {
    const small: Z[] = Array.from({ length: 5 }, () => ({ sent: 12, firstTime: 12 }));
    const [zone] = service(small, [{ sent: 25, firstTime: 20, failed: { refused: 5 } }]).zones;
    expect(zone.rate).toBe(0.8);
    expect(zone.verdict).toMatchObject({ verdict: "tooEarly", reason: { key: "fewSample", values: { noun: "deliveries" } } });
  });

  it("holds a real verdict as Too early before the first verdict day", () => {
    const [zone] = service(steady(), [{ sent: 40, firstTime: 30, failed: { address: 10 } }], { hold: true }).zones;
    expect(zone.verdict).toMatchObject({ verdict: "tooEarly", held: true, reason: { key: "firstVerdicts" } });
  });

  it("does not judge a week still in progress, but keeps its counts and rate", () => {
    const [zone] = service(steady(), [{ sent: 22, firstTime: 22 }], { state: "partial" }).zones;
    expect(zone).toMatchObject({ rate: 1, verdict: { verdict: null, reason: { key: "inProgress" } } });
  });
});

describe("failed attempts and reasons", () => {
  it("keeps each failed attempt and retry, and lists a zone's reasons most first", () => {
    const [zone] = service(steady(), [{ sent: 3, firstTime: 1, retries: 2, notReturned: 1, failed: { postponed: 1, nobody: 2 } }]).zones;
    expect(zone).toMatchObject({ attempts: 5, retries: 2, failed: 3, notReturned: 1 });
    expect(zone.reasons).toEqual([{ reason: "nobody", failed: 2 }, { reason: "postponed", failed: 1 }]);
  });

  it("shows reason shares as counts under 20 failed attempts, and as shares from 20", () => {
    const few = service(steady(), [{ sent: 30, firstTime: 19, failed: { other: 11 } }]);
    expect(few.reasons.find(r => r.reason === "other")).toMatchObject({ failed: 11, share: null });
    expect(few.reasons.map(r => r.reason)).toEqual([...REASONS]);
    const many = service(steady(), [{ sent: 60, firstTime: 35, failed: { nobody: 15, other: 5 } }]);
    expect(many.reasons.find(r => r.reason === "nobody")?.share).toBe(0.75);
  });

  it("gives a trip time only from 10 timed deliveries", () => {
    const [nine] = service(steady(), [{ sent: 9, firstTime: 9, trips: 9, tripMinutes: 30 }]).zones;
    const [ten] = service(steady(), [{ sent: 10, firstTime: 10, trips: 10, tripMinutes: 30 }]).zones;
    expect(nine.trip).toBeNull();
    expect(ten.trip).toEqual({ minutes: 30, n: 10 });
  });

  it("lists a zone only when something was sent out, attempted or failed that week", () => {
    const zones = service(steady(), [
      { id: ZONE.a, sent: 0, firstTime: 0, trips: 5, tripMinutes: 30 },
      { id: ZONE.b, sent: 0, firstTime: 0, retries: 1 },
    ]).zones;
    expect(zones.map(z => z.id)).toEqual([ZONE.b]);
    expect(zones[0]).toMatchObject({ sent: 0, attempts: 1, retries: 1, rate: null, verdict: null });
  });

  it("keeps orders without a zone as their own row", () => {
    const zones = service(steady(), [{ sent: 2, firstTime: 2 }, { id: null, sent: 1, firstTime: 1 }]).zones;
    expect(zones.map(z => z.id)).toEqual([ZONE.a, null]);
  });
});

describe("words: whole 0, 1 and many forms in English and Kiswahili", () => {
  it("agrees the orders sent with their number", () => {
    expect(sentLine(en, 1, 1)).toBe("1 of 1 order sent out");
    expect(sentLine(en, 18, 20)).toBe("18 of 20 orders sent out");
    expect(sentLine(sw, 1, 1)).toBe("1 kati ya agizo 1 lililotumwa");
    expect(sentLine(sw, 18, 20)).toBe("18 kati ya maagizo 20 yaliyotumwa");
  });

  it("captions failed attempts and attempts, and reads zero as a sentence", () => {
    expect([0, 1, 3].map(n => failedCaption(en, n))).toEqual([null, "failed attempt", "failed attempts"]);
    expect([0, 1, 3].map(n => failedCaption(sw, n))).toEqual([null, "jaribio lililoshindikana", "majaribio yaliyoshindikana"]);
    expect(en.adminProgress.service.failedNone).toBe("No failed attempts");
    expect([1, 22].map(n => attemptsCaption(en, n))).toEqual(["delivery attempt", "delivery attempts"]);
    expect([1, 22].map(n => attemptsCaption(sw, n))).toEqual(["jaribio la kufikisha", "majaribio ya kufikisha"]);
  });

  it("says nothing about retries when there were none", () => {
    expect([0, 1, 2].map(n => retriesLine(en, n))).toEqual([null, "Sent again once", "Sent again 2 times"]);
    expect([1, 2].map(n => retriesLine(sw, n))).toEqual(["Imetumwa tena mara moja", "Imetumwa tena mara 2"]);
  });
});

describe("coverage and contract", () => {
  it("shows why, and no zones, for a week before trading", () => {
    const s = service(steady(), [], { state: "notTrading", why: "noTrading" });
    expect(s).toMatchObject({ state: "notTrading", empty: { key: "notTradingYet" }, zones: [] });
  });

  it("refuses delivery weeks that do not line up with the scorecard's", () => {
    const rows = [row(MONDAY)];
    const card = { selected: MONDAY, verdictsFrom: null, rows: [] } as unknown as Scorecard;
    expect(() => buildService({ card, rows, weeks: [week(addDays(MONDAY, 7), [])] })).toThrow(/do not match/);
  });

  it("rejects a zone rate under 20 sent, or a reason total that does not add up, at the schema", () => {
    const good = week(MONDAY, [{ sent: 19, firstTime: 9, failed: { nobody: 10 } }]);
    expect(deliveryWeek.safeParse({ ...good, zones: [{ ...good.zones[0], rate: 9 / 19 }] }).success).toBe(false);
    expect(deliveryWeek.safeParse({ ...good, failed: good.failed + 1 }).success).toBe(false);
    expect(deliveryWeek.safeParse({ ...good, zones: [{ ...good.zones[0], reasons: { lost: 10 } }] }).success).toBe(false);
  });
});
