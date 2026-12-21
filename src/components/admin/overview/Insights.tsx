import { Figure } from "./Figures";
import { formatPeriod } from "@/lib/admin/format";
import Link from "@/components/ui/LoadingLink";
import type { DashboardDay, DashboardSummary } from "@/lib/admin/dashboard";
import { AdminIcon } from "../kit/AdminIcon";
import { PipelineMeter } from "../charts/Meters";
import { chartPeriod } from "../charts/period";
import { formatStageTime } from "@/lib/admin/dashboard-trend";
import { overviewHref, type OverviewRange } from "@/lib/admin/dashboard-range";
import { type Role } from "@/lib/admin/permissions";
import { getDictionary, type Locale } from "@/lib/i18n";
import { DashboardCard, Retry } from "./DashboardCard";
import { TrendPanel } from "./TrendPanel";
import styles from "./insights.module.css";

type Band = { range: OverviewRange; locale: Locale };

// Format once on the server. Browser ICU versions can disagree on range spacing.
export function periodLabel(range: OverviewRange, locale: Locale) {
  return formatPeriod(range.start, range.end, locale);
}

export async function Trend({ range, locale, role, days, previous, today }: Band & {
  role: Role; today: string;
  days: Promise<DashboardDay[] | null>;
  previous: Promise<DashboardDay[] | null> | null;
}) {
  const t = getDictionary(locale).adminOverview;
  const [currentRows, previousRows] = await Promise.all([days, previous]);
  const current = chartPeriod(currentRows, range, role);
  const retry = overviewHref(range, locale);
  if (!current) return <DashboardCard title={t.trend.title} className={styles.trend}>
    <Retry t={t} href={retry}/>
  </DashboardCard>;
  return <TrendPanel periodLabel={periodLabel(range, locale)} {...{ current, today, locale, retry }}
    previous={range.compare ? chartPeriod(previousRows, { ...range, start: range.previousStart }, role) : undefined}/>;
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
  const glyph = { new: "toConfirm", confirmed: "toPrepare", preparing: "preparing", dispatched: "outForDelivery",
    completed: "completed", failed: "deliveryFailed", cancelled: "cancelled" } as const;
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
          <span className={styles.stage}><AdminIcon name={glyph[key]} size={16}/>{t[key]}</span>
          <strong><Figure value={count}/></strong>
          {!inRange && <span className={styles.duration} title={seconds == null ? t.noTime : t.medianHint}>
            {formatStageTime(seconds, t)}
            {seconds == null && <span className="sr-only">{t.noTime}</span>}
          </span>}
          <span className={styles.meter}><PipelineMeter stage={key} count={count} total={sum} locale={locale}/></span>
        </Link>
      </li>;
    })}</ul>;
  }

  return <DashboardCard title={t.title} period={copy.glance.pipeline} className={styles.pipeline}>
    <div className={styles.group}>
      <span>{t.active}</span>
      <span title={t.medianHint}>{t.median}<span className="sr-only"> · {t.medianHint}</span></span>
    </div>
    {rows(active)}
    <div className={styles.group}>{t.outcomes}<span>{periodLabel(range, locale)}</span></div>
    {rows(outcomes)}
    {[...active, ...outcomes].every(key => counts[key] === 0) && <p className={styles.hint}>{t.quiet}</p>}
  </DashboardCard>;
}
