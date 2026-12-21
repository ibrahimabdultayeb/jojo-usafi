import { z } from "zod";
import { addDays, coverageCell, judgeWeek, weekOf, type ProgressSettings } from "./progress/index";

// Monday first. A shift can cross midnight but must not overlap the next.
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const hoursSchema = z.array(z.tuple([clock, clock]).nullable()).length(7)
  .refine(days => days.some(Boolean) && days.every((slot, i) => {
    if (!slot) return true;
    const [start, end] = slot, next = days[(i + 1) % 7];
    return start !== end && !(end < start && next && end > next[0]);
  }));
export type Hours = z.infer<typeof hoursSchema>;

export const stages = ["confirm", "prepare", "dispatch", "deliver", "total"] as const;
export type Stage = typeof stages[number];
const count = z.int().nonnegative();
const minutes = z.number().nonnegative().nullable();
const four = z.strictObject({ n: count, minutes }).refine(x => (x.n === 0) === (x.minutes === null));
const timing = z.strictObject({ n: count, median: minutes, p80: minutes, four: four.nullable() })
  .refine(x => x.n ? x.median !== null && x.p80 !== null && x.p80 >= x.median
    : x.median === null && x.p80 === null);
const week = z.strictObject({
  start: z.iso.date(), stages: z.record(z.enum(stages), timing), due: count, hits: count, pending: count,
}).refine(x => x.hits <= x.due);
const report = z.strictObject({
  tradingSince: z.iso.date().nullable(), hours: hoursSchema, weeks: z.array(week).length(8),
});

export function speedModel(raw: unknown, selected: string, settings: ProgressSettings) {
  const data = report.parse(raw);
  if (data.tradingSince !== settings.tradingSince) throw Error("Stale trading date");
  return data.weeks.map((w, index) => {
    if (w.start !== addDays(selected, (index - 7) * 7)) throw Error("Incomplete speed history");
    const cell = coverageCell(weekOf(w.start), "trading", settings);
    for (const stage of stages) {
      const x = w.stages[stage];
      if ((index === 3 || index === 7) !== !!x.four) throw Error("Missing four-week sample");
      if (x.four && x.four.n !== data.weeks.slice(index - 3, index + 1)
        .reduce((n, item) => n + item.stages[stage].n, 0)) throw Error("Inconsistent four-week count");
      if (cell.state === "notTrading" && (x.n || w.due || w.pending)) throw Error("Before trading");
    }
    return { ...w, cell };
  });
}
export type SpeedWeek = ReturnType<typeof speedModel>[number];

export function speedVerdict(weeks: SpeedWeek[], stage: Stage) {
  const entries = weeks.map(({ cell, stages }) => {
    const { median, n } = stages[stage];
    return { cell, sample: { kind: "medianTime" as const, minutes: median, n } };
  });
  const pool = (index: number) => ({ kind: "medianTime" as const, ...weeks[index].stages[stage].four! });
  return judgeWeek({ kind: "medianTime", better: "lower" }, entries,
    { fourWeeks: { recent: pool(7), before: pool(3) } }).headline;
}
