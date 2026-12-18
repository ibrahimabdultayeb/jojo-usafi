import Link from "@/components/ui/LoadingLink";
import { can, type Role } from "@/lib/admin/permissions";
import { formatTsh, whenExactly } from "@/lib/admin/format";
import { orderTotals, type OrderStage } from "@/lib/admin/model";
import type { ActivityEntry, AdminSnapshot, AdminZoneRow, StockActivityEntry } from "@/lib/admin/orders";
import type { SyncOverview } from "@/lib/sheets/status";
import { getDictionary, type Locale } from "@/lib/i18n";
import { ActivityRibbon } from "./ActivityRibbon";
import { ContextMeter } from "./ContextMeter";
import { MagicBento, Tile } from "./MagicBento";

export interface OverviewProps {
  name: string;
  role: Role;
  locale: Locale;
  snapshot: AdminSnapshot;
  stock: { available: number; low: number; out: number; missing: number } | null;
  stockActivity: StockActivityEntry[] | null;
  events: ActivityEntry[] | null;
  zones: AdminZoneRow[] | null;
  sync: SyncOverview | null;
  now: string;
}

const action = "flex min-h-11 items-center justify-between gap-3 text-[var(--admin-blue)] hover:underline";
const metric = "text-2xl font-bold tracking-tight tabular-nums";
const stageTone = {
  new: "ink", awaiting_confirmation: "warn", confirmed: "secondary", preparing: "muted",
  out_for_delivery: "subtle", delivery_failed: "bad", completed: "good", cancelled: "bad",
} as const satisfies Record<OrderStage, string>;
const stages = Object.keys(stageTone) as OrderStage[];

