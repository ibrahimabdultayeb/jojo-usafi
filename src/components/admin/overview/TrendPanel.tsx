"use client";

import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { useState } from "react";
import Link from "next/link";
import { Figure } from "./Figures";
import { Segment } from "../kit/Segment";
import { getDictionary, type Locale } from "@/lib/i18n";
import type { TrendMetric } from "@/lib/admin/dashboard-trend";
import { DailyBars } from "../charts/DailyBars";
import type { ChartPeriod } from "../charts/period";
import { Crossfade } from "../charts/motion";
import { DashboardCard } from "./DashboardCard";
import { useChartDay } from "./ChartDay";
import styles from "./insights.module.css";

const basis = { revenue: "paid", profit: "completed", orders: "placed" };

export function TrendPanel({ periodLabel, current, previous, today, locale, retry }: {
  periodLabel: string; current: ChartPeriod; previous?: ChartPeriod | null;
  today: string; locale: Locale; retry: string;
}) {
  const [choice, setChoice] = useState<TrendMetric>();
  const cursor = useChartDay();
  const { metric, values, best, total } = current.series.find(s => s.metric === choice) ?? current.series[0];
  const { journey, adminOverview: t } = getDictionary(locale);
  const copy = t.trend;
  const caption = { revenue: t.revenue + " · " + journey.paymentBasis,
    orders: journey.placement + " · " + journey.placementBasis, profit: journey.completionBasis };
  const labels = { revenue: t.trendRevenue, orders: t.orders, profit: t.profit };
  const prior = previous?.series.find(s => s.metric === metric);
  const calendar = new Intl.DateTimeFormat(locale === "sw" ? "sw-TZ" : "en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
  function amount(value: number | null, dates: string[], day?: number) {
    if (value === null) return <strong>—</strong>;
    const href = "/admin/orders?by=" + basis[metric] + "&from=" + dates[day ?? 0] + "&to=" + dates[day ?? dates.length - 1];
    return <Link prefetch={false} href={href}><Figure value={value} kind={metric === "orders" ? undefined : "money"}/></Link>;
  }
  const controls = current.series.length > 1 ?
    <Segment size="sm" label={copy.choose} value={metric} onChange={setChoice}
      items={current.series.map(s => ({ value: s.metric, label: labels[s.metric] }))}/> :
    <span className={styles.single}>{labels[metric]}</span>;
  return <DashboardCard className={styles.trend} title={copy.title}
    period={caption[metric] + " · " + periodLabel} action={controls}
    footer={<Crossfade id={[metric, periodLabel, !!prior].join("/")}>
      <div className={styles.stats}>
        <div><span>{copy.total}</span>{amount(total, current.dates)}</div>
        {previous && prior && <div><span>{copy.previous}</span>{amount(prior.total, previous.dates)}</div>}
        <div>
          <span>{copy.best}{best !== null && " · " + calendar.format(new Date(current.dates[best]))}</span>
          {best === null ? <strong>—</strong> : amount(values[best], current.dates, best)}
        </div>
      </div>
    </Crossfade>}>
    <DailyBars {...{ current, previous, metric, locale, today }} {...cursor} retryHref={retry} orderBasis={basis[metric]}/>
    {total === null ? <Link className={styles.hint} href="/admin/products?filter=missing-cost">
      {t.addCosts} <AdminIcon name="arrowRight" size={16}/></Link>
      : best === null ? <p className={styles.hint}>{copy.quiet}</p>
      : metric === "profit" && <p className={styles.hint}>{copy.covered}</p>}
  </DashboardCard>;
}
