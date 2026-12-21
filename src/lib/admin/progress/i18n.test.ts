import { describe, expect, it } from "vitest";
import { fill } from "@/lib/i18n";
import { en } from "@/lib/i18n/dictionaries/en";
import { sw } from "@/lib/i18n/dictionaries/sw";
import { addDays, dayOf, weekOf } from "./calendar";
import { coverageCell, coverageReason, type CoverageCell, type ProgressSettings } from "./coverage";
import { HOLIDAY_IDS, type HolidayId } from "./holidays";
import { NOTE_KEYS, REASON_KEYS, STATE_LABEL_KEYS, VERDICTS, type Note, type ReasonKey, type Values } from "./keys";
import type { Change, Sample, TooEarly } from "./rules";
import { judgeDay, judgeWeek, toJudgement, type Entry, type Metric } from "./verdict";

/*
 * Every key the progress library can hand to a screen has English and
 * Kiswahili text, and every sentence fills completely with the values the
 * library really returns (no "{value}" left showing).
 */

const sorted = (o: object) => Object.keys(o).sort();
const dictionaries = { en, sw } as const;

describe("dictionary entries for the progress library (EN + SW)", () => {
  for (const [lang, t] of Object.entries(dictionaries)) {
    it(`${lang}: has exactly the library's verdicts, states, reasons, notes and holidays`, () => {
      expect(sorted(t.adminProgress.verdicts)).toEqual([...VERDICTS].sort());
      expect(sorted(t.adminProgress.states)).toEqual([...STATE_LABEL_KEYS].sort());
      expect(sorted(t.adminProgress.reasons)).toEqual([...REASON_KEYS].sort());
      expect(sorted(t.adminProgress.notes)).toEqual([...NOTE_KEYS].sort());
      expect(sorted(t.adminProgress.holidays)).toEqual([...HOLIDAY_IDS].sort());
    });
  }

  it("uses the Part 8 glossary words for the verdicts", () => {
    expect(sw.adminProgress.verdicts).toEqual({
      better: "Imeimarika", same: "Kama kawaida", worse: "Imedorora", tooEarly: "Bado ni mapema kusema",
    });
    expect(sw.adminProgress.states.untracked).toBe(sw.journey.missing); // existing "Haikufuatiliwa"
  });
});

/* Real library outputs, one or more for every reason and note key. */
const open: ProgressSettings = {
  now: "2028-01-01T00:00:00+03:00", trackingSince: "2026-11-01T00:00:00+03:00",
  retainedFrom: null, webCountsFrom: "2026-11-02", tradingSince: "2026-11-02",
};
const orders: Metric = { kind: "count", better: "higher" };
const count = (value: number): Sample => ({ kind: "count", value });
const counts = (from: string, values: number[], settings = open, family: "web" | "trading" = "trading"): Entry[] =>
  values.map((v, i) => ({ cell: coverageCell(weekOf(addDays(from, 7 * i)), family, settings), sample: count(v) }));

