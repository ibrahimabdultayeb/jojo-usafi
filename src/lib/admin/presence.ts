const minute = 60_000;

export function dueForActivity(last: string | null, now: number) {
  return !last || now - Date.parse(last) >= 5 * minute;
}

export function activityLabel(last: string | null, now: number) {
  if (!last || !Number.isFinite(Date.parse(last))) return "No recorded activity";
  if (!dueForActivity(last, now)) return "Active now";
  const minutes = Math.floor((now - Date.parse(last)) / minute);
  const [count, unit] = minutes < 60 ? [minutes, "minute"]
    : minutes < 1440 ? [Math.floor(minutes / 60), "hour"]
    : [Math.floor(minutes / 1440), "day"];
  return "Last seen " + count + " " + unit + (count === 1 ? "" : "s") + " ago";
}
