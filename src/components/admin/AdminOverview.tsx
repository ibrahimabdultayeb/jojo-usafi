import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import NextLink from "next/link";
import { getProgressWeeks } from "@/lib/admin/progress";
import { getStockForecast } from "@/lib/admin/stock-forecast";
import { getOverviewAlerts } from "@/lib/admin/alert-reader";
import { AlertProvider } from "./overview/AlertProvider";
import { AlertCard } from "./overview/AlertCard";
import { MorningBriefing } from "./overview/MorningBriefing";
import { WeekCard } from "./overview/WeekCard";
import { InfoRow } from "./overview/InfoRow";
import { ChartDay } from "./overview/ChartDay";
import glance from "./overview/glance.module.css";
import { formatPeriod } from "@/lib/admin/format";
import { adminTitle } from "@/lib/admin/page-title";
import { Suspense, type ReactNode } from "react";
import Link from "@/components/ui/LoadingLink";
import { can, type Role } from "@/lib/admin/permissions";
import type { Traffic } from "@/lib/admin/journey";
import { journeyHref } from "@/lib/admin/journey";
import { shopDate } from "@/lib/admin/dashboard-range";
import { actionsFor } from "@/lib/admin/dashboard-metrics";
import { overviewHref, type OverviewRange } from "@/lib/admin/dashboard-range";
import type { DashboardDay, DashboardSummary } from "@/lib/admin/dashboard";
import { getDashboardSales, getDashboardDeliveries, getDemoOrderCount } from "@/lib/admin/dashboard";
import { fill, getDictionary, type Locale } from "@/lib/i18n";
import { ActionCard, BandsSkeleton, InsightSkeleton, Retry } from "./overview/DashboardCard";
import { SalesCards, WebsiteCards, type Trends } from "./overview/KpiCard";
import { DashboardMotion } from "./overview/DashboardMotion";
import { OrderPipeline, Trend } from "./overview/Insights";
import { operationBands } from "./overview/Operations";
import { RangeBand } from "./overview/RangeBand";
import { chartPeriod } from "./charts/period";
import styles from "./overview/overview.module.css";

type OverviewData = {
  role: Role;
  locale: Locale;
  range: OverviewRange;
  traffic: Promise<Traffic | null>;
  summary: Promise<DashboardSummary | null>;
  trends: Trends & { history: Promise<DashboardDay[] | null>; historyRange: OverviewRange };
};

type OverviewSlots = Partial<Record<
  "trend" | "pipeline" | "bestSellers" | "stockWatch" | "deliveries" | "zones" | "payments" | "health", ReactNode
>>;

// Each later band owns its own data/loading boundary. Omitted slots take no space.
export function DashboardBands({ trend, pipeline, bestSellers, stockWatch, deliveries, zones, payments, health }: OverviewSlots) {
  return <>
    {(trend || pipeline) && <div className={`${styles.grid} ${styles.trendRow}`}>{trend}{pipeline}</div>}
    {(bestSellers || stockWatch) && <div className={`${styles.grid} ${styles.pair}`}>{bestSellers}{stockWatch}</div>}
    {deliveries}
    {(zones || payments || health) && <div className={`${styles.grid} ${payments ? styles.thirds : styles.pair}`}>{zones}{payments}{health}</div>}
  </>;
}

async function PageRange({ trends, range, role, locale, today }: OverviewData & { today: string }) {
  const history = chartPeriod(await trends.history, trends.historyRange, role);
  return <RangeBand {...{ history, range, locale, today }}/>;
}

async function DemoNotice({ role, locale, range }: Pick<OverviewData, "role" | "locale" | "range">) {
  const count = await getDemoOrderCount(role);
  const t = getDictionary(locale).adminOverview;
  if (count == null) return <Retry href={overviewHref(range, locale)} t={t}/>;
  if (!count) return null;
  return <p role="status" className={styles.demo}><AdminIcon name="info" size={16}/>
    {fill(t.demoBanner, { count })}
  </p>;
}

