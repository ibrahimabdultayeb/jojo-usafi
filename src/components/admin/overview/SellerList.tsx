"use client";

import { useId, useState } from "react";
import Link from "@/components/ui/LoadingLink";
import type { DashboardSeller, Ranking } from "@/lib/admin/dashboard";
import { completedHref } from "@/lib/admin/dashboard-operations";
import type { OverviewRange } from "@/lib/admin/dashboard-range";
import { formatTsh } from "@/lib/admin/format";
import { ActivityRibbon } from "../ActivityRibbon";
import { ContextMeter } from "../ContextMeter";
import { DashboardCard, type Copy } from "./DashboardCard";
import insight from "./insights.module.css";
import styles from "./operations.module.css";

type Props = {
  rankings: Partial<Record<Ranking, DashboardSeller[] | null>>;
  trends: Partial<Record<string, number[]>> | null;
  dates: string[];
  range: OverviewRange;
  period: string;
  t: Copy["sellers"];
  money?: { revenue: string; profit: string; missing: string; covered: string };
  retry: string;
  error: string;
  retryLabel: string;
};

function value(row: DashboardSeller, rank: Ranking, missing: string) {
  const n = row[rank];
  return n == null ? missing : rank === "units" ? n.toLocaleString("en-TZ") : formatTsh(n);
}

export function SellerList({ rankings, trends, dates, range, period, t, money, retry, error, retryLabel }: Props) {
  const [ranking, setRanking] = useState<Ranking>("units");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const id = useId();
  const metrics: Ranking[] = money ? ["units", "revenue", "profit"] : ["units"];
  const rows = rankings[ranking];
  const label = (metric: Ranking) => metric === "units" ? t.units : money?.[metric];
  const controls = money ? <div role="group" className={insight.segment} aria-label={t.rank}>
    {metrics.map(key => <button key={key} type="button" aria-pressed={key === ranking}
      onClick={() => { setRanking(key); setExpanded(null); }}>{label(key)}</button>)}
  </div> : <span className={insight.single}>{t.units}</span>;

  return <DashboardCard title={t.title} className={styles.panel} period={period} action={controls}>
    {!rows ? <p role="status" className={styles.empty}>{error} <a href={retry}>{retryLabel}</a></p>
      : !rows.length ? <p className={styles.empty}>{t.empty}</p>
      : <>
        <ol id={id} className={styles.list}>
          {rows.slice(0, more ? 10 : 5).map(row => {
            const key = row.sku + ":" + row.product_id;
            const open = key === expanded;
            const orders = completedHref(range, { sku: row.sku });
            const stock = money && row.product_id ? "/admin/products/" + encodeURIComponent(row.sku) : null;
            const stockFigure = (title: string, amount: string | number) => {
              const content = <>{title}<strong>{amount}</strong></>;
              return stock ? <Link prefetch={false} href={stock}>{content}</Link> : <span>{content}</span>;
            };
            const points = trends?.[row.sku];
            return <li key={key}>
              <button type="button" className={styles.seller} aria-expanded={open}
                onClick={() => setExpanded(open ? null : key)}>
                <span className={styles.identity}><strong>{row.name}</strong><small>{row.sku}</small></span>
                <ContextMeter share={row.share_pct} label={t.share}/>
                <b><span className="sr-only">{label(ranking)} </span>{value(row, ranking, money?.missing ?? "—")}</b>
                <span aria-hidden="true" className={styles.chevron}/>
              </button>
              {open && <div className={styles.breakdown}>
                <div className={styles.figures}>
                  {metrics.map(metric => <Link key={metric} prefetch={false} href={orders}>
                    {label(metric)}<strong>{value(row, metric, money?.missing ?? "—")}</strong>
                  </Link>)}
                  {stockFigure(t.available, row.available.toLocaleString("en-TZ"))}
                  {stockFigure(t.cover, row.days_of_cover ?? "—")}
                </div>
                {points && dates.length > 1 && <ActivityRibbon values={points} dates={dates}
                  label={t.daily + " · " + row.sku} money={false} missing="—"/>}
                <Link prefetch={false} href={orders}>{t.details} →</Link>
              </div>}
            </li>;
          })}
        </ol>
        {ranking === "profit" && <p className={styles.hint}>{money?.covered}</p>}
        {rows.length > 5 && <button type="button" className={styles.more} aria-controls={id}
          aria-expanded={more} onClick={() => { setMore(!more); setExpanded(null); }}>
          {more ? t.less : t.more}
        </button>}
      </>}
  </DashboardCard>;
}
