import { Figure } from "./Figures";
import Link from "next/link";
import { getDictionary, type Locale } from "@/lib/i18n";
import { coverage, journeyHref, rate, salesFor, type Traffic, type Coverage } from "@/lib/admin/journey";
import type { OverviewRange } from "@/lib/admin/dashboard-range";
import type { Role } from "@/lib/admin/permissions";
import { formatPeriod } from "@/lib/admin/format";
import { DashboardCard, Retry } from "./DashboardCard";
import css from "./journey.module.css";

type Props = { range: OverviewRange; locale: Locale; retry: string };
const zone = "Africa/Dar_es_Salaam";
function stamp(date: Date, locale: Locale) {
  return date.toLocaleString(locale === "sw" ? "sw-TZ" : "en-GB", {
    timeZone: zone, dateStyle: "medium", timeStyle: "short",
  });
}

export function Definitions({ range, locale, meta, compact }: Omit<Props,"retry"> & { meta: Coverage | null; compact?: boolean }) {
  const t = getDictionary(locale).journey;
  const c = meta && coverage(meta, range.query.from, range.query.to);
  return <div className={css.meta} data-compact={compact}>
    {c && meta && <div className={css.coverage}>
      {(!compact || c.observed) && <span>{c.state === "partial" && c.since
        ? (Date.parse(meta.retained_from) > Date.parse(meta.tracking_since!) ? t.retained : t.since)
          + " " + stamp(c.since,locale) : t[c.state]}</span>}
      {c.state === "untracked" && meta.tracking_since && <span>{t.since} {stamp(new Date(meta.tracking_since),locale)}</span>}
      {!compact && <div className={css.timeline} aria-hidden="true">
        {c.spans.map((duration,i) => duration > 0 && <i key={i} data-covered={i===1} style={{flex:duration}}/>)}
      </div>}
      {!compact && c.spans[0]+c.spans[2]>0 && <small>{t.missing}</small>}
    </div>}
    <details>
      <summary>{t.definitions}</summary>
      <p>{formatPeriod(range.start, range.end, locale)} · {zone} · {t.refresh} {meta ? stamp(new Date(meta.refreshed_at),locale) : "—"}</p>
      <p>{t.trafficDef}</p><p>{t.salesDef}</p><p>{t.buyerDef}</p>
    </details>
  </div>;
}

export function JourneyTotals({ range, locale, report, role, retry, detail = false, attributed = false }: Props & {
  report: Traffic | null; role: Role; detail?: boolean; attributed?: boolean;
}) {
  const { journey:t, adminOverview:copy } = getDictionary(locale);
  if (!report) return <Retry href={retry} t={copy}/>;
  const current = coverage(report,range.query.from,range.query.to);
  const prior = coverage(report,range.previousStart+"T00:00:00+03:00",range.query.from);
  const sales = salesFor(role,report.current);
  const previous = salesFor(role,report.previous);
  const base = detail ? "" : journeyHref(range,locale);
  function tile(label: string, value: React.ReactNode, before: React.ReactNode, href: string, traffic = false, note?: React.ReactNode) {
    const observed = !traffic || current.observed;
    return <DashboardCard title={label} className={css.tile}>
      <Link prefetch={false} className={observed ? css.value : css.untracked} href={href}>
        {observed ? value : t[current.state]}
      </Link>
      {observed && note && <span>{note}</span>}
      {range.compare && <small>{t.prior} · {traffic && !prior.observed ? t[prior.state]
        : <>{before}{traffic && prior.state === "partial" ? " · "+t.partial : ""}</>}</small>}
    </DashboardCard>;
  }
  const orders = detail ? "#buyers" : "/admin/orders?by=completed&from="+range.start+"&to="+range.end;
  const money = (n?: number | null) => n == null ? "—" : <Figure value={n} kind="money"/>;
  const count = (n: number) => <Figure value={n}/>;
  const conversion = (n: number | null) => n == null ? rate(n) : <Figure value={n} kind="percent"/>;
  return <>
    {tile(t.completed,count(sales.completed),count(previous.completed),orders,attributed,t.completionBasis)}
    {"average" in sales && (sales.average === undefined ? <Retry href={retry} t={copy}/>
      : tile(t.average,money(sales.average),money(previous.average),orders,attributed,t.completionBasis))}
    {tile(t.sessions,count(report.current.sessions),count(report.previous.sessions),base+"#sources",true)}
    {tile(t.conversion,conversion(report.current.conversion),conversion(report.previous.conversion),base+"#funnel",true,
      <Figure prefix={t.converted + " · "} value={report.current.sessions_with_order}/>)}
  </>;
}

export function TotalsRow({ children }: { children: React.ReactNode }) {
  return <div className={css.totals}>{children}</div>;
}
