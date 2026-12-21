import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import Link from "next/link";
import { JourneyForm, JourneySelect, JourneySplit } from "@/components/admin/overview/JourneyControls";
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
  getAnalyticsFunnel, getAnalyticsProducts, getAnalyticsCustomers, getAnalyticsFunnelBy, getAnalyticsProductOpportunities,
  type AnalyticsFilters } from "@/lib/admin/analytics";
import { OPPORTUNITY_RULES, opportunities, type Opportunity } from "@/lib/admin/product-opportunities";
import { ProductTabs } from "@/components/admin/overview/ProductTabs";
import { Badge } from "@/components/admin/ui";
import { adminHref } from "@/lib/admin/dashboard-range";
import { coverage, sources, devices, journeyHref, journeyPath, parseFilters, parseSplit, parseProductTab, drop, rate,
  DEFAULT_SPLIT, FUNNEL_SPLITS, type Coverage, type FunnelSplit, type JourneyState } from "@/lib/admin/journey";
import { checkoutTotal, exitRows, splitRows, UNTAGGED, type SplitRow } from "@/lib/admin/funnel-split";
import { localeName, type Locale } from "@/lib/i18n/config";
import type { Campaign } from "@/lib/analytics/campaign";
import { RangePicker } from "@/components/admin/overview/RangePicker";
import { PROGRESS_PATH } from "@/components/admin/progress/scorecard-model";
import { Retry } from "@/components/admin/overview/DashboardCard";
import { Definitions, JourneyTotals, TotalsRow } from "@/components/admin/overview/JourneySummary";
import { ShareLink } from "@/components/admin/overview/ShareLink";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { CAMPAIGNS } from "@/lib/analytics/campaign";
import { campaignRows, type CampaignRate } from "@/lib/admin/campaigns";
import { RULES } from "@/lib/admin/progress/rules";
import { siteOrigin } from "@/lib/seo/origin";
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

/** Products on the public shelf, for the Share-link helper (S14). */
async function shelfPages() {
  try {
    const db = await getServerSupabase();
    const {data,error} = await db.from("product_shelf").select("slug,display_name,variant_label,pack_size_label").order("display_name");
    if (error) return [];
    return (data ?? []).flatMap(p => p.slug ? [{slug:p.slug,
      name:[p.display_name,p.variant_label,p.pack_size_label].filter(Boolean).join(" ")}] : []);
  } catch { return []; }
}

/** The shop's configured public address, or null so the helper uses its own (local, staging). */
function shareOrigin() {
  try {
    const origin = siteOrigin();
    return origin.configured ? origin.base : null;
  } catch { return null; }
}

