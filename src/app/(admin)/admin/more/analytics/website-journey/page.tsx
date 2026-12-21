import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import Link from "next/link";
import { JourneyForm, JourneySelect } from "@/components/admin/overview/JourneyControls";
import { Figure } from "@/components/admin/overview/Figures";
import { Appear } from "@/components/admin/motion/Appear";
import { formatPeriod } from "@/lib/admin/format";
import { redirect } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { currentStaff } from "@/lib/admin/authorize";
import { can } from "@/lib/admin/permissions";
import { getServerSupabase } from "@/lib/supabase/server";
import { categoryLabel } from "@/lib/catalogue/category-labels";
import { getDictionary } from "@/lib/i18n";
import { adminCopy, adminLocale } from "@/lib/admin/locale";
import { parseOverviewRange, overviewHref, type OverviewParams } from "@/lib/admin/dashboard-range";
import { getAnalyticsOverview, getAnalyticsSourcesDevices, getAnalyticsTopPages, getAnalyticsSearches,
  getAnalyticsFunnel, getAnalyticsProducts, getAnalyticsCustomers, type AnalyticsFilters } from "@/lib/admin/analytics";
import { coverage, sources, devices, journeyHref, journeyPath, parseFilters, drop, rate, type Coverage } from "@/lib/admin/journey";
import { RangePicker } from "@/components/admin/overview/RangePicker";
import { PROGRESS_PATH } from "@/components/admin/progress/scorecard-model";
import { Retry } from "@/components/admin/overview/DashboardCard";
import { Definitions, JourneyTotals, TotalsRow } from "@/components/admin/overview/JourneySummary";
import css from "@/components/admin/overview/journey.module.css";
import styles from "@/components/admin/overview/overview.module.css";

type Props = { searchParams: Promise<OverviewParams> };
type Row = { label: string; value: number; href?: string };
export async function generateMetadata() {
  return {title:(await adminCopy()).journey.title};
}

async function options(table: "categories" | "delivery_zones") {
  try {
    const db = await getServerSupabase();
    const { data, error } = await db.from(table).select("slug,name").order("name");
    return error ? null : data;
  } catch { return null; }
}

async function productNames() {
  const names = new Map<string,string>();
  try {
    const db = await getServerSupabase();
    const {data} = await db.from("product_shelf").select("sku,display_name,variant_label,pack_size_label");
    for (const p of data ?? []) if (p.sku) names.set(p.sku,
      [p.display_name,p.variant_label,p.pack_size_label].filter(Boolean).join(" "));
  } catch { /* A SKU remains a valid label when the public shelf is unavailable. */ }
  return names;
}

