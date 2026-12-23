/**
 * Every key the progress library can hand to a screen. The screen translates
 * them with `adminProgress` in the dictionaries; a unit test keeps this list
 * and both dictionaries in step.
 *
 * Reason and note values are RAW, never pre-formatted text:
 *   {value} {typical} {previous}  the metric's own unit: a count, a rate as a
 *                                 0–1 fraction, minutes, or whole TZS
 *   {count} {needed}              plain counts
 *   {date}                        a shop date, "YYYY-MM-DD"
 *   {duration}                    minutes
 *   {holiday}                     a HolidayId; translate it with adminProgress.holidays
 */

export const VERDICTS = ["better", "same", "worse", "tooEarly"] as const;
export type Verdict = typeof VERDICTS[number];

export const REASON_KEYS = [
  // A judgement was made. "above/below" is the number's direction; the verdict
  // (Better or Worse) depends on whether higher or lower is good for the metric.
  "aboveTypical", "belowTypical", "withinTypical",
  "abovePrevious", "belowPrevious", "withinPrevious",
  "aboveSameDay", "belowSameDay", "withinSameDay",
  "aboveFourWeeks", "belowFourWeeks", "withinFourWeeks",
  // Too early to tell. A count of 0 has its own sentence ("None so far"), never "Only 0".
  "tooFewCount", "tooFewCountNone", "tooFewBase", "tooFewBaseNone", "tooFewEvents",
  "tooFewOrdersNone", "tooFewOrdersOne", "tooFewOrdersMany", "noHistory",
  // No verdict at all, because of coverage (§3.1).
  "notTracked", "notTrackedYet", "excludedWindow", "notStarted", "expired",
  "notTrading", "notTradingYet", "beforeClean",
  "partialStart", "partialRetention", "inProgress", "partialExcluded", "possibleGap",
] as const;
export type ReasonKey = typeof REASON_KEYS[number];

export const NOTE_KEYS = [
  "holiday", "holidayBefore", "christmas", "christmasBefore", "newYear", "newYearBefore",
  "typicalShortWeeks", "typicalShortDays", "typicalSkipsHolidays", "testWindow",
] as const;
export type NoteKey = typeof NOTE_KEYS[number];

/** Labels for coverage states. A partial DAY has its own label. */
export const STATE_LABEL_KEYS = [
  "covered", "partial", "partialDay", "untracked", "notTrading", "beforeClean", "expired", "possibleGap",
] as const;
export type StateLabelKey = typeof STATE_LABEL_KEYS[number];

export type Values = Record<string, number | string>;
export type Note = { key: NoteKey; values: Values };
