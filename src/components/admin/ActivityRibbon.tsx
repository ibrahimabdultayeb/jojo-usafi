"use client";

// Adapted from React Bits ActivityRibbon (see THIRD_PARTY_NOTICES.md).
import { formatTsh } from "@/lib/admin/format";
import { useId, useMemo, useState } from "react";
import { SeriesPath } from "./overview/SeriesPath";
import { trace } from "./overview/ribbon";
import { DailyRibbon, type DailyRibbonProps } from "./overview/DailyRibbon";
import styles from "./overview/overview.module.css";

type SparklineProps = {
  values: (number | null)[];
  dates: string[];
  label: string;
  money: boolean;
  missing: string;
};

export function ActivityRibbon(props: SparklineProps | DailyRibbonProps) {
  return "daily" in props ? <DailyRibbon {...props}/> : <Sparkline {...props}/>;
}

function Sparkline({ values, dates, label, money, missing }: SparklineProps) {
  const id = useId();
  const [cursor, setCursor] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const curve = useMemo(() => trace(values), [values]);
  const { zero, y } = curve;
  const last = values.length - 1;
  const i = Math.min(cursor ?? last, last);
  const value = values[i];
  const text = dates[i] + " · " + (value == null ? missing : money ? formatTsh(value) : value.toLocaleString("en-TZ"));
  const show = cursor !== null || focused;
  return <div className={styles.ribbon} data-money={money}
    onPointerMove={event => {
      const box = event.currentTarget.getBoundingClientRect();
      setCursor(Math.max(0, Math.round((event.clientX - box.left) / box.width * last)));
    }} onPointerLeave={() => { if (!focused) setCursor(null); }}>
    <svg aria-hidden="true" viewBox="0 -6 1000 112" preserveAspectRatio="none">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="currentColor" stopOpacity=".24"/>
        <stop offset="100%" stopColor="currentColor" stopOpacity=".015"/>
      </linearGradient></defs>
      <path d={`M0 ${zero}H1000`} vectorEffect="non-scaling-stroke" stroke="var(--admin-edge)" strokeDasharray="3 4"/>
      <SeriesPath area curve={curve} fill={`url(#${id})`}/>
      <SeriesPath curve={curve} stroke="currentColor" strokeWidth="2" strokeLinecap="round"
        vectorEffect="non-scaling-stroke" fill="none"/>
    </svg>
    {show && <><span className={styles.readout} aria-hidden="true">{text}</span>
      {y[i] !== null && <span className={styles.marker} style={{
        left: (last ? 100 * i / last : 50) + "%", top: ((y[i] ?? 0) + 6) / 1.12 + "%",
      }}/>}</>}
    <input type="range" aria-label={label} aria-valuetext={text} min={0} max={last} value={i}
      onFocus={() => setFocused(true)} onBlur={() => { setFocused(false); setCursor(null); }}
      onChange={event => setCursor(event.target.valueAsNumber)}/>
  </div>;
}
