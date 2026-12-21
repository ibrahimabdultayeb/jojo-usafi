"use client";

import { useId } from "react";
import { motion } from "motion/react";
import { chartScale, miniPoints } from "@/components/admin/charts/geometry";
import { travel, useChartMotion } from "@/components/admin/charts/motion";
import { dayText } from "@/components/admin/charts/period";
import type { Locale } from "@/lib/i18n";
import type { CoverageState, ShopDate } from "@/lib/admin/progress/index";
import { formatValue, plotValue, type UnitWords } from "./format";
import type { Point, Unit } from "./scorecard-model";
import css from "./progress.module.css";

const NO_DATA: ReadonlySet<CoverageState> = new Set(["untracked", "notTrading", "expired"]);

export type WeekLineLabels = {
  title: string; counted: string; partial: string; noData: string; beforeClean: string; noCost: string;
  states: Record<CoverageState, string>;
};

/**
 * One measure across the loaded weeks, on the shared chart scale and point
 * geometry (`charts/geometry`), so markers sit where the Overview minis put
 * them. Counted weeks are joined dots. Partial weeks are open dots, never
 * joined. Weeks with no data are hatched bands with no point: a gap is never
 * drawn on the zero line. Weeks before clean counting are a grey band.
 */
export function WeekLine({ points, unit, selected, words, locale, labels }: {
  points: Point[]; unit: Unit; selected: ShopDate; words: UnitWords; locale: Locale; labels: WeekLineLabels;
}) {
  const reduced = useChartMotion();
  const hatch = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const tween = reduced ? { duration: 0 } : travel;
  const plotted = points.map(p => p.value === null ? null : plotValue(unit, p.value));
  const scale = chartScale(plotted);
  const solid = miniPoints(points.map((p, i) => p.state === "covered" ? plotted[i] : null), scale);
  const open = miniPoints(points.map((p, i) => p.state === "covered" ? null : plotted[i]), scale);
  const count = points.length, step = count > 1 ? 100 / (count - 1) : 100;
  const band = (i: number) => {
    const from = Math.max(0, (i - .5) * step), to = Math.min(100, (i + .5) * step);
    return { x: from + "%", width: to - from + "%" };
  };
  const at = Math.max(0, points.findIndex(p => p.start === selected));
  const cursor = plotted[at] === null ? null : (points[at].state === "covered" ? solid : open).points[at];
  const short = dayText(locale), long = dayText(locale, true);
  const has = (test: (p: Point) => boolean) => points.some(test);

  return <figure className={css.line}>
    <figcaption>{labels.title}</figcaption>
    <div className={css.plot}>
      <svg width="100%" height="54" overflow="visible" aria-hidden="true">
        <defs>
          <pattern id={hatch} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(125)">
            <rect width="4" height="4" fill="var(--admin-line)"/>
            <rect width="1" height="4" fill="var(--admin-subtle)"/>
          </pattern>
        </defs>
        <rect {...band(at)} y="0" height="54" fill="var(--accent-soft)"/>
        {points.map((p, i) => NO_DATA.has(p.state)
          ? <rect key={"gap-" + p.start} {...band(i)} y="4" height="46" rx="3" fill={`url(#${hatch})`} data-mark={p.state}/>
          : p.state === "beforeClean"
            ? <rect key={"grey-" + p.start} {...band(i)} y="4" height="46" rx="3" fill="var(--admin-track)" data-mark="beforeClean"/>
            : null)}
        <motion.line x1="0" x2="100%" initial={false} animate={{ y1: solid.zero, y2: solid.zero }} transition={tween} stroke="var(--compare)"/>
        {solid.edges.map(({ i, last, point }) => <motion.line key={"edge-" + points[i].start} initial={false}
          animate={{ x1: last.x, x2: point.x, y1: last.y, y2: point.y }} transition={tween}
          stroke="var(--accent)" strokeWidth="2" strokeLinecap="round"/>)}
        {solid.points.map((p, i) => p.value === null ? null : <motion.circle key={"dot-" + points[i].start} initial={false}
          animate={{ cx: p.x, cy: p.y }} transition={tween} r="2.5" fill="var(--accent)" data-mark="counted"/>)}
        {open.points.map((p, i) => p.value === null ? null : <motion.circle key={"open-" + points[i].start} initial={false}
          animate={{ cx: p.x, cy: p.y }} transition={tween} r="3" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.5" data-mark="partial"/>)}
        {cursor && <motion.circle initial={false} animate={{ cx: cursor.x, cy: cursor.y }} transition={tween}
          r="6" stroke="var(--text)" strokeWidth="1.6" fill="none" data-mark="selected"/>}
      </svg>
    </div>
    <div className={css.dates}><span>{short(points[0].start)}</span><span>{short(points[count - 1].start)}</span></div>
    <ul className={css.keys}>
      {has(p => p.state === "covered" && p.value !== null) && <li><i className={css.keyDot}/>{labels.counted}</li>}
      {has(p => p.state !== "covered" && p.value !== null) && <li><i className={css.keyOpen}/>{labels.partial}</li>}
      {has(p => NO_DATA.has(p.state)) && <li><i className={css.fill} data-state="untracked"/>{labels.noData}</li>}
      {has(p => p.state === "beforeClean") && <li><i className={css.fill} data-state="beforeClean"/>{labels.beforeClean}</li>}
    </ul>
    <table className="kit-sr">
      <caption>{labels.title}</caption>
      <tbody>{points.map(p => <tr key={p.start}>
        <th scope="row">{long(p.start)}</th>
        <td>{p.value !== null ? formatValue(unit, p.value, words) : p.unknown ? labels.noCost
          : p.state === "covered" ? "—" : labels.states[p.state]}</td>
      </tr>)}</tbody>
    </table>
  </figure>;
}
