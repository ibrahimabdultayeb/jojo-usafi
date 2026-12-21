import { useId, useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { formatPercentValue, formatTsh } from "@/lib/admin/format";
import { getDictionary } from "@/lib/i18n";
import { chartScale, dayChange } from "./geometry";
import { useChartMotion } from "./motion";
import { dayText, pairedSeries, type DayChartProps } from "./period";
import { keyDays, snapDay } from "./range";

export type MiniReadings = { dates: string[]; values: (number | null)[]; label: string };

export function useDayChart(props: DayChartProps, mini = false, readings?: MiniReadings) {
  const { current, previous, metric, locale, today, selectedDay, onDayChange } = props;
  const t = getDictionary(locale).adminOverview, c = t.charts;
  const label = readings?.label ?? (metric === "revenue" ? t.trendRevenue : t[metric]);
  const reduced = useChartMotion();
  const [cursor, setCursor] = useState<{ period: string; day: string }>();
  const help = useId();
  const short = useMemo(() => dayText(locale), [locale]);
  const full = useMemo(() => dayText(locale, true), [locale]);
  const model = useMemo(() => {
    if (readings) return { now: readings, prior: null, scale: chartScale(readings.values) };
    const pair = pairedSeries({ current, previous, metric });
    if (!pair) return null;
    return { ...pair, scale: chartScale(pair.now.values, pair.prior?.values) };
  }, [current, previous, metric, readings]);
  if (!model) return null;

  const { now, prior } = model;
  const count = now.dates.length;
  const period = now.dates[0] + "/" + count;
  const activeDay = selectedDay ?? (cursor?.period === period ? cursor.day : "");
  const active = now.dates.indexOf(activeDay);
  const last = count - 1;
  const index = active >= 0 ? active : Math.max(0, last - Number(now.dates[last] === today));
  const select = (i: number) => {
    const next = Math.min(last, Math.max(0, i));
    if (index === next) return;
    const day = now.dates[next];
    // A shared cursor resets on range changes, including a return to an earlier preset.
    if (!onDayChange && selectedDay === undefined) setCursor({ period, day });
    onDayChange?.(day);
  };
  const point = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width) select(snapDay((e.clientX - rect.left) / rect.width, count));
  };
  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const delta = keyDays(e.key, e.shiftKey, count);
    if (delta === null) return;
    e.preventDefault();
    select(index + delta);
  };
  const date = (day: string) => full(day) + (day === today ? " · " + c.today : "");
  const format = (n: number) => metric === "orders" ? n.toLocaleString("en-TZ") : formatTsh(n);
  const amount = (value: number | null) => value === null ? readings ? "—" : t.noCost : format(value);
  const signed = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "") + format(Math.abs(n));
  const change = (i: number) => {
    const diff = prior && dayChange(now.values[i], prior.values[i]);
    if (!diff) return { value: null, pct: "", text: t.error };
    const pct = diff.percent === null ? "" :
      (diff.percent > 0 ? "+" : "") + formatPercentValue(diff.percent) + "%";
    return { value: diff.amount, pct, text: [signed(diff.amount), pct].filter(Boolean).join(" ") };
  };
  const spoken = [date(now.dates[index]), amount(now.values[index])];
  if (prior && !mini) spoken.push(t.trend.previous, date(prior.dates[index]), amount(prior.values[index]),
    c.change, change(index).text);
  const slider = {
    role: "slider", tabIndex: 0, "aria-label": label, "aria-describedby": help,
    "aria-valuemin": 1, "aria-valuemax": count, "aria-valuenow": index + 1, "aria-valuetext": spoken.join(", "),
    onKeyDown: key, onPointerDown: point, onPointerMove: point,
  };
  const artKey = reduced ? JSON.stringify([period, metric, index, now.values, prior?.values, today]) : "chart";
  return { ...model, slider, artKey, reduced, help, index, select, count, label, date, short, format, signed, amount, change, t, c, today };
}

export type DayChart = NonNullable<ReturnType<typeof useDayChart>>;
