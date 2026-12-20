"use client";

import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { useId, useState, type ReactNode } from "react";
import Link from "@/components/ui/LoadingLink";
import type { DashboardSeller, Ranking } from "@/lib/admin/dashboard";
import { completedHref } from "@/lib/admin/dashboard-operations";
import type { OverviewRange } from "@/lib/admin/dashboard-range";
import { Figure } from "./Figures";
import { glideEvents } from "./DashboardMotion";
import { GlideIndicator } from "../motion/GlideIndicator";
import { Collapse } from "../motion/Collapse";
import { AnimatedList } from "@/components/ui/AnimatedList";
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
  return n == null ? missing : <Figure value={n} kind={rank === "units" ? undefined : "money"}/>;
}

export function SellerList({ rankings, trends, dates, range, period, t, money, retry, error, retryLabel }: Props) {
  const [ranking, setRanking] = useState<Ranking>("units");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const id = useId();
  const metrics: Ranking[] = money ? ["units", "revenue", "profit"] : ["units"];
  const rows = rankings[ranking];
  const label = (metric: Ranking) => metric === "units" ? t.units : money?.[metric];
  const controls = money ? <div role="group" {...glideEvents} className={insight.segment} aria-label={t.rank}>
    <GlideIndicator active={ranking} selector='[aria-pressed="true"]'/>
    {metrics.map(key => <button key={key} type="button" aria-pressed={key === ranking}
      onClick={() => { setRanking(key); setExpanded(null); }}>{label(key)}</button>)}
  </div> : <span className={insight.single}>{t.units}</span>;

  function list(items: DashboardSeller[]) {
    return <AnimatedList items={items} className={styles.list} getKey={row => row.sku + ":" + row.product_id} exit reorder>
      {row => {
        const key = row.sku + ":" + row.product_id;
        const open = key === expanded;
        const orders = completedHref(range, { sku: row.sku });
        const stock = money && row.product_id ? "/admin/products/" + encodeURIComponent(row.sku) : null;
        const stockFigure = (title: string, amount: ReactNode) => {
          const content = <>{title}<strong>{amount}</strong></>;
          return stock ? <Link prefetch={false} href={stock}>{content}</Link> : <span>{content}</span>;
        };
        const points = trends?.[row.sku];
        return <>
          <button type="button" className={styles.seller} aria-expanded={open}
            onClick={() => setExpanded(open ? null : key)}>
            <span className={styles.identity}><strong>{row.name}</strong><small>{row.sku}</small></span>
            <ContextMeter share={row.share_pct} label={t.share}/>
            <b><span className="sr-only">{label(ranking)} </span>{value(row, ranking, money?.missing ?? "—")}</b>
            <span aria-hidden="true" className={styles.chevron}/>
          </button>
          <Collapse open={open}><div className={styles.breakdown}>
            <div className={styles.figures}>
              {metrics.map(metric => <Link key={metric} prefetch={false} href={orders}>
                {label(metric)}<strong>{value(row, metric, money?.missing ?? "—")}</strong>
              </Link>)}
              {stockFigure(t.available, <Figure value={row.available}/>)}
              {stockFigure(t.cover, row.days_of_cover == null ? "—" : <Figure value={row.days_of_cover} kind="plain"/>)}
            </div>
            {points && dates.length > 1 && <ActivityRibbon values={points} dates={dates}
              label={t.daily + " · " + row.sku} money={false} missing="—"/>}
            <Link prefetch={false} href={orders}>{t.details} <AdminIcon name="arrowRight" size={16} className="inline-block align-text-bottom" /></Link>
          </div></Collapse>
        </>;
      }}
    </AnimatedList>;
  }

  return <DashboardCard title={t.title} className={styles.panel} period={period} action={controls}>
    {!rows ? <p role="status" className={styles.empty}>{error} <a href={retry}>{retryLabel}</a></p>
      : !rows.length ? <p className={styles.empty}>{t.empty}</p>
      : <>
        <div id={id}>
          {list(rows.slice(0, 5))}
          {rows.length > 5 && <Collapse open={more} className={styles.extra}>{list(rows.slice(5, 10))}</Collapse>}
        </div>
        {ranking === "profit" && <p className={styles.hint}>{money?.covered}</p>}
        {rows.length > 5 && <button type="button" className={styles.more} aria-controls={id}
          aria-expanded={more} onClick={() => { setMore(!more); setExpanded(null); }}>
          {more ? t.less : t.more}
        </button>}
      </>}
  </DashboardCard>;
}