async function LiveBands({ role, locale, range, summary: request, trends, traffic, queue, sales, now, weeks }: OverviewData & {
  weeks: ReturnType<typeof getProgressWeeks>;
  queue: ReturnType<typeof getDashboardDeliveries>; sales: ReturnType<typeof getDashboardSales>; now: Date;
}) {
  const t = getDictionary(locale).adminOverview;
  const [summary, deliveries] = await Promise.all([request, queue]);
  const web = getDictionary(locale).journey;
  const actions = summary?.now && actionsFor(role, summary.now);
  const priority = ["confirm", "failed", "prepare", "preparing", "dispatched", "collect"];
  const waiting = actions?.reduce((n, a) => n + (a.key === "collect" ? 0 : a.value!), 0);
  const time = now.toLocaleTimeString("en-GB", { timeZone: "Africa/Dar_es_Salaam", hour: "2-digit", minute: "2-digit" });
  const label = (from: string, to: string) => formatPeriod(from, to, locale);
  const retry = overviewHref(range, locale);
  const empty = summary?.current?.orders === 0 && summary.current.completed_orders === 0;
  const finance = can(role, "analytics.view");

  return <>
    <section aria-labelledby="dashboard-now">
      <div className={styles.heading}>
        <h2 id="dashboard-now">{t.now}</h2>
        {waiting != null && Number.isFinite(waiting) &&
          <p className={styles.live}>{fill(t.snapshot.waiting, { count: waiting, time })}</p>}
        <Link href="/admin/orders">{t.allOrders} <AdminIcon name="arrowRight" size={16} className="inline-block align-text-bottom" /></Link>
      </div>
      {actions ? <>
        <div className={styles.strip}>
          {[...actions].sort((a, b) => priority.indexOf(a.key) - priority.indexOf(b.key)).map(action => <ActionCard snapshot={deliveries?.context} now={now} key={action.key} action={action} t={t} retry={retry}/>)}
        </div>
        {actions.every(a => a.value === 0) && <p className={styles.note}>{t.clear}</p>}
      </> : <Retry href={retry} t={t}/>}
    </section>
    <Suspense fallback={<div className={styles.placeholder} aria-busy="true"/>}>
      <AlertCard t={t.alerts} retry={<Retry href={retry} t={t}/>}/>
    </Suspense>
    <WeekCard weeks={weeks} locale={locale} retry={retry}/>
    <section aria-labelledby="dashboard-performance">
      <div className={styles.heading}>
        <h2 id="dashboard-performance">{web.glance}</h2>
        <p>{label(range.start, range.end)}
          {range.compare && <span> {t.glance.comparing} {label(range.previousStart, range.previousEnd)}</span>}
        </p>
        <NextLink prefetch={false} href={journeyHref(range, locale)}>{web.title} <AdminIcon name="arrowRight" size={16} className="inline-block align-text-bottom" /></NextLink>
      </div>
      <div className={glance.cards}>
        <SalesCards {...{summary, finance, trends, range, locale, role, sales, retry}} today={shopDate(now)}/>
        {finance && <Suspense fallback={<><div className={styles.placeholder}/><div className={styles.placeholder}/></>}>
          <WebsiteCards {...{traffic, range, locale, retry}}/>
        </Suspense>}
      </div>
      <InfoRow {...{ summary, finance, traffic, range, locale, retry }}/>
      {empty && <p className={styles.note}>
        {finance && summary.current.revenue_collected === 0
          ? <>{t.noSales} <Link href="/admin/inventory">{t.stock} <AdminIcon name="arrowRight" size={16} className="inline-block align-text-bottom" /></Link></> : t.noOrders}
      </p>}
    </section>
  </>;
}

export function AdminOverview({ staffId, name, now, slots, ...data }: OverviewData & {
  staffId: string; name: string; now: Date; slots?: OverviewSlots;
}) {
  const { role, locale, range } = data;
  const weeks = getProgressWeeks();
  const queue = getDashboardDeliveries(role);
  const stock = getStockForecast(role);
  const alerts = getOverviewAlerts(role, locale, now, stock);
  const sales = getDashboardSales(range.query, role);
  const t = getDictionary(locale).adminOverview;
  const timeZone = "Africa/Dar_es_Salaam";
  const language = locale === "sw" ? "sw-TZ" : "en-GB";
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "numeric", hourCycle: "h23" }).format(now));
  const greeting = hour < 12 ? t.morning : hour < 17 ? t.afternoon : t.evening;
  // Stable boundaries keep the last resolved cards during a range transition.
  const period = overviewHref(range, locale);
  const day = shopDate(now);
  return <AlertProvider key={staffId + day} request={alerts} staffId={staffId} day={day}>
    <div lang={locale} className={styles.dashboard}>
      <header className={styles.header}>
        <div>
          <time dateTime={now.toISOString()}>{now.toLocaleDateString(language, { timeZone, dateStyle: "full" })}</time>
          <h1>{adminTitle(greeting)}{name.trim() && ", " + adminTitle(name.trim().split(/\s+/)[0])}</h1>
        </div>
      </header>
      <MorningBriefing {...{ locale, role, now, weeks, queue, stock }} summary={data.summary} retry={period}/>
      <Suspense fallback={<div className={glance.band} aria-busy="true"><div className={styles.placeholder}/></div>}>
        <PageRange {...data} today={shopDate(now)}/>
      </Suspense>
      {can(role, "analytics.view") && <Suspense fallback={null}>
        <DemoNotice role={role} locale={locale} range={range}/>
      </Suspense>}
      <ChartDay period={range.start + "/" + range.end}><DashboardMotion period={period}>
        <Suspense fallback={<BandsSkeleton finance={can(role, "analytics.view")}/>}>
          <LiveBands {...data} weeks={weeks} queue={queue} sales={sales} now={now}/>
        </Suspense>
        <DashboardBands {...operationBands(role, range, locale, now, queue, sales, stock)} {...slots}
          trend={<Suspense fallback={<InsightSkeleton/>}>
            <Trend today={shopDate(now)} role={role} range={range} locale={locale} days={data.trends.days} previous={data.trends.previous}/>
          </Suspense>}
          pipeline={<Suspense fallback={<InsightSkeleton pipeline/>}>
            <OrderPipeline summary={data.summary} range={range} locale={locale}/>
          </Suspense>}/>
      </DashboardMotion></ChartDay>
    </div>
  </AlertProvider>;
}
