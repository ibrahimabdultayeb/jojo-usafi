"use client";

// Adapted from React Bits Trim Range by David Haz. See THIRD_PARTY_NOTICES.md.
import { afterFontsReady } from "@/components/ui/afterFontsReady";
import { useEffect, useLayoutEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import { motion } from "motion/react";
import { fill, getDictionary, type Locale } from "@/lib/i18n";
import { dayText, seriesFor, type ChartPeriod } from "./period";
import { boundsFor, keyDays, shiftDays, tickIndices, toDates, type Bounds, type DateSpan, type Handle } from "./range";
import { Crossfade, travel, useChartMotion } from "./motion";
import { ChartError } from "./ChartError";
import styles from "./TrimRange.module.css";

export type TrimRangeProps = {
  history: ChartPeriod | null;
  value: DateSpan;
  locale: Locale;
  metric?: "revenue" | "orders";
  /** Controlled preview. Only onCommit should navigate or load data. */
  onChange: (value: DateSpan) => void;
  onCommit?: (value: DateSpan) => void;
  startRef?: Ref<HTMLButtonElement>;
  disabled?: boolean;
  retryHref?: string;
};

export function TrimRange(props: TrimRangeProps) {
  const metric = props.metric ?? (props.history?.series.some(s => s.metric === "revenue") ? "revenue" : "orders");
  const series = seriesFor(props.history, metric);
  const bounds = series && boundsFor(series.dates, props.value);
  if (!series || !bounds) return <ChartError {...props}/>;
  return <Band {...props} bounds={bounds} metric={metric} {...series}
    key={series.dates[0] + "/" + series.dates.length}/>;
}

type Drag = {
  id: number; part: Handle; x: number; width: number; original: Bounds; initial: Bounds; last: Bounds;
};

function same(a: Bounds, b: Bounds) {
  return a[0] === b[0] && a[1] === b[1];
}

function Band({ dates, values, metric, bounds, locale, disabled, onChange, onCommit, startRef }: TrimRangeProps & {
  dates: string[]; values: (number | null)[]; bounds: Bounds;
}) {
  const ruler = useRef<HTMLDivElement>(null);
  // CSS centres ticks on their dates. Recheck the space between translated
  // labels after a font swap, keeping both endpoints on the narrowest plots.
  useLayoutEffect(() => {
    const axis = ruler.current!;
    const measure = () => {
      const ticks = Array.from(axis.children, node => node as HTMLElement)
        .filter(node => node.offsetWidth > 0);
      const boxes = ticks.map(node => node.getBoundingClientRect());
      let right = -Infinity;
      ticks.forEach((node, index) => {
        const box = boxes[index];
        const inside = index > 0 && index < ticks.length - 1;
        const hide = inside && (box.left < right + 6 || box.right > boxes[boxes.length - 1].left - 6);
        node.style.visibility = hide ? "hidden" : "";
        if (!hide) right = box.right;
      });
    };
    measure();
    const stop = afterFontsReady(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(axis);
    return () => { stop(); observer.disconnect(); };
  }, [dates, locale]);
  const [start, finish] = bounds;
  const total = dates.length, length = finish - start;
  const [active, setActive] = useState<Handle | null>(null);
  const drag = useRef<Drag | null>(null);
  const keyboard = useRef<{ timer: number; next: DateSpan } | null>(null);
  const help = useId();
  const reduced = useChartMotion();
  const tween = { ...travel, duration: reduced ? 0 : active ? .09 : travel.duration };
  const pct = (n: number) => n / total * 100 + "%";
  const max = values.reduce<number>((peak, value) => Math.max(peak, value ?? 0), 1);
  const t = getDictionary(locale).adminOverview, c = t.charts;
  const label = metric === "revenue" ? c.historyRevenue : c.historyOrders;
  const date = dayText(locale), long = dayText(locale, true);
  const interval = long(dates[start]) + (length > 1 ? " – " + long(dates[finish - 1]) : "");
  const summary = interval + " · " + fill(length === 1 ? c.oneDay : c.days, { count: length });

  useEffect(() => () => {
    if (keyboard.current) window.clearTimeout(keyboard.current.timer);
  }, []);

  // A preset or an external navigation supersedes any unsettled keystrokes.
  useEffect(() => {
    const pending = keyboard.current;
    if (pending && (disabled || pending.next.start !== dates[start] || pending.next.end !== dates[finish - 1])) {
      window.clearTimeout(pending.timer);
      keyboard.current = null;
    }
  }, [dates, start, finish, disabled]);

  function settle() {
    if (!keyboard.current) return;
    const { timer, next } = keyboard.current;
    window.clearTimeout(timer);
    keyboard.current = null;
    if (!disabled) onCommit?.(next);
  }

  function key(e: KeyboardEvent, part: Handle) {
    if (drag.current || e.altKey || e.metaKey || e.ctrlKey) return;
    const delta = keyDays(e.key, e.shiftKey, total);
    if (delta === null) return;
    e.preventDefault();
    const next = shiftDays(bounds, part, delta, total);
    if (same(next, bounds)) return;
    const span = toDates(dates, next);
    onChange(span);
    if (keyboard.current) window.clearTimeout(keyboard.current.timer);
    keyboard.current = { next: span, timer: window.setTimeout(settle, 300) };
  }

  function down(e: PointerEvent<HTMLDivElement>) {
    if (disabled || drag.current || !e.isPrimary || e.button !== 0) return;
    const box = e.currentTarget.getBoundingClientRect();
    if (!box.width) return;
    settle();
    const at = (e.clientX - box.left) / box.width * total;
    const handle = (e.target as Element).closest<HTMLButtonElement>("[data-trim]");
    const part = handle?.dataset.trim as Handle | undefined
      ?? (at < start ? "start" : at > finish ? "end" : "move");
    const next = handle || part === "move" ? bounds
      : shiftDays(bounds, part, at - (part === "start" ? start : finish), total);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, part, x: e.clientX, width: box.width, original: bounds, initial: next, last: next };
    setActive(part);
    if (!same(next, bounds)) onChange(toDates(dates, next));
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || disabled) return;
    const next = shiftDays(d.initial, d.part, (e.clientX - d.x) / d.width * total, total);
    if (!same(next, d.last)) onChange(toDates(dates, next));
    d.last = next;
  }

  function release(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const cancelled = disabled || e.type !== "pointerup";
    if (!cancelled) move(e);
    drag.current = null;
    setActive(null);
    if (same(d.original, d.last)) return;
    if (cancelled) onChange(toDates(dates, d.original));
    else onCommit?.(toDates(dates, d.last));
  }

  const ticks = tickIndices(total, 9);
  const major = tickIndices(ticks.length, 4);
  return <section className={styles.band} aria-label={t.ranges.label}>
    <strong><Crossfade id={summary}>{summary}</Crossfade></strong>
    <div className={styles.timeline} role="group" aria-label={label}>
      <div ref={ruler} className={styles.ruler} aria-hidden>
        {ticks.map((i, j) => <span key={i} data-major={major.includes(j)} style={{ left: pct(i + .5) }}>
          {date(dates[i])}
        </span>)}
      </div>
      <div className={styles.track} onPointerDown={down} onPointerMove={move}
        onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
        <div className={styles.art} aria-hidden>
          <Crossfade id={reduced ? bounds.join("-") : "selection"}>
            <motion.span className={styles.selection} initial={false}
              animate={{ x: pct(start), scaleX: length / total }} transition={tween}/>
            <span className={styles.samples}>
              {values.map((n, i) => <span key={dates[i]} style={{ transform: "scaleY(" + (n ?? 0) / max + ")" }}>
                <motion.span initial={false} animate={{ opacity: i >= start && i < finish ? 1 : 0 }}
                  transition={{ duration: reduced ? 0 : .18 }}/>
              </span>)}
            </span>
          </Crossfade>
        </div>
        {(["start", "end", "move"] as const).map(part => {
          const first = part === "start", last = part === "end";
          const x = first ? start : last ? finish : (start + finish) / 2;
          return <motion.div key={part} className={styles.boundary} initial={false}
            animate={{ x: pct(x) }} transition={tween}>
            <button type="button" role="slider" data-trim={part} disabled={disabled}
              ref={first ? startRef : undefined} onKeyDown={e => key(e, part)} onBlur={settle}
              aria-label={c[part]} aria-describedby={help}
              aria-valuemin={last ? start + 1 : 1} aria-valuemax={first ? finish : last ? total : total - length + 1}
              aria-valuenow={last ? finish : start + 1}
              aria-valuetext={first ? long(dates[start]) : last ? long(dates[finish - 1]) : interval}>
              {part === "move"
                ? <svg viewBox="0 0 24 12" aria-hidden><path d="M2 6h20M6 2 2 6l4 4m12-8 4 4-4 4"/></svg>
                : <motion.span initial={false} animate={{ scaleX: !reduced && (active === part || active === "move") ? 1.14 : 1 }}
                  transition={tween}><svg viewBox="0 0 12 24" aria-hidden><path d="M4 5v14M8 5v14"/></svg></motion.span>}
            </button>
          </motion.div>;
        })}
      </div>
    </div>
    <div className={styles.help}><b>{label}</b><span id={help}>{c.drag}<span className={styles.keys}>. {c.keys}</span></span></div>
  </section>;
}
