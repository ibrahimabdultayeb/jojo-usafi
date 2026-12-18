"use client";

// Adapted from React Bits ActivityRibbon (see THIRD_PARTY_NOTICES.md).
import { useId, useState } from "react";
import { useFirstRange } from "./overview/DashboardMotion";
import styles from "./overview/overview.module.css";

type Sample = number | null;

// Monotone cubic segments keep peaks honest. Break the path at missing costs
// and keep losses below zero instead of clamping negative profit to zero.
function trace(values: Sample[]) {
  const known = values.filter((v): v is number => v !== null);
  const top = Math.max(0, ...known);
  const bottom = Math.min(0, ...known);
  const scale = (v: number) => 100 - (v - bottom) / (top - bottom || 1) * 100;
  const y = values.map(v => v === null ? null : scale(v));
  const step = 1000 / Math.max(1, y.length - 1);
  const tangent = y.map((v, i) => {
    const prev = y[i - 1], next = y[i + 1];
    if (v == null) return 0;
    if (prev == null) return next == null ? 0 : next - v;
    if (next == null) return v - prev;
    const left = v - prev, right = next - v;
    return left * right > 0 ? (2 * left * right) / (left + right) : 0;
  });
  let stroke = "", area = "", start = 0;
  const zero = scale(0);
  y.forEach((v, i) => {
    if (v === null) return;
    const prev = y[i - 1];
    const x = i * step;
    if (prev == null) start = x;
    const segment = prev == null ? `M${x} ${v}` :
      `C${(i - 2 / 3) * step} ${prev + tangent[i - 1] / 3} ${(i - 1 / 3) * step} ${v - tangent[i] / 3} ${x} ${v}`;
    stroke += segment;
    area += segment;
    if (y[i + 1] == null) {
      if (start === x) stroke += y.length === 1 ? "H1000" : "h1";
      area += `V${zero}H${start}Z`;
    }
  });
  return { stroke, area, zero, y };
}

export function ActivityRibbon({ values, dates, label, money, missing }: {
  values: Sample[];
  dates: string[];
  label: string;
  money: boolean;
  missing: string;
}) {
  const id = useId();
  const enter = useFirstRange();
  const [cursor, setCursor] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const { stroke, area, zero, y } = trace(values);
  const last = values.length - 1;
  const i = Math.min(cursor ?? last, last);
  const value = values[i];
  const text = dates[i] + " · " + (value == null ? missing : (money ? "TSh " : "") + value.toLocaleString("en-TZ"));
  const show = cursor !== null || focused;
  return <div className={styles.ribbon} data-money={money} data-enter={enter}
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
      <path d={area} fill={`url(#${id})`}/>
      <path d={stroke} stroke="currentColor" strokeWidth="2" strokeLinecap="round"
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
