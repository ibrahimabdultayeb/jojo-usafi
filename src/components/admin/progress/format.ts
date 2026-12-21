/**
 * Words and numbers for the Progress page. Pure, so the server-rendered reason
 * sentences and the client's rolling figures always print a value the same way.
 * Money always uses the shared TZS label through `formatTsh`.
 */
import { formatPercentValue, formatTsh } from "@/lib/admin/format";
import { fill, type Dictionary, type Locale } from "@/lib/i18n";
import type { Grain, HolidayId, Note, ShopDate, Values } from "@/lib/admin/progress/index";
import { dayText } from "@/components/admin/charts/period";
import type { ReasonRef, SampleNoun, Unit } from "./scorecard-model";

/** Unit words for durations, taken from the Overview's existing pipeline copy. */
export type UnitWords = { minutes: string; hours: string };
export const unitWords = (t: Dictionary): UnitWords => ({ minutes: t.adminOverview.pipeline.minutes, hours: t.adminOverview.pipeline.hours });

const count = (n: number) => n.toLocaleString("en-TZ", { maximumFractionDigits: 1 });

/** Rates arrive as 0–1 fractions; issues per 100 completed orders likewise. */
export function formatValue(unit: Unit, n: number, words: UnitWords): string {
  switch (unit) {
    case "count": return count(n);
    case "percent": return formatPercentValue(n * 100) + "%";
    case "per100": return count(n * 100);
    case "minutes": return n < 60 ? `${Math.round(n)} ${words.minutes}` : `${count(Math.round(n / 6) / 10)} ${words.hours}`;
    case "tzs": return formatTsh(Math.round(n));
  }
}

/** The number a chart plots: rates in percent so the shared whole-step scale reads naturally. */
export const plotValue = (unit: Unit, n: number) => unit === "percent" || unit === "per100" ? n * 100 : n;

export const shortDate = (locale: Locale) => dayText(locale);
export const longDate = (locale: Locale) => dayText(locale, true);

function values(t: Dictionary, raw: Values, unit: Unit, locale: Locale): Record<string, string | number> {
  const words = unitWords(t), date = longDate(locale);
  const out: Record<string, string | number> = {};
  for (const [key, v] of Object.entries(raw)) {
    if ((key === "value" || key === "typical" || key === "previous") && typeof v === "number") out[key] = formatValue(unit, v, words);
    else if (key === "date" && typeof v === "string" && v) out[key] = date(v as ShopDate);
    else if (key === "duration" && typeof v === "number") out[key] = formatValue("minutes", v, words);
    else if (key === "holiday" && typeof v === "string") out[key] = t.adminProgress.holidays[v as HolidayId] ?? v;
    else out[key] = typeof v === "number" ? count(v) : v;
  }
  return out;
}

/** Which whole sentence a count needs: 0 and 1 read as words, never "Only 0". */
export const plural = (count: number): "none" | "one" | "many" => count === 0 ? "none" : count === 1 ? "one" : "many";

/** One verdict reason as a sentence. The S1 reason keys stay in `adminProgress.reasons`. */
export function reasonText(t: Dictionary, ref: ReasonRef, unit: Unit, locale: Locale): string {
  const template = ref.key === "firstVerdicts" ? t.adminProgress.page.firstVerdicts
    : ref.key === "noProfit" ? t.adminOverview.addCosts
    : ref.key === "fewSample" ? t.adminProgress.samples[ref.values.noun as SampleNoun][plural(Number(ref.values.count))]
    : t.adminProgress.reasons[ref.key];
  return fill(template, values(t, ref.values, unit, locale));
}

export function noteText(t: Dictionary, note: Note, unit: Unit, locale: Locale): string {
  return fill(t.adminProgress.notes[note.key], values(t, note.values, unit, locale));
}

/** "Sat 23 Jan 2027": a day record always names its day (plan F9). */
export function dayDate(locale: Locale) {
  const format = new Intl.DateTimeFormat(locale === "sw" ? "sw-TZ" : "en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
  return (day: ShopDate) => format.format(new Date(day));
}

/** A streak's length. Zero reads as words ("None right now" / "None yet"), one and many as whole forms. */
export function streakLength(t: Dictionary, grain: Grain, count: number, when: "now" | "ever"): string {
  const r = t.adminProgress.records;
  if (count === 0) return when === "now" ? r.noneNow : r.noneYet;
  const forms = grain === "week" ? r.weeks : r.days;
  return fill(count === 1 ? forms.one : forms.many, { count: count.toLocaleString("en-TZ") });
}

/* ------------------------------------------------ Service (slice S12) */

/** "18 of 20 orders sent out": the noun agrees with the number sent (shown only when something was sent). */
export function sentLine(t: Dictionary, firstTime: number, sent: number): string {
  const s = t.adminProgress.service;
  return fill(sent === 1 ? s.sentOne : s.sentMany, { count: count(firstTime), sent: count(sent) });
}

/** The caption beside a big count of failed attempts; null for zero, which reads as a whole sentence instead. */
export function failedCaption(t: Dictionary, n: number): string | null {
  const s = t.adminProgress.service;
  return n === 0 ? null : n === 1 ? s.failedOne : s.failedMany;
}

export function attemptsCaption(t: Dictionary, n: number): string {
  const s = t.adminProgress.service;
  return n === 1 ? s.attemptsOne : s.attemptsMany;
}

/** "Sent again once" / "Sent again 3 times"; null when nothing was sent again. */
export function retriesLine(t: Dictionary, n: number): string | null {
  const s = t.adminProgress.service;
  return n === 0 ? null : fill(n === 1 ? s.retriesOne : s.retriesMany, { count: count(n) });
}

/** "Paused over 1 week that was not counted…": only ever shown for 1 or more. */
export function pausedText(t: Dictionary, grain: Grain, count: number): string {
  const p = t.adminProgress.records.paused;
  const template = grain === "week" ? (count === 1 ? p.weekOne : p.weekMany) : (count === 1 ? p.dayOne : p.dayMany);
  return fill(template, { count: count.toLocaleString("en-TZ") });
}
