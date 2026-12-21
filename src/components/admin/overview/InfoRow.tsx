import Link from "next/link";
import { Suspense } from "react";
import { getDictionary, fill, type Locale } from "@/lib/i18n";
import { CURRENCY_LABEL } from "@/lib/admin/format";
import { coverage, type Traffic } from "@/lib/admin/journey";
import type { DashboardSummary } from "@/lib/admin/dashboard";
import type { OverviewRange } from "@/lib/admin/dashboard-range";
import { Figure } from "./Figures";
import { Retry } from "./DashboardCard";
import { Definitions } from "./JourneySummary";
import styles from "./glance.module.css";

type Props = { range: OverviewRange; locale: Locale; retry: string; traffic: Promise<Traffic | null> };

async function Tracking({ range, locale, retry, traffic }: Props) {
  const meta = await traffic;
  const { adminOverview: t, journey } = getDictionary(locale);
  if (!meta) return <Retry t={t} href={retry}/>;
  const data = coverage(meta, range.query.from, range.query.to);
  const start = Date.parse(range.query.from);
  const days = range.days <= 62 && Array.from({ length: range.days }, (_, i) =>
    data.tracked.some(span => span.start < start + (i + 1) * 86400000 && span.end > start + i * 86400000));
  return <>
    <strong>{days && data.observed ? <>
      <span className={styles.cells} aria-hidden>
        {days.map((covered, i) => <i key={i} data-covered={covered}/>)}
      </span>
      {fill(t.glance.days, { count: days.filter(Boolean).length, total: days.length })}
    </> : data.state === "untracked" ? journey.missing : journey[data.state]}</strong>
    <Definitions range={range} locale={locale} meta={meta} compact/>
  </>;
}

export function InfoRow({ summary, finance, ...p }: Props & { finance: boolean; summary: DashboardSummary | null }) {
  const { adminOverview: t, journey } = getDictionary(p.locale);
  const c = t.glance;
  const current = summary?.current;
  function box(label: string, value: number | undefined, note: string, basis: string, money = true) {
    return <div><h3>{label}</h3>
      {value == null ? <Retry t={t} href={p.retry}/> :
        <Link prefetch={false} href={"/admin/orders?by=" + basis + "&from=" + p.range.start + "&to=" + p.range.end}>
          <strong>{money && <small>{CURRENCY_LABEL}</small>}<Figure value={value} kind={money ? "amount" : undefined}/></strong>
        </Link>}
      <p>{note}</p>
    </div>;
  }
  return <div className={styles.info}>
    {box(c.placements, current?.orders, c.placed, "placed", false)}
    {finance && box(c.sales, current?.product_sales, journey.completionBasis, "completed")}
    {finance && box(t.fees, current?.delivery_fees, c.fees, "paid")}
    <div><h3>{c.tracking}</h3>
      <Suspense fallback={<span className={styles.pending}/>}><Tracking {...p}/></Suspense>
    </div>
  </div>;
}
