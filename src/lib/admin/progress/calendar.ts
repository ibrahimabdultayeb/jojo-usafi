/**
 * Shop calendar for progress tracking (analytics plan §3.1, decision D9).
 *
 * A day runs midnight to midnight in Dar es Salaam (EAT, UTC+03 all year, no
 * daylight saving). A week runs Monday 00:00 to Sunday 24:00 EAT. Periods are
 * carried as shop dates ("YYYY-MM-DD") with an EXCLUSIVE end, and all date
 * arithmetic is done on those strings in UTC, so the host's time zone can
 * never move a boundary.
 */

/** A calendar date in Dar es Salaam, "YYYY-MM-DD". */
export type ShopDate = string;
export type Grain = "week" | "day";

const DAY_MS = 86_400_000;
const EAT_OFFSET_MS = 3 * 3_600_000;
const DATE = /^\d{4}-\d\d-\d\d$/;

export function isShopDate(value: string): boolean {
  // An impossible month or day ("2026-13-45") parses to NaN: reject it rather than throw.
  return DATE.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`)) && addDays(value, 0) === value;
}

/** The shop date an instant falls on. */
export function shopDateOf(instant: string | Date | number): ShopDate {
  const ms = typeof instant === "number" ? instant : new Date(instant).getTime();
  if (!Number.isFinite(ms)) throw new Error(`not a valid instant: ${String(instant)}`);
  return new Date(ms + EAT_OFFSET_MS).toISOString().slice(0, 10);
}

/** Midnight EAT at the start of a shop date, in epoch milliseconds. */
export function midnight(date: ShopDate): number {
  return Date.parse(`${date}T00:00:00+03:00`);
}

/**
 * An instant from a setting that may be a bare shop date (midnight EAT) or a
 * full ISO timestamp. Owner-set dates such as the trading start are dates.
 */
export function toInstant(value: string): number {
  const ms = DATE.test(value) ? midnight(value) : Date.parse(value);
  if (!Number.isFinite(ms)) throw new Error(`not a valid date or instant: ${value}`);
  return ms;
}

export function addDays(date: ShopDate, days: number): ShopDate {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** 0 = Monday … 6 = Sunday. */
export function weekday(date: ShopDate): number {
  return (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
}

/** The Monday that starts the week containing `date`. */
export function weekStart(date: ShopDate): ShopDate {
  return addDays(date, -weekday(date));
}

export type Period = { grain: Grain; start: ShopDate; end: ShopDate };

export function weekOf(date: ShopDate): Period {
  const start = weekStart(date);
  return { grain: "week", start, end: addDays(start, 7) };
}

export function dayOf(date: ShopDate): Period {
  return { grain: "day", start: date, end: addDays(date, 1) };
}

/** Every week touching `from`…`to` (inclusive shop dates), oldest first. */
export function weeksBetween(from: ShopDate, to: ShopDate): Period[] {
  const out: Period[] = [];
  for (let start = weekStart(from); start <= to; start = addDays(start, 7)) out.push(weekOf(start));
  return out;
}

/** Every day from `from` to `to` inclusive, oldest first. */
export function daysBetween(from: ShopDate, to: ShopDate): Period[] {
  const out: Period[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) out.push(dayOf(date));
  return out;
}
