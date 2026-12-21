import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { Suspense, type ReactNode } from "react";
import Link from "@/components/ui/LoadingLink";
import {
  getDashboardBestSellers, type getDashboardDeliveries, getDashboardPayments, type getDashboardSales,
  getMissingCosts, getCatalogueImages, type DashboardSeller,
} from "@/lib/admin/dashboard";
import type { getStockForecast } from "@/lib/admin/stock-forecast";
import { forecastFigures, meterDays, reorderHref } from "@/lib/admin/forecast-display";
import { completedHref, sellerForRole, stockWatch } from "@/lib/admin/dashboard-operations";
import { StockMeter } from "../charts/Meters";
import { adminHref, shopDate, overviewHref, type OverviewRange } from "@/lib/admin/dashboard-range";
import { CountLabel, Figure } from "./Figures";
import { can, type Role } from "@/lib/admin/permissions";
import { getSyncOverview } from "@/lib/sheets/status";
import { getDictionary, type Locale } from "@/lib/i18n";
import { DashboardCard, QueueSkeleton, Retry, type Copy } from "./DashboardCard";
import { periodLabel } from "./Insights";
import { QueuePreview, QueueRows } from "./QueuePreview";
import { SellerList } from "./SellerList";
import styles from "./operations.module.css";

type Context = {
  role: Role; range: OverviewRange; locale: Locale; finance: boolean;
  copy: Copy; t: Copy["operations"]; period: string; retry: string;
};
type Stock = { stock: ReturnType<typeof getStockForecast> };
type Sales = { sales: ReturnType<typeof getDashboardSales> };

export function operationBands(role: Role, range: OverviewRange, locale: Locale, now: Date, queue: ReturnType<typeof getDashboardDeliveries>, sales: Sales["sales"], stock: Stock["stock"]) {
  const copy = getDictionary(locale).adminOverview;
  const finance = can(role, "analytics.view");
  const retry = overviewHref(range, locale);
  const props = { role, range, locale, finance, copy, t: copy.operations, period: periodLabel(range, locale), retry };
  const band = (key: string, node: ReactNode, rows = 5) =>
    <Suspense key={key} fallback={<QueueSkeleton rows={rows}/>}>{node}</Suspense>;
  return {
    bestSellers: band("sellers", <BestSellers {...props} stock={stock} sales={sales} today={shopDate(now)}/>),
    stockWatch: band("stock", <StockWatch {...props} stock={stock}/>),
    deliveries: band("deliveries", <Deliveries {...props} queue={queue}/>),
    zones: band("zones", <Zones {...props} sales={sales}/>, 4),
    payments: finance && band("payments", <Payments {...props}/>, 3),
    health: band("health", <Health {...props}/>, finance ? 4 : 2),
  };
}

async function BestSellers({ stock, sales, range, locale, finance, copy, t, period, retry, today }: Context & Sales & Stock & { today: string }) {
  const [units, revenue, profit, grouped, forecast] = await Promise.all([
    getDashboardBestSellers(range.query),
    finance ? getDashboardBestSellers(range.query, "revenue") : null,
    finance ? getDashboardBestSellers(range.query, "profit") : null,
    sales, stock,
  ]);
  // The ranking can change with the range. The expanded cover is always current.
  const cover = new Map(forecast?.rows.map(row => [row.sku, meterDays(row.daysLeft)]));
  const safe = (rows: DashboardSeller[] | null) => rows?.map(row =>
    sellerForRole({ ...row, days_of_cover: cover.get(row.sku) ?? null }, finance)) ?? null;
  const rankings = { units: safe(units), ...(finance ? { revenue: safe(revenue), profit: safe(profit) } : {}) };
  const skus = new Set(Object.values(rankings).flatMap(rows => rows?.map(row => row.sku) ?? []));
  const start = Date.parse(range.start);
  const days = grouped && skus.size ? Array.from({ length: range.days }, (_, i) =>
    new Date(start + i * 86400000).toISOString().slice(0, 10)) : [];
  const trends = grouped && Object.fromEntries(Array.from(skus, sku => {
    const series = grouped.units.get(sku);
    return [sku, series && days.map(day => series.get(day) ?? 0)];
  }));
  return <SellerList {...{ range, period, rankings, trends, retry }} t={copy.sellers}
    dates={days} today={today} locale={locale} error={copy.error} retryLabel={copy.retry}
    money={finance ? { revenue: t.revenue, profit: t.profit, missing: copy.noCost, covered: copy.trend.covered } : undefined}/>;
}

