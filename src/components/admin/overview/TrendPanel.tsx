"use client";

import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { createContext, useContext, useState, type ReactNode } from "react";
import Link from "@/components/ui/LoadingLink";
import { Figure } from "./Figures";
import { glideEvents } from "./DashboardMotion";
import { GlideIndicator } from "../motion/GlideIndicator";
import { getDictionary, type Locale } from "@/lib/i18n";
import type { TrendMetric, TrendSeries } from "@/lib/admin/dashboard-trend";
import { ActivityRibbon } from "../ActivityRibbon";
import { DashboardCard, type Copy } from "./DashboardCard";
import styles from "./insights.module.css";

export type PeriodSeries = { dates: string[]; series: TrendSeries[] };
type Props = {
  periodLabel: string;
  current: PeriodSeries;
  previous: PeriodSeries | null;
  compare: boolean;
  locale: Locale;
  copy: Copy["trend"];
  labels: Partial<Record<TrendMetric, string>>;
  retry: string;
  retryLabel: string;
  missing: string;
  costs?: string;
};

const basis = { revenue: "paid", profit: "completed", orders: "placed" };

const Choice = createContext<[TrendMetric | null, (metric: TrendMetric) => void] | null>(null);

// Keep the selected metric when the date controls refresh the streamed series.
export function TrendSelection({ children }: { children: ReactNode }) {
  const state = useState<TrendMetric | null>(null);
  return <Choice.Provider value={state}>{children}</Choice.Provider>;
}

export function TrendPanel({ periodLabel, current, previous, compare, locale, copy, labels, retry, retryLabel, missing, costs }: Props) {
  const [choice, setChoice] = useContext(Choice)!;
  const selected = current.series.find(s => s.metric === choice) ?? current.series[0];
  const { metric, values, best, total } = selected;
  const { journey, adminOverview } = getDictionary(locale);
  const caption = { revenue: adminOverview.revenue + " · " + journey.paymentBasis,
    orders: journey.placement + " · " + journey.placementBasis, profit: journey.completionBasis };
  const prior = previous?.series.find(s => s.metric === metric);
  const money = metric !== "orders";
  const format = (n: number | null) => n == null ? missing : <Figure value={n} kind={money ? "money" : undefined}/>;
  const dates = current.dates;
  const calendar = new Intl.DateTimeFormat(locale === "sw" ? "sw-TZ" : "en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
  const orders = (period: string[], day?: number) => {
    const from = period[day ?? 0];
    const to = period[day ?? period.length - 1];
    return `/admin/orders?by=${basis[metric]}&from=${from}&to=${to}`;
  };
  const controls = current.series.length > 1 ?
    <div {...glideEvents} className={styles.segment} role="group" aria-label={copy.choose}>
      <GlideIndicator active={metric} selector='[aria-pressed="true"]'/>
      {current.series.map(s => <button type="button" key={s.metric}
        aria-pressed={metric === s.metric} onClick={() => setChoice(s.metric)}>{labels[s.metric]}</button>)}
    </div> : <span className={styles.single}>{labels[metric]}</span>;

  return <DashboardCard className={styles.trend} title={copy.title}
    period={periodLabel + " · " + caption[metric]}
    action={controls} footer={<div className={styles.stats}>
      <div>
        <span>{copy.total}</span>
        {total === null ? <strong>—</strong> :
          <Link prefetch={false} href={orders(dates)}>{format(total)}</Link>}
      </div>
      {previous && prior && <div>
        <span>{copy.previous}</span>
        {prior.total === null ? <strong>—</strong> :
          <Link prefetch={false} href={orders(previous.dates)}>{format(prior.total)}</Link>}
      </div>}
      <div>
        <span>{copy.best}{best !== null && " · " + calendar.format(new Date(dates[best]))}</span>
        {best === null ? <strong>—</strong> :
          <Link prefetch={false} href={orders(dates, best)}>{format(values[best])}</Link>}
      </div>
    </div>}>
    <ActivityRibbon daily basis={basis[metric]} label={labels[metric] ?? copy.title} values={values} dates={dates} money={money}
      previous={previous && prior ? { dates: previous.dates, values: prior.values } : undefined}
      copy={copy} locale={locale} missing={missing}/>
    {compare && !prior && <p className={styles.hint} role="status">{copy.unavailable} <a href={retry}>{retryLabel}</a></p>}
    {total === null ? <Link className={styles.hint} href="/admin/products?filter=missing-cost">{costs} <AdminIcon name="arrowRight" size={16} className="inline-block align-text-bottom" /></Link>
      : best === null ? <p className={styles.hint}>{copy.quiet}</p>
      : metric === "profit" && <p className={styles.hint}>{copy.covered}</p>}
  </DashboardCard>;
}
