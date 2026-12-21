"use client";

import { AdminIcon } from "../kit/AdminIcon";
import { BarPlot } from "./BarPlot";
import { ChartError } from "./ChartError";
import { Crossfade } from "./motion";
import type { DayChartProps } from "./period";
import { RollingNumber } from "./RollingNumber";
import { useDayChart, type DayChart } from "./useDayChart";
import styles from "./DailyBars.module.css";

export type DailyBarsProps = DayChartProps & { orderBasis?: string };

function Legend({ chart }: { chart: DayChart }) {
  const { now, prior, t, c, today } = chart;
  const values = [...now.values, ...(prior?.values ?? [])];
  return <div className={styles.legend}>
    <span><i aria-hidden/>{t.trend.current}</span>
    {prior && <span><i className={styles.prior} aria-hidden/>{t.trend.previous}</span>}
    {now.dates.includes(today) && <span><i className={styles.partial} aria-hidden/>{c.today}</span>}
    {now.values.some(v => v !== null && v < 0) && <span><i className={styles.loss} aria-hidden/>{c.loss}</span>}
    {values.includes(0) && <span><i className={styles.zero} aria-hidden/>{c.zero}</span>}
    {values.includes(null) && <span><b aria-hidden>×</b>{t.noCost}</span>}
  </div>;
}

function DailyTable({ chart }: { chart: DayChart }) {
  const { now, prior, index, date, amount, label, change, c, t } = chart;
  return <details className={styles.details}>
    <summary><AdminIcon name="chevronRight" size={16}/>{c.table}</summary>
    <table>
      <caption className="kit-sr">{label}</caption>
      <thead><tr>
        <th scope="col">{t.trend.current}</th>
        {prior && <><th scope="col">{t.trend.previous}</th><th scope="col">{c.change}</th></>}
      </tr></thead>
      <tbody>
        {now.dates.map((day, i) => <tr key={day} aria-current={i === index ? "date" : undefined}>
          <th scope="row">{date(day)}<strong>{amount(now.values[i])}</strong></th>
          {prior && <>
            <td>{date(prior.dates[i])}<strong>{amount(prior.values[i])}</strong></td>
            <td>{change(i).text}</td>
          </>}
        </tr>)}
      </tbody>
    </table>
  </details>;
}

export function DailyBars(props: DailyBarsProps) {
  const chart = useDayChart(props);
  if (!chart) return <ChartError {...props}/>;
  const { now, prior, date, index, format, signed, count, change, select, t, c } = chart;
  const diff = change(index);
  const tone = diff.value === null || diff.value === 0 ? undefined : diff.value < 0 ? styles.negative : styles.positive;
  const reading = (series: typeof now, label: string) => {
    const value = series.values[index];
    const day = date(series.dates[index]);
    const amount = <RollingNumber value={value} format={format} empty={t.noCost}/>;
    const iso = series.dates[index];
    return <div>
      <dt><span className="kit-sr">{label} </span><Crossfade id={day}>{day}</Crossfade></dt>
      <dd className={value !== null && value < 0 ? styles.negative : undefined}>
        {props.orderBasis ? <a href={"/admin/orders?by=" + props.orderBasis + "&from=" + iso + "&to=" + iso}>{amount}</a> : amount}
      </dd>
    </div>;
  };

  return <div className={styles.daily}>
    <Crossfade id={props.metric + "/" + !!prior + "/" + now.dates[0] + "/" + count}><Legend chart={chart}/></Crossfade>
    <Crossfade id={String(!!prior)}><dl className={styles.readout}>
      {reading(now, t.trend.current)}
      {prior && <>
        {reading(prior, t.trend.previous)}
        <div>
          <dt>{c.change}</dt>
          <dd className={tone}>
            <span className={styles.change}><RollingNumber value={diff.value} format={signed} empty={t.error}/>
            {diff.pct && <small><Crossfade id={diff.pct}>{diff.pct}</Crossfade></small>}</span>
          </dd>
        </div>
      </>}
    </dl></Crossfade>
    <BarPlot chart={chart}/>
    <div className={styles.tools}>
      <span id={chart.help}>{c.explore}</span>
      <div>
        <button type="button" aria-label={c.back} disabled={index === 0} onClick={() => select(index - 1)}><AdminIcon name="chevronLeft" size={16}/></button>
        <span><RollingNumber value={index + 1}/> / {count}</span>
        <button type="button" aria-label={c.next} disabled={index === count - 1} onClick={() => select(index + 1)}><AdminIcon name="chevronRight" size={16}/></button>
      </div>
    </div>
    <span className="kit-sr" role="status" aria-atomic="true">{chart.slider["aria-valuetext"]}</span>
    {props.previous !== undefined && !prior && <ChartError {...props} comparison/>}
    <DailyTable chart={chart}/>
  </div>;
}
