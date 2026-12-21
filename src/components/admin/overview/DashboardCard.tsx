import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { CardCover, Figure } from "./Figures";
import type { ReactNode } from "react";
import Link from "@/components/ui/LoadingLink";
import type { getDashboardDeliveries } from "@/lib/admin/dashboard";
import { fill, type Dictionary } from "@/lib/i18n";
import { CURRENCY_LABEL, formatPercentValue, formatDelta, formatTsh } from "@/lib/admin/format";
import { deltaPercent, type actionsFor } from "@/lib/admin/dashboard-metrics";
import styles from "./overview.module.css";

export type Copy = Dictionary["adminOverview"];

export function DashboardCard({ title, period, action, children, footer, className = "" }: {
  title: string;
  period?: string;
  action?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return <article className={`${styles.card} ${className}`}>
    <CardCover/>
    <header>
      <div><h3>{title}</h3>{period && <p>{period}</p>}</div>
      {action}
    </header>
    {children}
    {footer && <footer>{footer}</footer>}
  </article>;
}

export function Retry({ href, t, trend = false }: { href: string; t: Copy; trend?: boolean }) {
  return <div role="status" className={trend ? styles.trendError : styles.error}>
    {trend ? t.trendError : t.error} <a href={href}>{t.retry}</a>
  </div>;
}

const glyph = {
  confirm: "toConfirm", failed: "deliveryFailed", prepare: "toPrepare",
  preparing: "preparing", dispatched: "outForDelivery", collect: "toCollect",
} as const;

type Snapshot = NonNullable<Awaited<ReturnType<typeof getDashboardDeliveries>>>["context"];
function contextLine(key: keyof typeof glyph, snapshot: Snapshot | undefined, now: Date, t: Copy) {
  if (!snapshot) return t.error;
  const c = t.snapshot;
  if (key === "collect") return snapshot.collect == null ? t.error : fill(c.collect, { count: snapshot.collect });
  const since = snapshot[key];
  if (!since) return t.error;
  const minutes = Math.floor((now.getTime() - Date.parse(since)) / 60000);
  if (!Number.isFinite(minutes) || minutes < 0) return t.error;
  const age = minutes >= 1440 ? fill(c.days, { count: Math.floor(minutes / 1440) }) :
    [minutes >= 60 && fill(c.hour, { count: Math.floor(minutes / 60) }),
      minutes % 60 && fill(c.minute, { count: minutes % 60 })].filter(Boolean).join(" ") || c.recent;
  return fill(c[key], { number: snapshot.number ?? "", age });
}

export function ActionCard({ action, t, retry, snapshot, now }: {
  action: ReturnType<typeof actionsFor>[number]; t: Copy; retry: string; snapshot?: Snapshot; now: Date;
}) {
  const { key, value, stage } = action;
  if (value == null || !Number.isFinite(value)) return <Retry href={retry} t={t}/>;
  const money = key === "collect";
  const tone = value === 0 ? "neutral" : key === "confirm" ? "warn" : key === "failed" ? "bad" : "neutral";
  return <Link prefetch={false} className={styles.chip} href={"/admin/orders?stage=" + stage}
    data-tone={tone} data-queue={key} title={key === "confirm" ? t.confirmHint : undefined}>
    <span className={styles.queueLabel}><AdminIcon name={glyph[key]} size={16}/>{t.actions[key]}</span>
    <strong>{money && <small>{CURRENCY_LABEL}</small>}
      <Figure value={value} kind={money ? "amount" : undefined}/>
    </strong>
    <span className={styles.context}>{!money && value === 0 ? t.snapshot.none : contextLine(key, snapshot, now, t)}</span>
  </Link>;
}

export function DeltaChip({ href, value, previous, money, percent, t }: {
  href: string;
  value: number; previous: number | null | undefined; money: boolean; percent?: boolean; t: Copy;
}) {
  if (previous == null || !Number.isFinite(previous)) return <span className={styles.delta}>{t.noComparison}</span>;
  const delta = value === previous ? 0 : deltaPercent(value, previous);
  const direction = value > previous ? "up" : value < previous ? "down" : "flat";
  const before = money ? formatTsh(previous) : percent ? formatPercentValue(100 * previous) + "%" : previous.toLocaleString("en-TZ");
  const change = formatDelta(delta, t.noBase);
  return <Link href={href} prefetch={false} className={styles.deltaTarget} title={t.versus + " " + before}>
    <span className={styles.delta} data-direction={direction}>
    {delta !== null && direction !== "flat" && <>
      <AdminIcon name={direction === "up" ? "arrowUp" : "arrowDown"} size={16} className="inline-block align-text-bottom" />
      <span className="sr-only">{direction === "up" ? "+" : "−"}</span>
    </>}
    {delta == null ? change : <Figure kind="delta" value={delta}/>}
    <span className="sr-only"> {t.versus} {before}</span></span>
  </Link>;
}

export function BandsSkeleton({ finance }: { finance: boolean }) {
  return <div className={styles.bands} aria-busy="true" aria-hidden="true">
    <div><div className={styles.heading}><b className={styles.placeholder}/></div>
      <div className={styles.strip}>
        {Array.from({ length: finance ? 6 : 5 }, (_, i) =>
          <div className={styles.chip} key={i}><span className={styles.placeholder}/></div>)}
      </div>
    </div>
    <div><div className={styles.heading}><b className={styles.placeholder}/></div>
      <div className={styles.grid}>
        {Array.from({ length: finance ? 5 : 3 }, (_, i) =>
          <div key={i} className={`${styles.card} ${styles.kpi}`}>
            <div className={styles.placeholder}/>
            <div className={styles.placeholder} style={{ height: 44, width: "90%" }}/>
            <div className={styles.placeholder}/>
            <div className={styles.ribbonPlaceholder}/>
          </div>)}
      </div>
    </div>
  </div>;
}

export function InsightSkeleton({ pipeline = false }: { pipeline?: boolean }) {
  return <div className={styles.card} aria-hidden="true" aria-busy="true" style={{ minHeight: 456 }}>
    <div className={styles.placeholder} style={{ width: "44%", marginBottom: 20 }}/>
    {pipeline ? Array.from({ length: 7 }, (_, i) =>
      <div className={styles.placeholder} key={i} style={{ height: 24, width: "100%", marginBlock: 10 }}/>)
      : <>
        <div className={styles.placeholder} style={{ height: 260, width: "100%" }}/>
        <div className={styles.placeholder} style={{ height: 40, width: "100%", marginTop: "auto" }}/>
      </>}
  </div>;
}

export function QueueSkeleton({ rows = 5 }: { rows?: number }) {
  return <div className={styles.card} aria-busy="true" aria-hidden="true">
    <div className={styles.placeholder} style={{ width: "40%", marginBottom: 20 }}/>
    {Array.from({ length: rows }, (_, i) =>
      <div className={styles.placeholder} key={i} style={{ height: 32, width: "100%", marginBlock: 10 }}/>)}
  </div>;
}
