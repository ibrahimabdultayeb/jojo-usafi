import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { getDictionary, type Locale } from "@/lib/i18n";
import { CURRENCY_LABEL, formatTsh } from "@/lib/admin/format";
import { coverage, journeyHref, rate, type Traffic } from "@/lib/admin/journey";
import type { DashboardDay, DashboardSummary, getDashboardSales } from "@/lib/admin/dashboard";
import type { OverviewRange } from "@/lib/admin/dashboard-range";
import type { Role } from "@/lib/admin/permissions";
import { alignDays } from "@/lib/admin/dashboard-trend";
import { chartPeriod } from "../charts/period";
import { Crossfade } from "../charts/motion";
import { CountTo } from "../motion/CountTo";
import { AdminIcon } from "../kit/AdminIcon";
import { CardCover, Figure } from "./Figures";
import { Retry } from "./DashboardCard";
import { valueOf } from "@/lib/admin/progress/index";
import { VerdictBadge } from "./VerdictBadge";
import { kpiVerdict, salesReading, webReading, type Measure, type Reading } from "./kpi";
import { Mini } from "./ChartDay";
import styles from "./glance.module.css";

export type Trends = {
  days: Promise<DashboardDay[] | null>;
  previous: Promise<DashboardDay[] | null> | null;
};
type Common = { locale: Locale; range: OverviewRange; retry: string };
type Sales = ReturnType<typeof getDashboardSales>;

async function Daily({ metric, trends, sales, role, today, label, ...p }: Common & {
  metric: Measure; sales: Sales; trends: Trends; role: Role; today: string; label: string;
}) {
  const { locale, range, retry } = p;
  const t = getDictionary(locale).adminOverview;
  const [rows, prior, grouped] = await Promise.all([
    trends.days, metric === "revenue" ? trends.previous : null, metric === "revenue" ? null : sales,
  ]);
  const current = chartPeriod(rows, range, role);
  if (!current) return <Retry href={retry} t={t} trend/>;
  if (metric === "revenue") {
    const previous = range.compare ? chartPeriod(prior, { ...range, start: range.previousStart }, role) : undefined;
    return <Mini {...{ current, previous, today, locale }} metric="revenue" retryHref={retry}/>;
  }
  // The grouped sales read already contains every completion timestamp.
  const aligned = alignDays(rows, range.start, range.days);
  if (!grouped || !aligned) return <Retry href={retry} t={t} trend/>;
  const values = aligned.map(row => {
    const count = grouped.completions.get(row.day) ?? 0;
    if (metric === "completed") return count;
    return count && row.product_sales != null ? Math.round(row.product_sales / count) : null;
  });
  if (values.every(v => v === null)) return null;
  return <Mini current={null} today={today} locale={locale} metric={metric === "average" ? "revenue" : "orders"}
    readings={{ dates: current.dates, values, label }}/>;
}