function reasonOutputs(): { reason: ReasonKey; values: Values }[] {
  const out: { reason: ReasonKey; values: Values }[] = [];
  for (const against of ["typical", "previous", "sameDay", "fourWeeks"] as const) {
    for (const [value, real] of [[40, true], [10, true], [21, false]] as const) {
      const change: Change = { ok: true, value, base: 20, real, relative: (value - 20) / 20, direction: value > 20 ? "up" : "down" };
      out.push(toJudgement(orders, change, against));
    }
  }
  for (const [reason, n] of [["tooFewCount", 6], ["tooFewBase", 25], ["tooFewEvents", 2], ["tooFewOrders", 1], ["tooFewOrders", 7]] as const) {
    const early: TooEarly = { ok: false, reason, count: n, needed: 10 };
    out.push(toJudgement(orders, early, "typical"));
  }
  out.push(judgeWeek(orders, counts("2027-02-01", [30])).headline); // noHistory

  const cells: CoverageCell[] = [
    coverageCell(weekOf("2027-02-01"), "web", { ...open, now: "2027-01-01T00:00:00+03:00" }), // notStarted
    coverageCell(weekOf("2027-02-01"), "web", { ...open, trackingSince: null }), // notTrackedYet
    coverageCell(weekOf("2027-02-01"), "web", { ...open, trackingSince: "2027-03-01" }), // notTracked
    coverageCell(weekOf("2027-02-01"), "web", { ...open, exclusions: [{ startsAt: "2027-01-01", endsAt: "2027-03-01" }] }), // excludedWindow
    coverageCell(weekOf("2027-02-01"), "web", { ...open, exclusions: [{ startsAt: "2027-02-02", endsAt: "2027-02-03" }] }), // partialExcluded
    coverageCell(weekOf("2027-02-01"), "web", { ...open, retainedFrom: "2027-03-01" }), // expired
    coverageCell(weekOf("2027-02-01"), "web", { ...open, retainedFrom: "2027-02-03" }), // partialRetention
    coverageCell(weekOf("2027-02-01"), "web", { ...open, webCountsFrom: null }), // beforeClean
    coverageCell(weekOf("2027-02-01"), "web", { ...open, possibleGapDays: ["2027-02-03"] }), // possibleGap
    coverageCell(weekOf("2027-02-01"), "trading", { ...open, tradingSince: null }), // notTradingYet
    coverageCell(weekOf("2027-02-01"), "trading", { ...open, tradingSince: "2027-03-01" }), // notTrading
    coverageCell(weekOf("2027-02-01"), "trading", { ...open, tradingSince: "2027-02-03" }), // partialStart
    coverageCell(weekOf("2027-02-01"), "trading", { ...open, now: "2027-02-03T00:00:00+03:00" }), // inProgress
  ];
  for (const cell of cells) out.push(coverageReason(cell)!);
  return out;
}

function noteOutputs(): Note[] {
  const notes: Note[] = [];
  const collect = (j: ReturnType<typeof judgeWeek>) => notes.push(...[j.headline, j.vsTypical, j.vsPrevious].flatMap(x => x?.notes ?? []));
  // 14 Dec · Christmas · New Year · 4 Jan · Zanzibar Revolution Day · 18 Jan.
  const season = counts("2026-12-14", [30, 80, 70, 32, 40, 35]);
  for (const week of season) collect(judgeWeek(orders, season, { at: week.cell.start }));
  const window = { ...open, exclusions: [{ startsAt: "2027-02-09T10:00:00+03:00", endsAt: "2027-02-09T11:00:00+03:00" }] };
  collect(judgeWeek(orders, counts("2027-02-01", [20, 36], window, "web")));
  const saturdays = ["2027-02-06", "2027-02-13", "2027-02-20"].map((d, i) =>
    ({ cell: coverageCell(dayOf(d), "trading", open), sample: count(60 + i) }));
  collect(judgeDay(orders, saturdays));
  return notes;
}

describe("every sentence fills completely, in both languages", () => {
  const leftover = /\{\w+\}/;
  const named = (values: Values, lang: keyof typeof dictionaries) =>
    typeof values.holiday === "string"
      ? { ...values, holiday: dictionaries[lang].adminProgress.holidays[values.holiday as HolidayId] }
      : values;

  it("covers every reason key with a real library output", () => {
    expect(new Set(reasonOutputs().map(o => o.reason))).toEqual(new Set(REASON_KEYS));
  });

  it("covers every note key with a real library output", () => {
    expect(new Set(noteOutputs().map(n => n.key))).toEqual(new Set(NOTE_KEYS));
  });

  for (const lang of ["en", "sw"] as const) {
    it(`${lang}: no reason or note leaves a placeholder unfilled`, () => {
      const t = dictionaries[lang].adminProgress;
      for (const { reason, values } of reasonOutputs()) {
        expect(fill(t.reasons[reason], named(values, lang)), `${lang}.reasons.${reason}`).not.toMatch(leftover);
      }
      for (const { key, values } of noteOutputs()) {
        const text = fill(t.notes[key], named(values, lang));
        expect(text, `${lang}.notes.${key}`).not.toMatch(leftover);
        expect(text).not.toMatch(/zanzibarRevolution/); // holiday ids are translated, never shown raw
      }
    });
  }
});
