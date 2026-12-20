import { fill, getDictionary, type Locale } from "@/lib/i18n";

const minute = 60_000;

export function dueForActivity(last: string | null, now: number) {
  return !last || now - Date.parse(last) >= 5 * minute;
}

/** "Last seen 3 hours ago", in the admin's language (ADMIN-I18N); English by default. */
export function activityLabel(last: string | null, now: number, locale: Locale = "en") {
  const t = getDictionary(locale).admin.team;
  if (!last || !Number.isFinite(Date.parse(last))) return t.activityNone;
  if (!dueForActivity(last, now)) return t.activityNow;
  const minutes = Math.floor((now - Date.parse(last)) / minute);
  const [count, one, many] = minutes < 60 ? [minutes, t.seenMinute, t.seenMinutes]
    : minutes < 1440 ? [Math.floor(minutes / 60), t.seenHour, t.seenHours]
    : [Math.floor(minutes / 1440), t.seenDay, t.seenDays];
  return fill(count === 1 ? one : many, { count });
}
