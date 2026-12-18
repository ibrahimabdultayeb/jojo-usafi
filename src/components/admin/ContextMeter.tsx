"use client";

// Adapted from React Bits ContextMeter (see THIRD_PARTY_NOTICES.md).
import { useState } from "react";
import Link from "@/components/ui/LoadingLink";



export function ContextMeter({ items, empty, totalLabel }: {
  items: { tone: "good" | "warn" | "bad" | "secondary" | "muted" | "ink" | "subtle"; label: string; value: number; href: string }[];
  empty: string; totalLabel: string;
}) {
  const palette = items.map(item => `var(--admin-${item.tone})`);
  const [current, setCurrent] = useState(-1);
  const total = items.reduce((sum, item) => sum + item.value, 0);
  if (!total) return <p>{empty}</p>;
  let sum = 0;
  const ends = items.map(item => (sum += item.value) / total);
  const chosen = items[current];
  return <>
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <strong className="text-2xl tabular-nums">{chosen?.value ?? total}</strong>
      <span>{chosen?.label ?? totalLabel}</span>
    </div>
    <div aria-hidden className="my-4 flex h-4 gap-[2px]">
      {Array.from({ length: 48 }, (_, i) => {
        const index = ends.findIndex(end => end > (i + 0.5) / 48);
        return <span key={i} className="flex-1 rounded-sm motion-safe:transition-opacity"
          style={{ background: palette[index], opacity: !chosen || current === index ? 1 : 0.3 }}/>;
      })}
    </div>
    {items.map(({ label, value, href }, i) => <Link key={href} href={href}
      onFocus={() => setCurrent(i)} onBlur={() => setCurrent(-1)}
      onMouseEnter={() => setCurrent(i)} onMouseLeave={() => setCurrent(-1)}
      className="flex min-h-11 items-center gap-2 hover:underline">
      <span className="size-2.5 shrink-0 rounded-full" style={{ background: palette[i] }} />
      {label}<strong className="ml-auto tabular-nums">{value}</strong>
      <span className="w-14 text-right text-slate-700">{Math.round(value / total * 100)}%</span>
    </Link>)}
  </>;
}
