import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { Figure } from "./Figures";
import { Suspense, type ReactNode } from "react";
import Link from "@/components/ui/LoadingLink";
import { formatTsh } from "@/lib/admin/format";
import type { DashboardDay, DashboardPeriod, DashboardSummary } from "@/lib/admin/dashboard";
import { metricSeries, type CompletionCounts, type Metric } from "@/lib/admin/dashboard-metrics";
import type { OverviewRange } from "@/lib/admin/dashboard-range";
import { getDictionary, type Locale } from "@/lib/i18n";
import { ActivityRibbon } from "../ActivityRibbon";
import { DashboardCard, DeltaChip, Retry, type Copy } from "./DashboardCard";
import { CountTo } from "../motion/CountTo";
import styles from "./overview.module.css";

export type Trends = {
  days: Promise<DashboardDay[] | null>;
  completions?: Promise<CompletionCounts | null>;
};

type ChartProps = {
  metric: Metric; trends: Trends; range: OverviewRange; t: Copy; locale: Locale; retry: string;
};

async function Sparkline({ metric, trends, range, t, locale, retry }: ChartProps) {
  const [days, counts] = await Promise.all([trends.days, metric === "average" ? trends.completions : null]);
  const points = metricSeries(metric, days, counts ?? null);
  if (!days || days.length !== range.days || !points) return <Retry href={retry} t={t} trend/>;
  const date = new Intl.DateTimeFormat(locale === "sw" ? "sw-TZ" : "en-GB",
    { day: "numeric", month: "short", timeZone: "UTC" });
  return <ActivityRibbon label={t[metric]} values={points} money={metric !== "orders"}
    dates={days.map(d => date.format(new Date(d.day)))} missing={t.noCost}/>;
}

const field = {
  revenue: "revenue_collected", profit: "gross_profit", orders: "orders", average: "avg_order",
} as const;
const by = { revenue: "paid", profit: "completed", orders: "placed", average: "completed" };

function labelled(template: string, token: string, value: ReactNode) {
  const [before, after] = template.split(token);
  return <span>{before}{value}{after}</span>;
}

function detail(metric: Metric, period: DashboardPeriod, t: Copy): ReactNode {
  switch (metric) {
    case "revenue":
      return period.delivery_fees == null ? t.error : <>{t.fees} <b><Figure kind="money" value={period.delivery_fees}/></b></>;
    case "profit":
      return <>
        {period.margin_pct != null && <span>{t.margin} <b><Figure kind="margin" value={period.margin_pct}/>%</b></span>}
        {period.cost_coverage_pct != null && period.cost_coverage_pct < 100 &&
          <span className={styles.coverage}>{labelled(t.coverage, "{percent}", <Figure kind="margin" value={period.cost_coverage_pct}/>)}</span>}
      </>;
    case "orders":
      return labelled(t.completed, "{count}", <Figure value={period.completed_orders}/>);
    case "average":
      return t.perOrder;
  }
}

export function KpiCard({ summary, ...props }: ChartProps & { summary: DashboardSummary | null }) {
  const { metric, range, retry, t } = props;
  const current = summary?.current;
  const value = current?.[field[metric]];
  const previous = summary?.previous?.[field[metric]];
  const money = metric !== "orders";
  const noCosts = metric === "profit" && current?.cost_coverage_pct === 0;
  const href = `/admin/orders?by=${by[metric]}&from=${range.start}&to=${range.end}`;
  const available = current && value != null && Number.isFinite(value) &&
    (metric !== "profit" || current.cost_coverage_pct != null);
  const exact = value == null ? "" : money ? formatTsh(value) : value.toLocaleString("en-TZ");

  return <DashboardCard className={styles.kpi} title={t[metric]} period={metric === "revenue" ? getDictionary(props.locale).journey.paymentBasis : t.ranges[range.preset]}
    action={range.compare && available && !noCosts &&
      <DeltaChip href={`/admin/orders?by=${by[metric]}&from=${range.previousStart}&to=${range.previousEnd}`}
        value={value} previous={previous} money={money} t={t}/>}>
    {noCosts ? <Link className={styles.costLink} href="/admin/products?filter=missing-cost">{t.addCosts} <AdminIcon name="arrowRight" size={16} className="inline-block align-text-bottom" /></Link>
      : available ? <>
        <Link prefetch={false} className={styles.amount} href={href} title={exact} aria-label={t[metric] + " · " + exact}>
          {money && <small>TSh</small>}
          <CountTo value={value} money={money}/>
        </Link>
        <Link prefetch={false} className={styles.detail}
          href={metric === "orders" ? `/admin/orders?by=completed&from=${range.start}&to=${range.end}` : href}>
          {detail(metric, current, t)}
        </Link>
      </> : <Retry href={retry} t={t}/>}
    {!noCosts && <Suspense fallback={<div className={styles.ribbonPlaceholder}/>}>
      <Sparkline {...props}/>
    </Suspense>}
  </DashboardCard>;
}
