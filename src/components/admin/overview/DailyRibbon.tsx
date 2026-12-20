"use client";

import { useId, useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import Link from "@/components/ui/LoadingLink";
import { formatTsh } from "@/lib/admin/format";
import type { Dictionary, Locale } from "@/lib/i18n";
import { SeriesPath } from "./SeriesPath";
import { Figure } from "./Figures";
import { ribbonScale, trace } from "./ribbon";
import styles from "./insights.module.css";

type Series = { values: (number | null)[]; dates: string[] };

export type DailyRibbonProps = Series & {
  daily: true;
  basis: string;
  previous?: Series;
  label: string;
  money: boolean;
  missing: string;
  locale: Locale;
  copy: Dictionary["adminOverview"]["trend"];
};

const compact = new Intl.NumberFormat("en-TZ", { notation: "compact", maximumFractionDigits: 2 });

function tickIndices(count: number, max: number) {
  const length = Math.min(max, count);
  return Array.from({ length }, (_, i) => Math.round(i * (count - 1) / Math.max(1, length - 1)));
}

export function DailyRibbon({ basis, values, dates, previous, money, label, missing, locale, copy }: DailyRibbonProps) {
  const [cursor, setCursor] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const id = useId();
  const last = values.length - 1;
  const index = Math.min(cursor ?? last, last);
  const step = 100 / values.length;
  const center = (i: number) => (i + .5) * step + "%";
  const scale = useMemo(() => ribbonScale(values, previous?.values), [values, previous]);
  const ghost = useMemo(() => previous && trace(previous.values, scale), [previous, scale]);
  const short = useMemo(() => new Intl.DateTimeFormat(locale === "sw" ? "sw-TZ" : "en-GB", {
    timeZone: "UTC", month: "short", day: "numeric",
  }), [locale]);
  const full = useMemo(() => new Intl.DateTimeFormat(locale === "sw" ? "sw-TZ" : "en-GB", {
    timeZone: "UTC", dateStyle: "medium",
  }), [locale]);
  const zero = scale.position(0);
  const active = focused || cursor !== null;
  function read(series: Series) {
    const number = series.values[index];
    const date = full.format(new Date(series.dates[index]));
    const amount = number == null ? missing : money ? formatTsh(number) : number.toLocaleString("en-TZ");
    const day = series.dates[index];
    const href = `/admin/orders?by=${basis}&from=${day}&to=${day}`;
    const figure = number == null || cursor !== null ? amount : <Figure value={number} kind={money ? "money" : undefined}/>;
    return { date, amount, href, figure };
  }
  const selected = read({ values, dates });
  const prior = previous && read(previous);
  const spoken = [selected.date, selected.amount, ...(prior ? [copy.previous, prior.date, prior.amount] : [])].join(", ");

  function move(event: KeyboardEvent<HTMLDivElement>) {
    let next = index;
    switch (event.key) {
      case "ArrowLeft": case "ArrowDown": next--; break;
      case "ArrowRight": case "ArrowUp": next++; break;
      case "Home": next = 0; break;
      case "End": next = last; break;
      default: return;
    }
    event.preventDefault();
    setCursor(Math.max(0, Math.min(last, next)));
  }

  function point(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const i = Math.floor((event.clientX - box.left) / box.width * values.length);
    setCursor(Math.max(0, Math.min(last, i)));
  }

  const smallTicks = tickIndices(values.length, 3);
  return <div className={styles.daily} data-money={money}
    onPointerLeave={() => { if (!focused) setCursor(null); }}>
    <div className={styles.readings}>
      <div title={copy.current}><span>{selected.date}</span><Link prefetch={false} href={selected.href}><strong>{selected.figure}</strong></Link></div>
      {prior && <div className={styles.prior} title={copy.previous}><span>{prior.date}</span><Link prefetch={false} href={prior.href}><strong>{prior.figure}</strong></Link></div>}
    </div>
    <span id={id} className="sr-only">{copy.instructions}</span>
    {/* Some browser accessibility trees expose only the numeric slider position. */}
    <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {focused ? spoken : ""}
    </span>
    <div className={styles.plot} role="slider" tabIndex={0} aria-label={label}
      aria-describedby={id} aria-valuemin={1} aria-valuemax={values.length} aria-valuenow={index + 1}
      aria-valuetext={spoken} onKeyDown={move}
      onPointerEnter={point} onPointerMove={point} onPointerDown={point}
      onFocus={() => setFocused(true)} onBlur={event => {
        setFocused(false);
        if (!event.currentTarget.parentElement?.contains(event.relatedTarget)) setCursor(null);
      }}>
      {scale.ticks.map(tick => <div key={tick} aria-hidden="true" className={styles.tick}
        data-zero={tick === 0} style={{ top: scale.position(tick) + "%" }}>
        <span>{compact.format(tick)}</span>
      </div>)}
      <div className={styles.series} aria-hidden="true">
        {values.map((value, i) => {
          if (value == null || value === 0) return null;
          const y = scale.position(value);
          return <span key={dates[i] + ":" + basis + ":" + value} className={styles.bar + " admin-chart-bar"} data-loss={value < 0}
            data-active={index === i} style={{ animationDelay: Math.min(i, 6) * 15 + "ms", left: center(i), width: step * .58 + "%",
              top: Math.min(y, zero) + "%", height: Math.abs(zero - y) + "%" }}/>;
        })}
        {ghost && <svg className={styles.ghost} viewBox="0 0 1000 100" preserveAspectRatio="none"
          style={{ left: last ? step / 2 + "%" : 0, width: last ? 100 - step + "%" : "100%" }}>
          <SeriesPath curve={ghost} vectorEffect="non-scaling-stroke" stroke="currentColor"
            strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round" fill="none"/>
        </svg>}
        {ghost?.y.map((y, i) => y != null && (values.length <= 31 || i === index) &&
          <span className={styles.dot} data-active={index === i} key={dates[i]} style={{ left: center(i), top: y + "%" }}/>)}
      </div>
      {active && <div aria-hidden="true" className={styles.guide} style={{ left: center(index) }}/>}
      {tickIndices(values.length, 7).map(i => <span className={styles.date} key={dates[i]}
        aria-hidden="true" data-small={smallTicks.includes(i)} style={{ left: center(i) }}>
        {short.format(new Date(dates[i]))}
      </span>)}
    </div>
  </div>;
}