export default async function WebsiteJourney({searchParams}: Props) {
  const [staff, params, locale] = await Promise.all([currentStaff(),searchParams,adminLocale()]);
  if (!staff || !can(staff.role,"orders.view")) redirect("/admin/sign-in");
  const {journey:t,adminOverview:copy,adminProgress:{page:{title:progressTitle}}} = getDictionary(locale);
  const range = parseOverviewRange(params);
  const filters = parseFilters(params);
  const href = (next: AnalyticsFilters = {}) => journeyHref(range,locale,{...filters,...next});
  const query = {...range.query,...filters};
  const [report,groups,pages,searches,funnel,products,buyers,categories,zones,names] = await Promise.all([
    getAnalyticsOverview(query),getAnalyticsSourcesDevices(query),getAnalyticsTopPages(query),
    getAnalyticsSearches(query),getAnalyticsFunnel(query),getAnalyticsProducts(query),getAnalyticsCustomers(query),
    options("categories"),options("delivery_zones"),can(staff.role,"products.view") ? productNames() : null,
  ]);
  const meta = report ?? groups ?? pages ?? searches ?? funnel ?? products ?? buyers;
  const attributed = Boolean(filters.source || filters.device);
  const retry = <Retry href={href()} t={copy}/>;
  const count = (n: number) => <Figure value={n}/>;
  function gate(data: Coverage | null, body: ReactNode, traffic = true) {
    if (!data) return retry;
    const c = coverage(data,query.from,query.to);
    return traffic && !c.observed ? <p className={css.untracked}>{t[c.state]}</p> : body;
  }
  function panel(title: string, body: ReactNode, id?: string) {
    return <section id={id} className={styles.card+" "+css.panel}><h2>{title}</h2><Appear show from="none" className={css.appear}>{body}</Appear></section>;
  }
  function bars(rows: Row[]) {
    const max = Math.max(0,...rows.map(r=>r.value));
    if (!max) return <p>{t.zero}</p>;
    return <ol>{rows.map(({label,value,href},index)=>{
      const line = <><span>{label}</span><b>{count(value)}</b>
        <i aria-hidden="true" style={{"--delay": Math.min(index, 6)*15+"ms", "--size":(100*value/max)+"%"} as CSSProperties}/></>;
      return <li key={index}>{href ? <Link prefetch={false} className={css.row} href={href}>{line}</Link>
        : <div className={css.row}>{line}</div>}</li>;
    })}</ol>;
  }
  function select(key: keyof AnalyticsFilters, choices: {slug:string;name:string}[] | null) {
    const active = filters[key];
    const options = [{ value: "", label: t.all }];
    if (active && !choices?.some(row => row.slug === active)) options.push({ value: active, label: active });
    for (const row of choices ?? []) options.push({ value: row.slug, label: row.name });
    return <JourneySelect name={key} label={t[key]} active={active ?? ""} choices={options}/>;
  }
  function rankings(kind: "products" | "categories") {
    if (!products) return retry;
    return <div className={css.rankings}>{(["views","adds","purchased_units"] as const).map(metric=>{
      const totals = new Map<string,number>();
      for (const row of products[kind]) {
        const key = "sku" in row ? row.sku : row.category ?? "";
        totals.set(key,(totals.get(key) ?? 0)+row[metric]);
      }
      const rows = [...totals].filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0]))
        .slice(0,10).map(([key,value])=>kind==="categories" ? {
          label:key ? categoryLabel({slug:key,name:key},locale) : t.unknown, value,
          href:key ? href({category:key}) : undefined,
        } : {label:names?.get(key) || key,value,href:names ? "/admin/products/"+encodeURIComponent(key) : undefined});
      return <div key={metric}><h3>{t[metric]}</h3>
        {gate(products,bars(rows),metric!=="purchased_units" || attributed)}</div>;
    })}</div>;
  }
  const prefix = locale === "sw" ? "/sw" : "";
  const dates = new URLSearchParams(overviewHref(range,locale).split("?")[1]);
  return <div lang={locale} className={styles.dashboard}>
    <header className={styles.header}>
      <div><span className="flex flex-wrap items-center gap-x-6">
          <Link prefetch={false} className="admin-back" href={overviewHref(range,locale)}><AdminIcon name="arrowLeft" size={16} /> {t.overview}</Link>
          <Link prefetch={false} className="admin-back" href={PROGRESS_PATH}>{progressTitle} <AdminIcon name="arrowRight" size={16} /></Link>
        </span>
        <h1>{t.title}</h1></div>
      <RangePicker period={formatPeriod(range.start, range.end, locale)} range={range} locale={locale} labels={copy.ranges} filters={filters}/>
    </header>
    <section className={styles.card}>
      <JourneyForm key={href()} action={journeyPath}>
        {[...dates].map(([key,value])=><input key={key} type="hidden" name={key} value={value}/>)}
        {select("category",categories?.map(row=>({...row,name:categoryLabel(row,locale)})) ?? null)}
        {select("zone",zones)}
        {select("source",sources.map(slug=>({slug,name:t[slug]})))}
        {select("device",devices.map(slug=>({slug,name:t[slug]})))}
        <button type="submit">{copy.ranges.apply}</button>
        <Link prefetch={false} href={journeyHref(range,locale)}>{t.reset}</Link>
      </JourneyForm>
      {(!categories || !zones) && retry}
      {(filters.zone || attributed) && <p>{t.linked}</p>}
    </section>
    <section id="coverage" className={css.coverage}>
      <div className={styles.heading}><h2>{formatPeriod(range.start, range.end, locale)}</h2>
        {range.compare && <p>{copy.versus} {formatPeriod(range.previousStart, range.previousEnd, locale)}</p>}</div>
      <TotalsRow><JourneyTotals detail {...{range,locale,report,attributed}} role={staff.role} retry={href()}/></TotalsRow>
      <Definitions {...{meta,range,locale}}/>
    </section>
    <div className={css.grid}>
      {panel(t.sources,gate(groups,groups && bars(groups.sources.map(({source,sessions})=>({
        label:t[source as typeof sources[number]] ?? source,value:sessions,href:href({source:source as AnalyticsFilters["source"]}),
      })))),"sources")}
      {panel(t.devices,gate(groups,groups && bars(groups.devices.map(({device,sessions})=>({
        label:t[device as typeof devices[number]] ?? device,value:sessions,href:href({device:device as AnalyticsFilters["device"]}),
      })))))}
    </div>
    {panel(t.funnel,gate(funnel,funnel && <div className={css.funnel}>
      {(["product_view","cart_add","checkout_start","order_placed"] as const).map((step,i)=>
        <div key={step}>{i+1} · {[t.view,t.cart,t.checkout,t.placed][i]}<b>{count(funnel[step])}</b>
          {step!=="order_placed" && <small>{t.loss} · {drop(funnel.drop_off[step],funnel[step])}</small>}</div>)}
    </div>),"funnel")}
    {panel(t.pages,gate(pages,pages && bars(pages.pages.map(row=>({
      label:row.locale.toUpperCase()+" · "+row.path,value:row.sessions,
      href:/^\/[a-z0-9/-]*$/.test(row.path) && !row.path.startsWith("//")
        ? (row.locale === "sw" ? "/sw" : "") + row.path : undefined,
    })))))}
    <div className={css.grid}>
      {panel(t.searches,gate(searches,searches && <>
        <p>{t.total} · {count(searches.total)} · {t.unlabelled} · {count(searches.unlabelled)}</p>
        {searches.top.length || !searches.total ? bars(searches.top.map(row=>({label:row.query,value:row.searches,href:prefix+"/shop?q="+encodeURIComponent(row.query)}))) : null}
      </>))}
      {panel(t.misses,gate(searches,searches && <>
        <p>{t.total} · {count(searches.zero_total)}</p>
        {searches.zero_results.length || !searches.zero_total
          ? bars(searches.zero_results.map(row=>({label:row.query,value:row.searches,href:prefix+"/shop?q="+encodeURIComponent(row.query)}))) : null}
      </>),"searches")}
    </div>
    {panel(t.products,rankings("products"))}
    {panel(t.categories,rankings("categories"))}
    {panel(t.buyers,gate(buyers,buyers && <div className={css.buyers}>
      <div>{t.total}<b>{count(buyers.purchasers)}</b></div>
      <div>{t.fresh}<b>{count(buyers.new_purchasers)}</b></div>
      <div>{t.returning}<b>{count(buyers.returning_purchasers)}</b></div>
      <div>{t.repeat}<b>{buyers.repeat_purchase_rate == null ? rate(null) : <Figure kind="percent" value={buyers.repeat_purchase_rate}/>}</b>
        <small>{count(buyers.repeat_purchasers)} / {count(buyers.purchasers)}</small></div>
    </div>,attributed),"buyers")}
  </div>;
}
