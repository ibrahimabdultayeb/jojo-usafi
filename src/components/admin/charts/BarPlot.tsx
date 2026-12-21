import { afterFontsReady } from "@/components/ui/afterFontsReady";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { barLayout, column } from "./geometry";
import { Crossfade, fade, travel } from "./motion";
import { tickIndices } from "./range";
import type { DayChart } from "./useDayChart";
import styles from "./DailyBars.module.css";

const height = 188;
const compact = new Intl.NumberFormat("en-TZ", { notation: "compact", maximumFractionDigits: 2 });

export function BarPlot({ chart }: { chart: DayChart }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, resize] = useState(640);
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    const node = ref.current!;
    const measure = () => { if (node.clientWidth) resize(node.clientWidth); };
    measure();
    const stop = afterFontsReady(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    const frame = requestAnimationFrame(() => setReady(true));
    return () => { stop(); observer.disconnect(); cancelAnimationFrame(frame); };
  }, []);
  return <div ref={ref} className={styles.plot} {...chart.slider}>
    <Crossfade id={chart.artKey}>
      <Drawing chart={chart} width={width} ready={ready}/>
    </Crossfade>
  </div>;
}

function Drawing({ chart, width, ready }: { chart: DayChart; width: number; ready: boolean }) {
  const { count, index, scale, now, prior, today, short, reduced } = chart;
  const pattern = useId();
  const tween = ready && !reduced ? travel : { duration: 0 };
  const { slot, size, center, x } = barLayout(width, count, !!prior);
  const zero = scale.y(0, height);
  // Thin labels without shifting a date away from its pair. Keep text inside the plot.
  const inset = Math.min(Math.floor((count - 1) / 2), Math.max(0, Math.ceil(22 / slot - .5)));
  const labels = tickIndices(count - 2 * inset, Math.max(2, Math.floor(width / 65))).map(i => i + inset);
  const highlight = column(center(index), Math.min(140, Math.max(2, slot - 2)), height + 8, -8);

  function bar(value: number | null, i: number, earlier: boolean) {
    const day = now.dates[i];
    const id = day + (earlier ? "-prior" : "-current");
    const mid = x(i, earlier);
    const color = earlier ? "var(--compare)" : value !== null && value < 0 ? "var(--negative)" : "var(--accent)";
    const r = Math.min(4, size * .44);
    const mark = { initial: { opacity: 0 }, exit: { opacity: 0 }, transition: tween, strokeWidth: Math.min(1.7, r * .8) };
    if (value === null) {
      const d = `M${mid - r} ${zero - r}l${2*r} ${2*r} M${mid + r} ${zero - r}l${-2*r} ${2*r}`;
      return <motion.path key={id + "-unknown"} {...mark} animate={{ d, opacity: 1 }} data-mark="unknown"
        stroke="var(--warning)" strokeLinecap="round" fill="none"/>;
    }
    if (value === 0) return <motion.circle key={id + "-zero"} {...mark} data-mark="zero"
      animate={{ cx: mid, cy: zero, r, opacity: 1 }} stroke={color} fill="var(--surface)"/>;
    const stripes = !earlier && day === today;
    const flat = column(mid, size, zero, zero);
    return <motion.path key={id} data-day={day} data-series={earlier ? "previous" : "current"}
      initial={{ d: flat, opacity: 0 }} animate={{ d: column(mid, size, zero, scale.y(value, height)), opacity: 1 }}
      variants={{ leave: (baseline: number) => ({
        d: column(mid, size, baseline, baseline), opacity: 0, transition: { ...tween, duration: tween.duration * .8 },
      }) }} exit="leave"
      transition={{ ...tween, delay: tween.duration ? Math.min(i * .006, .06) : 0 }}
      fill={stripes ? "url(#" + pattern + ")" : color} stroke={earlier ? color : "none"}
      strokeWidth={Math.min(1.2, size * .36)} fillOpacity={earlier ? .22 : 1}/>;
  }

  const partial = now.values[now.dates.indexOf(today)];
  // Before the first measurement, fit all SSR marks inside the actual phone width.
  return <svg aria-hidden width="100%" height={height} overflow="visible"
    viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
    <defs>
      <pattern id={pattern} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="6" height="6" fill={partial != null && partial < 0 ? "var(--negative)" : "var(--accent)"}/>
        <rect width="2" height="6" fill="var(--surface)" opacity=".66"/>
      </pattern>
    </defs>
    <motion.path initial={false} animate={{ d: highlight }} transition={tween} fill="var(--accent-soft)"/>
    <AnimatePresence initial={false}>
      {scale.ticks.map(n => <motion.g key={n / (scale.ticks[0] - scale.ticks[1])}
        initial={{ opacity: 0, y: zero }} animate={{ opacity: 1, y: scale.y(n, height) }}
        exit={{ opacity: 0, y: zero }} transition={tween}>
        <line x2={width} stroke={n === 0 ? "var(--compare)" : "var(--grid)"}/>
        <AnimatePresence initial={false}>
          <motion.text key={n} x={-8} y={4} textAnchor="end" initial={{ opacity: 0 }}
            animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade}>{compact.format(n)}</motion.text>
        </AnimatePresence>
      </motion.g>)}
    </AnimatePresence>
    <AnimatePresence initial={false} custom={zero}>
      {now.values.map((v, i) => bar(v, i, false))}
      {prior?.values.map((v, i) => bar(v, i, true))}
    </AnimatePresence>
    <AnimatePresence initial={false}>
      {labels.map(i => <motion.text key={now.dates[i]} data-label-day={now.dates[i]} initial={{ opacity: 0 }} exit={{ opacity: 0 }}
        animate={{ opacity: 1, attrX: center(i) }}
        transition={tween} y={height + 26} textAnchor="middle" className={i === index ? styles.emphasis : undefined}>
        {short(now.dates[i])}
      </motion.text>)}
    </AnimatePresence>
  </svg>;
}