async function StockWatch({ stock, role, copy, t, retry, locale }: Context & Stock) {
  const forecast = await stock;
  const rows = forecast && stockWatch(forecast.rows);
  const manage = can(role, "products.editStock");
  const { adminReorder: labels, admin } = getDictionary(locale);
  return <DashboardCard id="overview-stock" title={t.watch} period={t.velocity} className={styles.panel}
    footer={rows?.length ? t.coverNote : undefined}
    action={<Link prefetch={false} href={reorderHref(locale)}>
      {admin.more.items.reorder.label} <AdminIcon name="arrowRight" size={16}/>
    </Link>}>
    {!forecast || !rows ? <Retry href={retry} t={copy}/> : !rows.length ? <p className={styles.empty}>{t.noStock}</p> :
      <QueuePreview count={rows.length} more={<CountLabel template={t.more} values={{ count: rows.length }}/>} less={t.less}>
        <QueueRows className={styles.list}>
          {rows.map(row => {
            const path = "/admin/products/" + encodeURIComponent(row.sku);
            const { out, runsOut, orderBy, suggested, pace, days, long } = forecastFigures(row, forecast.today, locale);
            const details = <>
              <span className={styles.identity} data-sku={row.sku}>
                <strong>{row.name}</strong><small>{row.sku}{long && " · " + labels.long}</small>
              </span>
              <span className={styles.balance} data-out={out}>
                <AdminIcon name={out ? "outOfStock" : "lowStock"} size={16}/>
                <CountLabel template={t.available} values={{ count: row.available }}/>
              </span>
              <span className={styles.forecast}>
                <span>{labels.pace}<b>{pace}</b></span>
                <span>{labels.runsOut}<b>{runsOut}</b></span>
                <span>{labels.orderBy}<b>{orderBy}</b></span>
                <span>{labels.suggest}<b>{suggested}</b></span>
              </span>
              {!out && <span className={styles.stockMeter}>
                <StockMeter stock={{ available: row.available, days_of_cover: days }} locale={locale}/>
              </span>}
            </>;
            return <li key={row.product_id} className={styles.stock}>
              {manage ? <>
                <Link prefetch={false} className={styles.stockInfo} href={adminHref(path, locale)}>{details}</Link>
                <Link prefetch={false} href={adminHref(path, locale, { receive: "1" }) + "#receive-stock"} className={styles.receive}>
                  {t.receive}<span className="sr-only"> · {row.name}</span>
                </Link>
              </> : <div className={styles.stockInfo}>{details}</div>}
            </li>;
          })}
        </QueueRows>
      </QueuePreview>}
  </DashboardCard>;
}