function KpiCard({ label, hint, current, previous, href, priorHref, unit, note, mini, incomplete, ...p }: Common & {
  label: string; hint: string; current: Reading; previous: Reading; incomplete?: boolean;
  href: string; priorHref: string; unit?: "money" | "rate"; note?: ReactNode; mini?: ReactNode;
}) {
  const { adminOverview: t, adminProgress, journey: web } = getDictionary(p.locale);
  const money = unit === "money";
  function display(sample: Reading) {
    if (typeof sample === "string") return adminProgress.states[sample];
    const n = sample && valueOf(sample);
    if (n == null) return "—";
    return money ? formatTsh(n) : unit === "rate" ? rate(n) : n.toLocaleString("en-TZ");
  }
  const value = typeof current === "object" ? valueOf(current) : null;
  const comparing = p.range.compare && current !== undefined;
  const verdict = comparing ? kpiVerdict(current, previous, incomplete) : null;
  return <article className={styles.stat} data-kpi={label}>
    <CardCover/>
    <header><h3>{label}</h3><span title={hint} aria-label={hint} role="img"><AdminIcon name="info" size={16}/></span></header>
    {current === undefined ? <Retry t={t} href={p.retry}/> :
      <Link prefetch={false} href={href} className={styles.amount} title={display(current)}>
        {value == null ? <span className={styles.absent}>{display(current)}</span> :
          <>{money && <small>{CURRENCY_LABEL}</small>}
            {unit === "rate" ? <Figure kind="percent" value={value}/> : <CountTo value={value} money={money}/>}</>}
      </Link>}
    <div className={styles.meta}>
      <Crossfade id={verdict ?? "off"}>
        {verdict && <VerdictBadge status={verdict} locale={p.locale}/>}
      </Crossfade>
      {mini}
    </div>
    <div className={styles.foot}>
      {comparing && (previous !== undefined
        ? <Link prefetch={false} href={priorHref}>
          <Crossfade id={display(previous)}>{web.prior} · {display(previous)}</Crossfade>
        </Link> : <Retry t={t} href={p.retry}/>)}
      {current !== undefined && (note ?? (!comparing && hint))}
    </div>
  </article>;
}

export function SalesCards({ summary, finance, trends, sales, role, today, ...p }: Common & {
  summary: DashboardSummary | null; finance: boolean; trends: Trends; sales: Sales; role: Role; today: string;
}) {
  const { adminOverview: t, journey: web } = getDictionary(p.locale);
  const { range } = p;
  function card(metric: Measure, label: string) {
    const paid = metric === "revenue";
    const path = "/admin/orders?by=" + (paid ? "paid" : "completed");
    return <KpiCard {...p} label={label} hint={paid ? web.paymentBasis : metric === "average" ? t.perOrder : web.completionBasis}
      current={salesReading(metric, summary?.current)} previous={salesReading(metric, summary?.previous)}
      href={path + "&from=" + range.start + "&to=" + range.end}
      priorHref={path + "&from=" + range.previousStart + "&to=" + range.previousEnd}
      unit={paid || metric === "average" ? "money" : undefined}
      mini={summary?.current && metric !== "units" && <Suspense fallback={<span className={styles.pending}/>}>
        <Daily {...p} {...{ role, today, label, trends, sales, metric }}/>
      </Suspense>}/>;
  }
  return <>
    {finance && card("revenue", t.revenue)}
    {card("completed", web.completed)}
    {finance ? card("average", web.average) : card("units", t.glance.units)}
  </>;
}

export async function WebsiteCards({ traffic, ...p }: Common & { traffic: Promise<Traffic | null> }) {
  const report = await traffic;
  const { journey: web, adminOverview: t } = getDictionary(p.locale);
  const r = p.range;
  const current = report && coverage(report, r.query.from, r.query.to);
  const prior = report && coverage(report, r.previousStart + "T00:00:00+03:00", r.query.from);
  const href = journeyHref(r, p.locale);
  const previous = journeyHref({ ...r, preset: "custom", start: r.previousStart, end: r.previousEnd }, p.locale);
  function tile(key: "sessions" | "conversion", section: string) {
    const conversion = key === "conversion";
    const note = report && current?.observed && <>
      {(current.state === "partial" || (r.compare && prior?.state === "partial")) && <p>{web.partial}</p>}
      {conversion && <p>{web.converted} · <Figure value={report.current.sessions_with_order}/></p>}
    </>;
    return <KpiCard {...p} label={web[key]} hint={conversion ? t.glance.conversion : web.trafficDef}
      unit={conversion ? "rate" : undefined} current={webReading(key, report?.current, current)}
      previous={webReading(key, report?.previous, prior)} note={note}
      incomplete={current?.state !== "covered" || prior?.state !== "covered"}
      href={href + section} priorHref={previous + section}/>;
  }
  return <>{tile("sessions", "#sources")}{tile("conversion", "#funnel")}</>;
}