export function AdminOverview({ name, role, locale, snapshot, stock, stockActivity, events, zones, sync, now }: OverviewProps) {
  const t = getDictionary(locale).adminOverview;
  const { counts, todayOrders, recent, sales } = snapshot;
  const date = new Date(now);
  const timeZone = "Africa/Dar_es_Salaam";
  const language = locale === "sw" ? "sw-TZ" : "en-GB";
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "numeric", hourCycle: "h23" }).format(date));
  const greeting = hour < 12 ? t.morning : hour < 17 ? t.afternoon : t.evening;
  const products = can(role, "products.view");
  const delivery = can(role, "delivery.manage");
  const catalogue = can(role, "catalogue.sync");
  const last = sync?.lastRun;
  const unavailable = <div role="status"><p>{t.error}</p>
    <a className={action} href={locale === "sw" ? "/admin?lang=sw" : "/admin"}>{t.retry} ↻</a>
  </div>;

  return <div lang={locale} className="admin-page gap-4 text-sm leading-relaxed [overflow-wrap:anywhere]">
    <div className="admin-overview-header">
      <div>
        <p>{date.toLocaleDateString(language, { timeZone, dateStyle: "full" })}</p>
        <h1>{greeting}{name ? `, ${name.trim().split(/\s+/)[0]}` : ""}</h1>
      </div>
      <Link href="/admin/orders" className="admin-link-button">{t.orders} →</Link>
    </div>
    <MagicBento>
      <Tile title={t.today} icon="bag">
        {todayOrders === null ? unavailable : <strong className={metric}>{todayOrders}</strong>}
        <Link href="/admin/orders?stage=awaiting_confirmation" className={action}>
          {t.awaiting_confirmation} <strong>{counts?.awaiting_confirmation ?? "—"}</strong>
        </Link>
      </Tile>
      {can(role, "analytics.view") && <Tile title={t.sales} icon="chart">
        {sales ? <Link href="/admin/more/analytics" className="block hover:underline">
          <strong className={metric}>{formatTsh(sales.todaySalesTzs)}</strong>
          <div className="mt-3 flex flex-wrap gap-x-4 text-slate-700">
            <span>{t.cash} · {formatTsh(sales.cashTzs)}</span>
            <span>{t.digital} · {formatTsh(sales.digitalTzs)}</span>
          </div>
        </Link> : unavailable}
      </Tile>}
      <Tile title={t.links} icon="dashboard">
        <div className="flex flex-wrap gap-x-5">
          <Link className={action} href="/admin/orders?stage=new">{t.new} →</Link>
          <Link className={action} href="/admin/orders?stage=delivery_failed">{t.delivery_failed} →</Link>
          {can(role, "customers.view") && <Link className={action} href="/admin/customers">{t.customers} →</Link>}
          {products && <Link className={action} href="/admin/inventory">{t.inventory} →</Link>}
        </div>
      </Tile>
      <Tile title={t.pipeline} icon="truck">
        {counts ? <ContextMeter empty={t.empty} totalLabel={t.total}
          items={stages.filter(stage => counts[stage] > 0).map(stage => ({
            tone: stageTone[stage], label: t[stage], value: counts[stage], href: "/admin/orders?stage=" + stage,
          }))}/> : unavailable}
      </Tile>
      {products && <Tile title={t.health} icon="store">
        {stock ? <>
          <ContextMeter empty={t.noProducts} totalLabel={t.total} items={[
            { tone: "good", label: t.available, value: stock.available, href: "/admin/products" },
            { tone: "warn", label: t.low, value: stock.low, href: "/admin/products?filter=low-stock" },
            { tone: "bad", label: t.out, value: stock.out, href: "/admin/products?filter=out-of-stock" },
          ]}/>
          {stock.missing > 0 && <Link className={action} href="/admin/products?filter=missing-image">{t.missing} · {stock.missing}</Link>}
        </> : unavailable}
      </Tile>}
      {(delivery || catalogue) && <div className="grid gap-4">
        {delivery && <Tile title={t.zones} icon="mapPin">
          {zones ? <Link href="/admin/more/delivery-zones" className={action}>
            {zones.length ? `${t.active} · ${zones.filter(zone => zone.active).length} / ${zones.length}` : t.noZones} →
          </Link> : unavailable}
        </Tile>}
        {catalogue && <Tile title={t.sync} icon="sync">
          {sync ? <>
            <Link href="/admin/more/catalogue-sync" className={action}>
              {!sync.connected ? t.setup : !last ? t.never : <>
                {last.checkOnly && t.check + " · "}
                {last.status === "applied" ? t.applied : last.status === "failed" ? t.failed :
                  last.status === "in_progress" ? t.running : t.waiting}
              </>} →
            </Link>
            {last && <p>{whenExactly(last.at)}</p>}
            <p className="text-slate-700">{t.conflicts} · {sync.openConflicts}</p>
          </> : unavailable}
        </Tile>}
      </div>}
      <Tile full title={t.events} icon="clock">
        {!events ? unavailable : events.length ?
          <ActivityRibbon key={events[0].at} events={events} caption={t.sample} locale={language}/> : <p>{t.none}</p>}
        <Link className={action} href="/admin/more/activity">{t.view} →</Link>
      </Tile>
      <Tile title={t.recent} icon="package">
        {!recent ? unavailable : recent.length ? recent.map(order =>
          <Link className={action + " flex-wrap border-b border-slate-200 py-2"} key={order.id} href={`/admin/orders/${order.id}`}>
            <span>{order.number} · {order.customer.name}</span>
            <span>{formatTsh(orderTotals(order).total)} · {t[order.stage]}</span>
          </Link>) : <p>{t.empty}</p>}
      </Tile>
      {products && <Tile title={t.movements} icon="store">
        {!stockActivity ? unavailable : stockActivity.length ? stockActivity.map(entry =>
          <div key={entry.id} className="border-b border-slate-200 py-2">
            <strong>{entry.name} · {entry.delta || `${t.reserved} ${entry.reservedDelta}`}</strong>
            <p className="text-slate-700">{entry.reason} · {entry.by} · {whenExactly(entry.at)}</p>
          </div>) : <p>{t.noStock}</p>}
      </Tile>}
    </MagicBento>
  </div>;
}
