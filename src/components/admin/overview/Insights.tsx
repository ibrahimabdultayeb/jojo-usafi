import Link from "@/components/ui/LoadingLink";
import type { DashboardDay, DashboardSummary } from "@/lib/admin/dashboard";
import { alignDays, formatStageTime, trendSeries } from "@/lib/admin/dashboard-trend";
import { overviewHref, type OverviewRange } from "@/lib/admin/dashboard-range";
import { can, type Role } from "@/lib/admin/permissions";
import { getDictionary, type Locale } from "@/lib/i18n";
import { DashboardCard, Retry } from "./DashboardCard";
import { TrendPanel } from "./TrendPanel";
import styles from "./insights.module.css";

type Band = { range: OverviewRange; locale: Locale };

// Format once on the server. Browser ICU versions can disagree on range spacing.
export function periodLabel(range: OverviewRange, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "sw" ? "sw-TZ" : "en-GB", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  }).formatRange(new Date(range.start), new Date(range.end));
}

export async function Trend({ range, locale, role, days, previous }: Band & {
  role: Role;
  days: Promise<DashboardDay[] | null>;
  previous: Promise<DashboardDay[] | null> | null;
}) {
  const t = getDictionary(locale).adminOverview;
  const [currentRows, previousRows] = await Promise.all([days, previous]);
  const period = (rows: DashboardDay[] | null, from: string) => {
    const aligned = alignDays(rows, from, range.days);
    if (!aligned) return null;
    const series = trendSeries(aligned, role);
    return series.length ? { series, dates: aligned.map(row => row.day) } : null;
  };
  const current = period(currentRows, range.start);
  const retry = overviewHref(range, locale);
  if (!current) return <DashboardCard title={t.trend.title} className={styles.trend}>
    <Retry t={t} href={retry}/>
  </DashboardCard>;
  const finance = can(role, "analytics.view");
  return <TrendPanel periodLabel={periodLabel(range, locale)} current={current} previous={range.compare ? period(previousRows, range.previousStart) : null}
    labels={finance ? { revenue: t.trendRevenue, profit: t.profit, orders: t.orders } : { orders: t.orders }}
    locale={locale} compare={range.compare} copy={t.trend} retry={retry} retryLabel={t.retry}
    missing={finance ? t.noCost : t.error} costs={finance ? t.addCosts : undefined}/>;
}

export async function OrderPipeline({ range, locale, summary }: Band & {
  summary: Promise<DashboardSummary | null>;
}) {
  const data = await summary;
  const copy = getDictionary(locale).adminOverview;
  const t = copy.pipeline;
  const retry = overviewHref(range, locale);
  const active = ["new", "confirmed", "preparing", "dispatched"] as const;
  const outcomes = ["completed", "failed", "cancelled"] as const;
  const stage = {
    new: "new", confirmed: "confirmed", preparing: "preparing", dispatched: "out_for_delivery",
    completed: "completed", failed: "delivery_failed", cancelled: "cancelled",
  };
  const current = data?.current;
  const now = data?.now;
  const endCounts = { completed: current?.completed_orders, failed: current?.failed, cancelled: current?.cancelled };
  if (!current || !now || !current.median_stage_seconds || active.some(key => !Number.isFinite(now[key])) ||
    outcomes.some(key => !Number.isFinite(endCounts[key]))) {
    return <DashboardCard title={t.title} className={styles.pipeline}><Retry t={copy} href={retry}/></DashboardCard>;
  }

  const counts = { ...now, completed: current.completed_orders, failed: current.failed, cancelled: current.cancelled };
  const medians = current.median_stage_seconds;

  // The queue is a snapshot. Outcomes have a different time window and denominator.
  function rows(keys: typeof active | typeof outcomes) {
    const sum = keys.reduce((total, key) => total + counts[key], 0);
    return <ul className={styles.rows}>{keys.map(key => {
      const count = counts[key];
      const inRange = key === "completed" || key === "failed" || key === "cancelled";
      const seconds = inRange ? null : medians[key];
      const scope = inRange ? `&by=${key}&from=${range.start}&to=${range.end}` : "";
      return <li key={key} data-stage={key}>
        <Link prefetch={false} href={`/admin/orders?stage=${stage[key]}${scope}`}>
          <span>{t[key]}</span>
          <strong>{count.toLocaleString("en-TZ")}</strong>
          {!inRange && <span className={styles.duration} title={seconds == null ? t.noTime : t.medianHint}>
            {formatStageTime(seconds, t)}
            {seconds == null && <span className="sr-only">{t.noTime}</span>}
          </span>}
          <span className={styles.track} aria-hidden="true">
            <span style={{ width: (sum ? 100 * count / sum : 0) + "%" }}/>
          </span>
        </Link>
      </li>;
    })}</ul>;
  }

  return <DashboardCard title={t.title} period={periodLabel(range, locale)} className={styles.pipeline}>
    <div className={styles.group}>
      <span>{t.active}</span>
      <span title={t.medianHint}>{t.median}<span className="sr-only"> · {t.medianHint}</span></span>
    </div>
    {rows(active)}
    <div className={styles.group}>{t.outcomes}</div>
    {rows(outcomes)}
    {[...active, ...outcomes].every(key => counts[key] === 0) && <p className={styles.hint}>{t.quiet}</p>}
  </DashboardCard>;
}
