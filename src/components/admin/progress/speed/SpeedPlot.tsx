import { motion } from "motion/react";
import { travel, useChartMotion } from "../../charts/motion";
import { chartScale } from "../../charts/geometry";
import type { SpeedWeek, Stage } from "@/lib/admin/order-speed";
import css from "./speed.module.css";

const height = 128;
const inset = 8;
export const centre = (index: number) => (index + .5) * 12.5 + "%";

export function SpeedPlot({ weeks, stage, empty }: {
  weeks: SpeedWeek[]; stage: Stage; empty: string;
}) {
  const tween = useChartMotion() ? { duration: 0 } : travel;
  const values = weeks.map(w => w.stages[stage]);
  if (values.every(v => !v.n)) return <span className={css.empty}>{empty}</span>;
  const { ticks, y } = chartScale(values.map(v => v.median), values.map(v => v.p80));
  const top = (n: number) => inset + y(n, height);

  return <span className={css.art}>
    {ticks.map(tick => <motion.span key={tick} initial={false} animate={{ top: top(tick) }}
      transition={tween} className={css.tick}>{tick}</motion.span>)}
    <svg width="100%" height={height + inset * 2} aria-hidden="true">
      {ticks.map(tick => <motion.line key={tick} initial={false} transition={tween}
        x1={0} x2="100%" animate={{ y1: top(tick), y2: top(tick) }} stroke="var(--admin-line)"/>)}
      {(["p80", "median"] as const).map(key => {
        // Use exactly the same coordinates for straight segments and dots.
        const points = values.map((v, i) => v[key] == null ? null : {
          x: centre(i), y: top(v[key]), partial: weeks[i].cell.state !== "covered",
        });
        return <g key={key} data-series={key} className={css[key]} stroke="currentColor" strokeWidth={2}>
          {points.map((p, i) => {
            const prior = points[i - 1];
            return p && prior && !p.partial && !prior.partial &&
              <motion.line key={i} initial={false} transition={tween} x1={prior.x} x2={p.x}
                animate={{ y1: prior.y, y2: p.y }} strokeDasharray={key === "p80" ? "5 4" : undefined}/>;
          })}
          {points.map((p, i) => p && <motion.circle key={i} data-index={i} initial={false}
            transition={tween} cx={p.x} animate={{ cy: p.y }}
            r={key === "p80" ? 4.5 : 3} fill={p.partial ? "var(--admin-surface)" : "currentColor"}/>)}
        </g>;
      })}
    </svg>
  </span>;
}
