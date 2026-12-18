"use client";

// Adapted from React Bits ActivityRibbon (see THIRD_PARTY_NOTICES.md).
import { useState } from "react";
import Link from "@/components/ui/LoadingLink";
import type { ActivityEntry } from "@/lib/admin/orders";

type ActivityPoint = { label: string; value: number };
function trace(data: ActivityPoint[], rounded: boolean) {
  const values = data.map(p => Math.max(0, p.value));
  const peak = values.reduce((max, v) => Math.max(v, max), 0) || 1;
  const order = 10 ** Math.floor(Math.log10(peak));
  const top = Math.ceil(peak / order) * order;
  const last = values.length - 1;
  const y = values.map(v => 100 - (v / top) * 100);
  const tangent = y.map((v, i) => {
    const left = v - y[i - 1],
      right = y[i + 1] - v;
    if (i === 0) return right;
    if (i === last) return left;
    return left * right > 0 ? (2 * left * right) / (left + right) : 0;
  });
  const step = 1000 / Math.max(1, last);
  const d = y
    .map((v, i) => {
      if (i === 0) return `M0 ${v}`;
      if (!rounded) return `L${i * step} ${v}`;
      return `C${(i - 2 / 3) * step} ${y[i - 1] + tangent[i - 1] / 3} ${(i - 1 / 3) * step} ${v - tangent[i] / 3} ${i * step} ${v}`;
    })
    .join('');
  const sampleY = (f: number) => {
    if (last < 1) return y[0] ?? 100;
    const i = Math.min(Math.floor(f * last), last - 1);
    const u = f * last - i;
    if (!rounded) return y[i] + (y[i + 1] - y[i]) * u;
    return y[i] + (y[i + 1] - y[i]) * u * u * (3 - 2 * u) + u * (1 - u) * ((1 - u) * tangent[i] - u * tangent[i + 1]);
  };
  return { d: last === 0 ? `M0 ${y[0]}H1000` : d, sampleY, top };
}
export function ActivityRibbon({ events, caption, locale }: {
  events: ActivityEntry[]; caption: string; locale: string;
}) {
  const [cursor, setCursor] = useState<number | null>(null);
  const day = new Intl.DateTimeFormat(locale, { timeZone: "Africa/Dar_es_Salaam", dateStyle: "medium" });
  const time = new Intl.DateTimeFormat(locale, { timeZone: "Africa/Dar_es_Salaam", timeStyle: "short" });
  // Only count entries in this sample. Never imply complete daily totals.
  const groups = new Map<string, ActivityEntry[]>();
  for (const event of events) {
    const label = day.format(new Date(event.at));
    groups.set(label, [...(groups.get(label) ?? []), event]);
  }
  const data = Array.from(groups, ([label, entries]) => ({ label, value: entries.length })).reverse();
  const index = Math.min(cursor ?? data.length - 1, data.length - 1);
  const point = data[index];
  if (!point) return null;
  const { d, sampleY } = trace(data, true);
  const x = index / Math.max(1, data.length - 1);
  return <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
    <div>
      <p className="text-slate-700">{caption} ({events.length})</p>
      <strong>{point.label} · {point.value}</strong>
      {data.length > 1 && <div className="relative mt-3 h-16 focus-within:ring-2 focus-within:ring-blue-300">
        <svg aria-hidden className="absolute inset-0 size-full" viewBox="0 -5 1000 110" preserveAspectRatio="none">
          <path d={d + "V105H0Z"} fill="var(--admin-line)" />
          <path d={d} stroke="var(--admin-secondary)" strokeWidth="2" vectorEffect="non-scaling-stroke" fill="none"/>
        </svg>
        <span className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-700"
          style={{ left: x * 100 + "%", top: (sampleY(x) + 5) / 1.1 + "%" }}/>
        <input type="range" aria-label={caption} aria-valuetext={point.label + ", " + point.value}
          min={0} max={data.length - 1} value={index} onChange={e => setCursor(e.target.valueAsNumber)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"/>
      </div>}
    </div>
    <ul className="max-h-56 overflow-auto px-2">
      {groups.get(point.label)?.map(({ text, by, at, href }, i) => <li key={i}>
        <Link className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-b border-slate-200 py-2 hover:underline"
          href={href ?? "/admin/more/activity"}>{text}<span className="text-slate-700">{by} · {time.format(new Date(at))}</span></Link>
      </li>)}
    </ul>
  </div>;
}
