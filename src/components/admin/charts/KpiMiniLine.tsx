"use client";

import { AnimatePresence, motion } from "motion/react";
import type { DayChartProps } from "./period";
import { useDayChart, type DayChart, type MiniReadings } from "./useDayChart";
import { Crossfade, travel } from "./motion";
import { ChartError } from "./ChartError";
import { miniPoints } from "./geometry";
import { RollingNumber } from "./RollingNumber";
import styles from "./KpiMiniLine.module.css";

export type KpiMiniLineProps = DayChartProps & { compact?: boolean; readings?: MiniReadings };

function Line({ chart, showMissingCost }: { chart: DayChart; showMissingCost: boolean }) {
  const { now, index, scale, count, reduced } = chart;
  const { points, edges, zero } = miniPoints(now.values, scale);
  const tween = reduced ? { duration: 0 } : travel;
  const cursor = points[index];
  return <svg width="100%" height="54" overflow="visible" aria-hidden>
    <motion.line x2="100%" initial={false} animate={{ y1: zero, y2: zero }} transition={tween} stroke="var(--compare)"/>
    <AnimatePresence initial={false}>
      {edges.map(({ i, last, point }) => <motion.line key={i}
        initial={{ opacity: 0, x1: last.x, x2: point.x, y1: zero, y2: zero }}
        animate={{ opacity: 1, x1: last.x, x2: point.x, y1: last.y, y2: point.y }}
        exit={{ opacity: 0, y1: zero, y2: zero }} transition={tween}
        stroke="var(--accent)" strokeWidth="2" strokeLinecap="round"/>)}
    </AnimatePresence>
    <AnimatePresence initial={false}>
      {points.map(({ x, y, value }, i) => value === null
        ? showMissingCost && <motion.text key={"gap-" + i} initial={{ opacity: 0 }}
          animate={{ attrX: x, attrY: zero + 4, opacity: 1 }} exit={{ opacity: 0 }} transition={tween}
          textAnchor="middle" fill="var(--warning)">×</motion.text>
        : <motion.circle key={i} data-point={now.dates[i]} initial={{ opacity: 0, cx: x, cy: zero }}
          animate={{ cx: x, cy: y, opacity: 1, r: i === count - 1 ? 4 : 2 }}
          exit={{ opacity: 0, cy: zero }} transition={tween} fill={value < 0 ? "var(--negative)" : "var(--accent)"}/>)}
    </AnimatePresence>
    <motion.circle initial={false} animate={{ cx: cursor.x, cy: cursor.y, opacity: cursor.value === null ? 0 : 1 }} transition={tween}
      r="6" stroke="var(--text)" strokeWidth="1.6" fill="none"/>
  </svg>;
}

export function KpiMiniLine(props: KpiMiniLineProps) {
  const chart = useDayChart(props, true, props.readings);
  if (!chart) return <ChartError {...props}/>;
  const { now, index, count, short, date, format, t, c } = chart;
  const value = now.values[index], last = now.dates[count - 1];
  const selected = date(now.dates[index]);
  return <div className={styles.mini} data-compact={props.compact}>
    <div {...chart.slider} className={styles.plot}>
      <Crossfade id={chart.artKey}><Line chart={chart} showMissingCost={!props.readings}/></Crossfade>
    </div>
    <span className="kit-sr" id={chart.help}>{t.trend.instructions}</span>
    {!props.compact && <div className={styles.dates}>
      <span>{short(now.dates[0])}</span>
      {count > 1 && <span>{last === props.today && c.today + " · "}{short(last)}</span>}
    </div>}
    <div className={styles.reading}>
      <Crossfade id={selected}>{selected}</Crossfade>
      <strong className={value !== null && value < 0 ? styles.loss : undefined}>
        <RollingNumber value={value} format={format} empty={props.readings ? "—" : t.noCost}/>
      </strong>
    </div>
  </div>;
}