export default async function WebsiteJourney({searchParams}: Props) {
  const [staff, params, locale] = await Promise.all([currentStaff(),searchParams,adminLocale()]);
  if (!staff || !can(staff.role,"orders.view")) redirect("/admin/sign-in");
  const {journey:t,adminOverview:copy,adminProgress:{page:{title:progressTitle},verdicts:{tooEarly}}} = getDictionary(locale);
  const range = parseOverviewRange(params);
  const filters = parseFilters(params);
  // "Split by" (S15) is a view choice, not a filter: links and the range keep it.
  const split = parseSplit(params);
  // The Products card's open tab (S16), kept in the address the same way.
  const productTab = parseProductTab(params);
  const state: JourneyState = {...filters,split,products:productTab};
  const href = (next: JourneyState = {}) => journeyHref(range,locale,{...state,...next});
  const query = {...range.query,...filters};
  const [report,groups,pages,searches,funnel,products,buyers,categories,zones,names,shelf,funnelBy,opps] = await Promise.all([
    getAnalyticsOverview(query),getAnalyticsSourcesDevices(query),getAnalyticsTopPages(query),
    getAnalyticsSearches(query),getAnalyticsFunnel(query),getAnalyticsProducts(query),getAnalyticsCustomers(query),
    options("categories"),options("delivery_zones"),can(staff.role,"products.view") ? productNames() : null,
    shelfPages(),getAnalyticsFunnelBy(query,split),getAnalyticsProductOpportunities(query),
  ]);
  const meta = report ?? groups ?? pages ?? searches ?? funnel ?? products ?? buyers;
  // Like source and device, a tagged-link filter limits sales to linked orders.
  const attributed = Boolean(filters.source || filters.device || filters.campaign);
  const retry = <Retry href={href()} t={copy}/>;
  const count = (n: number) => <Figure value={n}/>;
  /* JOURNEY-CALM: a card opens with one short line; its counting rules fold away at the bottom
     under "How this is counted" (as S16's Opportunities), on the heading's left edge. */
  const rule = (template: string) => template.replaceAll("{sessions}", String(RULES.rate.minTotal))
    .replaceAll("{orders}", String(RULES.rate.minExpected));
  const lead = (text: ReactNode) => <p className={css.lead} data-lead>{text}</p>;
  function how(rules: ReactNode[]) {
    return <details className={css.how} data-how><summary data-how-toggle>{t.how}</summary>
      <ul data-how-body>{rules.map((text, i) => <li key={i}>{text}</li>)}</ul></details>;
  }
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
  /* ------------------------------------------------- S16: product opportunities */
  const o = t.opportunities;
  const role = staff.role;
  const flagged = opps ? opportunities(opps) : null;
  const shopDay = new Intl.DateTimeFormat(locale === "sw" ? "sw-TZ" : "en-GB",
    { day: "numeric", month: "short", timeZone: "Africa/Dar_es_Salaam" });
  /** The product admin page; for a product to restock, straight to Receive stock (as the Overview alert). */
  function productHref(row: Opportunity) {
    if (!can(role, "products.view")) return null;
    const page = "/admin/products/" + encodeURIComponent(row.sku);
    return row.flags.includes("outOfStock") && can(role, "products.editStock")
      ? adminHref(page, locale, { receive: "1" }) + "#receive-stock" : adminHref(page, locale);
  }
  function opportunitiesView() {
    if (!opps || !flagged) return retry;
    const { rarelyAdded, outOfStock, removed } = OPPORTUNITY_RULES;
    const r = o.rules;
    const counted = how([
      <>{r.rarelyAdded.replace("{sessions}", String(rarelyAdded.minViewed))}
        {flagged.shop.rate.ok && <> {r.shopRate.replace("{rate}", rate(flagged.shop.rate.rate))}</>}</>,
      r.removed.replace("{removals}", String(removed.minRemovals)).replace("{share}", removed.ofAddsPercent + "%"),
      <>{r.outOfStock.replace("{week}", String(outOfStock.minViewsWeek)).replace("{today}", String(outOfStock.minViewsToday))}
        {!opps.clean_from && <> {r.cleanPending}</>}</>,
      r.check, r.columns, r.quiet,
    ]);
    if (!flagged.rows.length) return <>{lead(o.intro)}<p className={css.none}>{o.none}</p>{counted}</>;
    // Added and Removed are both times, so they read as a pair; the add rate has its own line.
    const figures = (row: Opportunity) => [["viewed", row.viewed], ["added", row.adds], ["removed", row.removals],
      ["bought", row.units], ["inStock", row.available]] as const;
    return <>
      {lead(o.intro)}
      <div className={css.oppHead} aria-hidden="true" data-opp-head><span>{t.share.product}</span>
        {figures(flagged.rows[0]).map(([key]) => <span key={key}>{o[key]}</span>)}</div>
      <AnimatedList as="ol" className={css.opps} resetKey={href()}>{flagged.rows.map(row => {
        const link = productHref(row);
        const week = row.views_7d >= outOfStock.minViewsWeek || row.views_today < outOfStock.minViewsToday;
        return <li key={row.sku} data-sku={row.sku}>
          <div className={css.oppName}>
            {link ? <Link prefetch={false} href={link}>{row.name}</Link> : <span>{row.name}</span>}
            <span className={css.flags}>{row.flags.map(flag =>
              <Badge key={flag} tone={flag === "outOfStock" ? "bad" : "neutral"}>{o.flags[flag]}</Badge>)}</span>
            {row.flags.includes("rarelyAdded") && <small>{o.addedIn.replace("{added}", row.viewed_added.toLocaleString("en-TZ"))
              .replace("{viewed}", row.viewed.toLocaleString("en-TZ"))}</small>}
            {row.flags.includes("outOfStock") && <small>{(week ? o.viewsWeek : o.viewsToday)
              .replace("{count}", (week ? row.views_7d : row.views_today).toLocaleString("en-TZ"))}</small>}
            {row.price_changed_at && <small>{o.priceChanged.replace("{date}", shopDay.format(new Date(row.price_changed_at)))}</small>}
          </div>
          {figures(row).map(([key, value]) => <div key={key} className={css.oppFigure} data-figure={key}>
            <span className={css.figureName}>{o[key]}</span><b>{value === null ? "—" : count(value)}</b>
          </div>)}
        </li>;
      })}</AnimatedList>
      {counted}
    </>;
  }

  /** Why a row shows no rate yet, as a whole sentence per language (plan §3.3). */
  function reason(rate: Extract<CampaignRate,{ok:false}>) {
    const n = rate.count;
    const key = rate.reason === "sessions" ? (n === 1 ? "rateSessionsOne" : "rateSessionsMany")
      : rate.reason === "orders" ? (n === 0 ? "rateOrdersNone" : n === 1 ? "rateOrdersOne" : "rateOrdersMany")
      : n === 1 ? "rateWithoutOne" : "rateWithoutMany";
    return t[key].replace("{count}", n.toLocaleString("en-TZ")).replace("{needed}", String(rate.needed));
  }
  function tagged() {
    if (!groups) return retry;
    // A database without S0c omits the field; S14 needs it, so say so rather than show zero.
    if (!groups.campaigns) return retry;
    const rows = campaignRows(groups.campaigns, report?.current ?? null);
    const hint = lead(t.taggedLead);
    const counted = how([t.taggedRules.base, rule(t.taggedRules.needs)]);
    if (!rows.some(row => row.campaign)) return <>{hint}<p>{t.noTagged}</p>{counted}</>;
    const max = Math.max(...rows.map(row => row.sessions));
    return <>{hint}<AnimatedList as="ol" className={css.campaigns} resetKey={href()}>{rows.map((row,index)=>{
      const line = <>
        <span>{row.campaign ? t.campaigns[row.campaign] : t.untagged}</span><b>{count(row.sessions)}</b>
        <i aria-hidden="true" style={{"--delay": Math.min(index, 6)*15+"ms", "--size":(100*row.sessions/max)+"%"} as CSSProperties}/>
        <small className={css.detail}>
          <span>{t.withOrder} · {count(row.orders)}</span>
          {row.rate.ok ? <span className={css.rate}><Figure kind="percent" value={row.rate.rate}/></span>
            : <span className={css.early}><span>{tooEarly}</span> <span>{reason(row.rate)}</span></span>}
        </small>
      </>;
      return <li key={row.campaign ?? "untagged"}>{row.campaign
        ? <Link prefetch={false} className={css.row} href={href({campaign:row.campaign})}>{line}</Link>
        : <div className={css.row} data-untagged>{line}</div>}</li>;
    })}</AnimatedList>{counted}</>;
  }
  /* ------------------------------------------- S15: split, exits, abandoned checkouts */
  const splitLabels: Record<FunnelSplit,string> = {source:t.source,device:t.device,locale:t.share.language,campaign:t.taggedLink};
  const steps = [t.view,t.cart,t.checkout,t.placed];
  /** A group's name; the reader has already refused any value the split cannot produce. */
  function groupName(value: string) {
    if (split === "source") return t[value as typeof sources[number]];
    if (split === "device") return t[value as typeof devices[number]];
    if (split === "locale") return localeName[value as Locale];
    return value === UNTAGGED ? t.untagged : t.campaigns[value as Campaign];
  }
  const nameOf = (row: SplitRow) => row.group === null ? t.otherGroups : groupName(row.group);
  /** "{count} sessions" with the count drawn like every other number on the page. */
  function sessionsText(n: number) {
    const [before, after] = (n === 1 ? t.sessionsOne : t.sessionsMany).split("{count}");
    return <>{before}{count(n)}{after}</>;
  }
  const includes = (row: SplitRow) => t.includes.replace("{groups}", row.members.map(groupName).join(" · "));
  /** The plan's "Too early to tell" circle; named for screen readers unless words follow it. */
  const mark = (named = true) => named
    ? <span className={css.mark} role="img" aria-label={tooEarly} title={tooEarly}/>
    : <span className={css.mark} aria-hidden="true"/>;
  function splitTable() {
    if (!funnelBy) return retry;
    const rows = splitRows(funnelBy);
    if (!rows.length) return <p>{t.zero}</p>;
    const weak = rows.some(row => row.cells.some(cell => cell.weakest));
    return <>
      {lead(t.splitLead)}
      {!funnelBy.groups.length && <p>{rule(t.splitNone)}</p>}
      <div className={css.splitHead} aria-hidden="true" data-split-head><span>{splitLabels[split]}</span>{steps.map(step=><span key={step}>{step}</span>)}</div>
      <AnimatedList as="ol" className={css.split} resetKey={href()}>{rows.map(row=>
        <li key={row.group ?? "other"} data-group={row.group ?? "other"} data-other={row.group === null || undefined}>
          <div className={css.splitName}>
            <b>{nameOf(row)}</b>
            <small>{sessionsText(row.sessions)}</small>
            {row.members.length > 0 && <small>{includes(row)}</small>}
          </div>
          {row.cells.map((cell,i)=><div key={cell.step} className={css.step} data-step={cell.step} data-weakest={cell.weakest || undefined}>
            <span className={css.stepName}>{steps[i]}</span>
            <span className={css.stepValue}><b>{count(cell.count)}</b>
              {cell.rate.ok ? <span className={css.pct}><Figure kind="percent" value={cell.rate.rate}/></span> : mark()}</span>
            {cell.weakest && <span className={css.weak}>{t.weakest}</span>}
          </div>)}
        </li>)}
      </AnimatedList>
      <p className={css.legend}>
        <span>{mark(false)}{tooEarly}</span>
        {weak && <span><span className={css.weak} aria-hidden="true"/>{t.weakestHint}</span>}
      </p>
      {how([t.splitRules.total, rule(t.splitRules.other), t.splitRules.base, rule(t.splitRules.needs)])}
    </>;
  }
  function exitsList() {
    if (!funnelBy) return retry;
    const {total,rows} = exitRows(funnelBy);
    const hint = lead(t.exitsLead);
    const counted = how([t.exitsRules.base, rule(t.exitsRules.needs)]);
    if (!total) return <>{hint}<p>{t.noExits}</p>{counted}</>;
    const max = Math.max(...rows.map(row => row.sessions));
    return <>{hint}<AnimatedList as="ol" className={css.campaigns} resetKey={href()}>{rows.map((row,index)=>
      <li key={row.path} data-path={row.path}><div className={css.row}>
        <span>{t.exitPages[row.path]}</span><b>{count(row.sessions)}</b>
        <i aria-hidden="true" style={{"--delay": Math.min(index, 6)*15+"ms", "--size":(100*row.sessions/max)+"%"} as CSSProperties}/>
        <small className={css.detail}>{row.share.ok
          ? <span className={css.rate}><Figure kind="percent" value={row.share.rate}/></span>
          : <span className={css.early}><span>{tooEarly}</span></span>}</small>
      </div></li>)}
    </AnimatedList>{counted}</>;
  }
  function abandonedList() {
    if (!funnelBy) return retry;
    const all = checkoutTotal(funnelBy);
    const hint = lead(t.abandonedLead);
    const a = t.abandonedRules;
    const counted = how([a.adds, a.base, rule(a.needs), a.contact]);
    if (!all.reached) return <>{hint}<p>{t.noAbandoned}</p>{counted}</>;
    const rows = [{key:"all",name:t.allSessions,note:null as string | null,checkout:all},
      ...splitRows(funnelBy).map(row => ({key:row.group ?? "other",name:nameOf(row),
        note:row.members.length ? includes(row) : null,checkout:row.checkout}))];
    const max = Math.max(1,all.abandoned);
    return <>{hint}<p className={css.by}>{t.splitBy}: {splitLabels[split]}</p>
      <AnimatedList as="ol" className={css.campaigns} resetKey={href()}>{rows.map((row,index)=>
        <li key={row.key} data-group={row.key}><div className={css.row} data-total={row.key === "all" || undefined}>
          <span>{row.name}</span><b>{count(row.checkout.abandoned)}</b>
          <i aria-hidden="true" style={{"--delay": Math.min(index, 6)*15+"ms", "--size":(100*row.checkout.abandoned/max)+"%"} as CSSProperties}/>
          <small className={css.detail}>
            {row.note && <span className={css.note}>{row.note}</span>}
            <span>{t.reachedCheckout} · {count(row.checkout.reached)}</span>
            {row.checkout.rate.ok
              ? <span>{t.notSent} · <span className={css.rate}><Figure kind="percent" value={row.checkout.rate.rate}/></span></span>
              : <span className={css.early}><span>{tooEarly}</span></span>}
          </small>
        </div></li>)}
    </AnimatedList>{counted}</>;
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
      <RangePicker period={formatPeriod(range.start, range.end, locale)} range={range} locale={locale} labels={copy.ranges} filters={state}/>
    </header>
    <section className={styles.card}>
      <JourneyForm key={href()} action={journeyPath}>
        {[...dates].map(([key,value])=><input key={key} type="hidden" name={key} value={value}/>)}
        {split !== DEFAULT_SPLIT && <input type="hidden" name="split" value={split}/>}
        {productTab === "opportunities" && <input type="hidden" name="products" value={productTab}/>}
        {select("category",categories?.map(row=>({...row,name:categoryLabel(row,locale)})) ?? null)}
        {select("zone",zones)}
        {select("source",sources.map(slug=>({slug,name:t[slug]})))}
        {select("device",devices.map(slug=>({slug,name:t[slug]})))}
        <JourneySelect name="campaign" label={t.taggedLink} active={filters.campaign ?? ""}
          choices={[{value:"",label:t.all},...CAMPAIGNS.map(value=>({value,label:t.campaigns[value]}))]}/>
        <div className={css.actions}>
          <button type="submit">{copy.ranges.apply}</button>
          <Link prefetch={false} href={journeyHref(range,locale,{split,products:productTab})}>{t.reset}</Link>
        </div>
      </JourneyForm>
      {(!categories || !zones) && retry}
      {(filters.zone || attributed) && lead([attributed && t.linkedSales, filters.zone && t.linkedZone].filter(Boolean).join(" "))}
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
    <div className={css.grid}>
      {panel(t.tagged,gate(groups,groups && tagged()),"campaigns")}
      {panel(t.share.title,<ShareLink origin={shareOrigin()} locale={locale} copy={t.share} labels={t.campaigns}
        categories={categories?.map(row=>({slug:row.slug,name:categoryLabel(row,locale)})) ?? []} products={shelf}/>,"share")}
    </div>
    {panel(t.funnel,<>{gate(funnel,funnel && <div className={css.funnel}>
      {(["product_view","cart_add","checkout_start","order_placed"] as const).map((step,i)=>
        <div key={step} data-step={step}>{i+1} · {[t.view,t.cart,t.checkout,t.placed][i]}<b>{count(funnel[step])}</b>
          {step!=="order_placed" && <small>{t.loss} · {drop(funnel.drop_off[step],funnel[step])}</small>}</div>)}
    </div>)}
      <div className={css.splitBar} id="split">
        <h3>{t.splitTitles[split]}</h3>
        <JourneySplit key={split} label={t.splitBy} active={split}
          choices={FUNNEL_SPLITS.map(value=>({value,label:splitLabels[value],href:href({split:value})}))}/>
      </div>
      {gate(funnelBy,funnelBy && splitTable())}
    </>,"funnel")}
    <div className={css.grid}>
      {panel(t.exits,gate(funnelBy,funnelBy && exitsList()),"exits")}
      {panel(t.abandoned,gate(funnelBy,funnelBy && abandonedList()),"abandoned")}
    </div>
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
    {panel(t.products,<ProductTabs label={t.products} labels={{rankings:o.rankings,opportunities:o.tab}} initial={productTab}
      count={flagged?.rows.length} rankings={rankings("products")}
      opportunities={gate(opps,opps && opportunitiesView())}/>,"products")}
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
