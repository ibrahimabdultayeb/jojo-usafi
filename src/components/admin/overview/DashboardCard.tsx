import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { CardCover, Figure } from "./Figures";
import type { ReactNode } from "react";
import Link from "@/components/ui/LoadingLink";
import type { Dictionary } from "@/lib/i18n";
import { formatDelta, formatTsh } from "@/lib/admin/format";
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

export function ActionChip({ action, t, retry }: {
  action: ReturnType<typeof actionsFor>[number]; t: Copy; retry: string;
}) {
  const { key, value, stage, tone } = action;
  const hint = key === "confirm" ? t.confirmHint : undefined;
  if (value == null || !Number.isFinite(value)) return <Retry href={retry} t={t}/>;
  return <Link prefetch={false} className={styles.chip} href={"/admin/orders?stage=" + stage}
    data-tone={value === 0 ? "neutral" : tone} title={hint}>
    <strong><Figure value={value} kind={key === "collect" ? "money" : undefined}/></strong>
    {t.actions[key]}{hint && <span className="sr-only"> ({hint})</span>}
  </Link>;
}

export function DeltaChip({ href, value, previous, money, t }: {
  href: string;
  value: number; previous: number | null | undefined; money: boolean; t: Copy;
}) {
  if (previous == null || !Number.isFinite(previous)) return <span className={styles.delta}>{t.noComparison}</span>;
  const delta = value === previous ? 0 : deltaPercent(value, previous);
  const direction = value > previous ? "up" : value < previous ? "down" : "flat";
  const before = money ? formatTsh(previous) : previous.toLocaleString("en-TZ");
  const change = formatDelta(delta, t.noBase);
  return <Link href={href} prefetch={false} className={styles.delta} data-direction={direction} title={t.versus + " " + before}>
    {delta !== null && direction !== "flat" && <>
      <AdminIcon name={direction === "up" ? "arrowUp" : "arrowDown"} size={16} className="inline-block align-text-bottom" />
      <span className="sr-only">{direction === "up" ? "+" : "−"}</span>
    </>}
    {delta == null ? change : <Figure kind="delta" value={delta}/>}
    <span className="sr-only"> {t.versus} {before}</span>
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
