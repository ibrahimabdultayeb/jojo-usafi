/**
 * Tanzanian public holidays (analytics plan §3.4). A week or day that contains
 * one is tagged, so it can carry a note and be left out of "typical".
 *
 * This is a small REVIEWED list, not a guess:
 * - Fixed-date national holidays are listed once and apply to every year.
 * - Good Friday and Easter Monday follow the Gregorian Easter date, which is
 *   calculated exactly.
 * - Eid al-Fitr, Eid al-Adha and Maulid follow the moon and are announced each
 *   year. They live in MOON_HOLIDAYS below and count ONLY once `confirmed` is
 *   true. The entries shown are expected dates waiting for the announcement.
 *
 * Christmas, Boxing Day and New Year's Day carry their own notes because
 * shopping around them is unusual even for a cleaning-products shop.
 */
import { addDays, type ShopDate } from "./calendar";

export const HOLIDAY_IDS = [
  "newYear", "zanzibarRevolution", "goodFriday", "easterMonday", "karume", "union",
  "workers", "sabaSaba", "naneNane", "nyerere", "independence", "christmas", "boxingDay",
  "eidAlFitr", "eidAlAdha", "maulid",
] as const;
export type HolidayId = typeof HOLIDAY_IDS[number];

/** Which note a holiday adds: its own for the festive season, otherwise a generic one. */
export type HolidayNote = "christmas" | "newYear" | "holiday";
export type Holiday = { date: ShopDate; id: HolidayId; note: HolidayNote };
export type MoonHoliday = { date: ShopDate; id: HolidayId; confirmed: boolean };

const FIXED: readonly [monthDay: string, id: HolidayId][] = [
  ["01-01", "newYear"],
  ["01-12", "zanzibarRevolution"],
  ["04-07", "karume"],
  ["04-26", "union"],
  ["05-01", "workers"],
  ["07-07", "sabaSaba"],
  ["08-08", "naneNane"],
  ["10-14", "nyerere"],
  ["12-09", "independence"],
  ["12-25", "christmas"],
  ["12-26", "boxingDay"],
];

/**
 * Moon-dated holidays. Set `confirmed: true` (and correct the date if needed)
 * once BAKWATA announces the day. Unconfirmed dates are never used, so a wrong
 * estimate can never tag the wrong week. Eid al-Fitr is two days in Tanzania.
 */
export const MOON_HOLIDAYS: readonly MoonHoliday[] = [
  { date: "2027-03-10", id: "eidAlFitr", confirmed: false },
  { date: "2027-03-11", id: "eidAlFitr", confirmed: false },
  { date: "2027-05-16", id: "eidAlAdha", confirmed: false },
  { date: "2027-08-14", id: "maulid", confirmed: false },
];

function noteFor(id: HolidayId): HolidayNote {
  if (id === "christmas" || id === "boxingDay") return "christmas";
  return id === "newYear" ? "newYear" : "holiday";
}

/** Gregorian Easter Sunday (the anonymous Gregorian algorithm). */
export function easterSunday(year: number): ShopDate {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function holidaysInYear(year: number, moon: readonly MoonHoliday[] = MOON_HOLIDAYS): Holiday[] {
  const easter = easterSunday(year);
  const list: [ShopDate, HolidayId][] = [
    ...FIXED.map(([md, id]) => [`${year}-${md}`, id] as [ShopDate, HolidayId]),
    [addDays(easter, -2), "goodFriday"],
    [addDays(easter, 1), "easterMonday"],
    ...moon.filter(h => h.confirmed && h.date.startsWith(`${year}-`)).map(h => [h.date, h.id] as [ShopDate, HolidayId]),
  ];
  return list
    .map(([date, id]) => ({ date, id, note: noteFor(id) }))
    .sort((x, y) => x.date.localeCompare(y.date));
}

/** Holidays from `start` (inclusive) to `end` (exclusive), oldest first. */
export function holidaysIn(start: ShopDate, end: ShopDate, moon: readonly MoonHoliday[] = MOON_HOLIDAYS): Holiday[] {
  const first = Number(start.slice(0, 4)), last = Number(end.slice(0, 4));
  const out: Holiday[] = [];
  for (let year = first; year <= last; year++) {
    for (const h of holidaysInYear(year, moon)) if (h.date >= start && h.date < end) out.push(h);
  }
  return out;
}
