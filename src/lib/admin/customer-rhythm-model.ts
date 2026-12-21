import { z } from "zod";
import { isTanzanianPhoneE164 } from "@/lib/domain/phone";
import { addDays, pickTypical, weekOf, weekStart } from "./progress/index";

const count = z.int().nonnegative();
const day = z.iso.date();
export const rhythmCustomer = z.object({
  id: z.uuid().nullable(), name: z.string().min(1),
  phone: z.string().refine(isTanzanianPhoneE164), displayPhone: z.string().nullable(),
  marketingOptIn: z.boolean(), orders: z.int().min(2), spendTzs: count,
  firstOrder: day, lastOrder: day, daysSince: count, category: z.string().nullable(),
  intervalDays: z.number().positive().nullable(), dueDate: day.nullable(),
  status: z.enum(["due", "overdue", "later", "unknown"]), products: z.array(z.string()).max(2),
});
const summary = z.object({
  today: day, orders: count, returningOrders: count, returningShare: z.number().min(0).max(1).nullable(),
  categories: z.array(z.object({ name: z.string(), days: z.number().positive(), samples: z.int().min(20) })),
  weeks: z.array(z.object({ start: day, orders: z.int().positive(), returning: count })),
});
const report = summary.extend({ customers: z.array(rhythmCustomer) });

export type RegularCustomer = z.infer<typeof rhythmCustomer>;
export type RhythmSummary = z.infer<typeof summary>;
export type CustomerRhythm = z.infer<typeof report>;

/**
 * Paged lists (ADMIN-LISTS 2c). "now" is S8's due list; "soon" is S8 "later" once the
 * customer's usual interval has passed (inside the 25% S8 waits); "later" is the rest.
 */
export function rhythmLane(row: Pick<RegularCustomer, "status" | "daysSince" | "intervalDays">) {
  if (row.status === "due" || row.status === "overdue") return "now";
  return row.status === "later" && row.intervalDays !== null && row.daysSince >= row.intervalDays ? "soon" : "later";
}

/** First whole shop day that reaches 1.25 times the gap. */
export function reorderTiming(last: string, gap: number | null, today: string) {
  if (gap == null || gap <= 0) return { status: "unknown", dueDate: null };
  const dueDate = addDays(last, Math.ceil(gap * 1.25));
  return { dueDate, status: today < dueDate ? "later" : today === dueDate ? "due" : "overdue" };
}

export function reminderHref(row: Pick<RegularCustomer, "id" | "marketingOptIn" | "phone">) {
  return row.id && row.marketingOptIn === true && isTanzanianPhoneE164(row.phone)
    ? "https://wa.me/" + row.phone.slice(1) : null;
}

function checkSummary(data: RhythmSummary) {
  if (data.returningOrders > data.orders || (data.returningOrders >= 20) !== (data.returningShare !== null)
    || data.weeks.some(w => w.returning > w.orders)) throw new Error("Invalid returning share");
}

/** The same per-customer checks as the full report, for one page of rows. */
export function checkRhythmCustomer(row: RegularCustomer, data: RhythmSummary) {
  const timing = reorderTiming(row.lastOrder, row.intervalDays, data.today);
  if (timing.status !== row.status || timing.dueDate !== row.dueDate
    || row.firstOrder > row.lastOrder || addDays(row.lastOrder, row.daysSince) !== data.today
    || (row.orders === 2 && row.intervalDays !== null && !data.categories.some(
      c => c.name === row.category && c.days === row.intervalDays))) {
    throw new Error("Inconsistent reorder interval");
  }
}

export function parseRhythm(input: unknown): CustomerRhythm {
  const data = report.parse(input);
  checkSummary(data);
  for (const row of data.customers) checkRhythmCustomer(row, data);
  return data;
}

export function parseRhythmSummary(input: unknown): RhythmSummary {
  const data = summary.parse(input);
  checkSummary(data);
  return data;
}

// SQL returns full trading weeks with orders, latest first. Never substitute
// the most recent nonempty week for a missing last week.
export function weeklyShare(data: RhythmSummary) {
  const [last, ...history] = data.weeks;
  if (!last || last.start !== addDays(weekStart(data.today), -7)) return null;
  const typical = pickTypical(history.map(w => ({
    cell: { ...weekOf(w.start), family: "trading", state: "covered", why: "whole", date: null, excludedMinutes: 0 },
    sample: { kind: "rate", hits: w.returning, total: w.orders },
  })));
  return { share: last.returning / last.orders, typical };
}