async function Deliveries({ queue, finance, role, copy, t, retry }: Context & { queue: ReturnType<typeof getDashboardDeliveries> }) {
  const rows = (await queue)?.rows;
  const columns = [t.time, t.order, t.customer, t.zone, t.items, ...(finance ? [t.collect] : []), t.stage];
  return <DashboardCard title={t.delivery} period={t.queue} className={styles.panel}
    action={<Link href="/admin/orders" prefetch={false}>{copy.allOrders} <AdminIcon name="arrowRight" size={16} className="inline-block align-text-bottom" /></Link>}>
    {!rows ? <Retry href={retry} t={copy}/> : !rows.length ? <p className={styles.empty}>{t.noDeliveries}</p> :
      <QueuePreview count={rows.length} more={<CountLabel template={t.more} values={{ count: rows.length }}/>} less={t.less}>
        <table className={styles.deliveries} aria-label={t.delivery}>
          <thead><tr>{columns.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <QueueRows table>{rows.map(row => {
            const href = "/admin/orders/" + row.id;
            return <tr key={row.id}>
              <td data-label={t.time}>{row.time ? <time dateTime={row.time}>{row.time}</time> : t.noTime}</td>
              <th scope="row"><Link href={href} prefetch={false}>{row.number} <AdminIcon name="chevronRight" size={16} className="inline-block align-text-bottom" /></Link></th>
              <td data-label={t.customer}>{row.customerId && can(role, "customers.view")
                ? <Link href={"/admin/customers/" + row.customerId} prefetch={false}>{row.customer}</Link>
                : row.customer}</td>
              <td data-label={t.zone}>{row.zone}</td>
              <td data-label={t.items}><Figure kind="plain" value={row.items}/></td>
              {finance && <td data-label={t.collect}>{row.due == null ? copy.error : <Figure kind="money" value={row.due}/>}</td>}
              <td><span className={styles.stage} data-stage={row.stage}>{copy.pipeline[row.stage]}</span></td>
            </tr>;
          })}</QueueRows>
        </table>
      </QueuePreview>}
  </DashboardCard>;
}

async function Zones({ range, sales, t, copy, retry, finance, period }: Context & Sales) {
  const data = await sales;
  const top = data?.zones[0]?.[1] ?? 0;
  return <DashboardCard title={finance ? t.zones : t.orderZones} period={period} className={styles.panel}>
    {!data ? <Retry href={retry} t={copy}/> : !data.zones.length ? <p className={styles.empty}>{t.noZoneSales}</p> :
      <QueuePreview count={data.zones.length} more={<CountLabel template={t.more} values={{ count: data.zones.length }}/>} less={t.less}>
        <QueueRows>{data.zones.map(([zone, amount]) => <li key={zone}>
          <Link prefetch={false} className={styles.zone} href={completedHref(range, { zone })}>
            {zone}<strong><Figure value={amount} kind={finance ? "money" : undefined}/></strong>
            <span aria-hidden="true"><span style={{ width: (top > 0 ? 100 * amount / top : 0) + "%" }}/></span>
          </Link>
        </li>)}</QueueRows>
      </QueuePreview>}
  </DashboardCard>;
}

async function Payments({ range, role, t, copy, retry, period }: Context) {
  const amounts = await getDashboardPayments(range.query, role);
  const total = amounts && amounts.cash + amounts.digital;
  return <DashboardCard title={t.payments} period={period} className={styles.panel}>
    {!amounts ? <Retry href={retry} t={copy}/> : !total ? <p className={styles.empty}>{t.noPayments}</p> :
      <>
        <div className={styles.mix} aria-hidden="true"><span style={{ width: amounts.cash * 100 / total + "%" }}/></div>
        {(["cash", "digital"] as const).map(method =>
          <Link key={method} prefetch={false} className={styles.payment} data-method={method}
            href={`/admin/orders?by=paid&from=${range.start}&to=${range.end}&method=${method}`}>
            <span>{t[method]}</span>
            <strong><Figure kind="payment" value={amounts[method] / total}/></strong>
            <small><Figure kind="money" value={amounts[method]}/></small>
          </Link>)}
      </>}
  </DashboardCard>;
}

async function Health({ role, t, copy, retry }: Context) {
  const manage = can(role, "catalogue.sync");
  const [images, costs, sync] = await Promise.all([
    getCatalogueImages(), manage ? getMissingCosts(role) : null,
    manage ? getSyncOverview().catch(() => null) : null,
  ]);
  const status = () => {
    if (!sync?.connected) return t.offline;
    const run = sync.lastRun;
    if (!run) return t.never;
    if (run.failed || run.status === "conflict" || run.status === "failed") return t.problem;
    if (run.checkOnly) return t.check;
    if (run.status === "applied" || run.status === "skipped_echo") return t.synced;
    return t.pending;
  };
  const path = "/admin/more/catalogue-sync";
  function row(label: string, value: number | string | null, href: string) {
    const content = <>{label}<strong data-warn={typeof value === "number" ? value > 0 : value !== t.synced}>{typeof value === "number" ? <Figure kind="plain" value={value}/> : value}</strong></>;
    if (value == null) return <div className={styles.check}>{label}<a href={retry}><span className="sr-only">{copy.error} · {label} · </span>{copy.retry}</a></div>;
    return manage ? <Link prefetch={false} className={styles.check} href={href}>{content}</Link>
      : <div className={styles.check}>{content}</div>;
  }
  return <DashboardCard title={t.health} period={copy.now} className={styles.panel}>
    <div className={styles.health}>
      {manage && row(t.sync, sync && status(), path)}
      {manage && row(t.conflicts, sync?.openConflicts ?? null, path)}
      {row(t.images, images?.missing ?? null, "/admin/products?filter=missing-image")}
      {manage && row(t.costs, costs?.size ?? null, "/admin/products?filter=missing-cost")}
    </div>
    {!manage && images && images.total > 0 && <div className={styles.imageTotal}>
      {t.withImages}
      <strong><CountLabel template={t.of} values={{ ready: images.total - images.missing, total: images.total }}/></strong>
      <span aria-hidden="true"><span style={{ width: (1 - images.missing / images.total) * 100 + "%" }}/></span>
    </div>}
    {!manage && <p className={styles.hint}>{t.limited}</p>}
  </DashboardCard>;
}
