import { AnimatedList } from "@/components/ui/AnimatedList";
import { AdminIcon, type AdminIconName } from "@/components/admin/kit/AdminIcon";
import { Rail } from "@/components/admin/charts/Rail";
import { Retry } from "@/components/admin/overview/DashboardCard";
import overview from "@/components/admin/overview/overview.module.css";
import { formatPercentValue, formatTsh } from "@/lib/admin/format";
import type { HolidayId, ShopDate } from "@/lib/admin/progress/index";
import { categoryLabel } from "@/lib/catalogue/category-labels";
import { fill, type Dictionary, type Locale } from "@/lib/i18n";
import type { MoverList, SameTime, SameTimeKey, Split, WeekChanges } from "./changes-model";
import { longDate, unitWords } from "./format";
import { ProgressNumber } from "./ProgressNumber";
import css from "./progress.module.css";

const ICON: Record<SameTimeKey, AdminIconName> = {
  holiday: "placed", published: "publish", price: "products", shown: "showPassword", hidden: "hidePassword",
  zoneFee: "deliveryZones", announcement: "website", promo: "website",
  stockOutOne: "outOfStock", stockOutMany: "outOfStock", stockOutTotalOne: "outOfStock", stockOutTotalMany: "outOfStock",
};

/** "+20%" / "−8%" / "0%": a signed change, never a bare "Better". */
export function signed(change: number) {
  const value = formatPercentValue(Math.abs(change) * 100);
  return (change > 0.0005 ? "+" : change < -0.0005 ? "−" : "") + value + "%";
}

const weekday = (locale: Locale) => {
  const format = new Intl.DateTimeFormat(locale === "sw" ? "sw-TZ" : "en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  return (day: ShopDate) => format.format(new Date(day));
};

export function sameTimeText(t: Dictionary, item: SameTime): string {
  const values = { ...item.values };
  if (typeof values.holiday === "string") values.holiday = t.adminProgress.holidays[values.holiday as HolidayId] ?? values.holiday;
  return fill(t.adminProgress.changes.items[item.key], values);
}

export function splitText(t: Dictionary, s: Split): string {
  const part = Object.fromEntries(s.parts.map(p => [p.key, signed(p.change)]));
  return s.key === "sales"
    ? fill(t.adminProgress.changes.sales, { change: signed(s.change), orders: part.orders, average: part.average })
    : fill(t.adminProgress.changes.website, { change: signed(s.change), visits: part.visits, conversion: part.conversion });
}

function Splits({ splits, t, finance }: { splits: Split[]; t: Dictionary; finance: boolean }) {
  const c = t.adminProgress.changes;
  // Order staff never get the sales break-down, so for them only visits can be missing.
  if (!splits.length) return <p className={css.quiet}>{finance ? c.noSplit : c.noSplitVisits}</p>;
  const share = new Intl.NumberFormat("en-TZ", { style: "percent", maximumFractionDigits: 0 });
  return <div className={css.splits}>
    {splits.map(s => <div key={s.key} className={css.split}>
      <p className={css.splitText} data-align=""><AdminIcon name="progress" size={20}/><span data-text="">{splitText(t, s)}</span></p>
      <p className={css.shareLabel}>{c.share}</p>
      <ul className={css.parts}>
        {s.parts.map(p => <li key={p.key} className={css.part}>
          <span className={css.partName}>{c.parts[p.key]} <b>{signed(p.change)}</b></span>
          <Rail share={p.share} label={`${c.share}: ${c.parts[p.key]}`} text={share.format(p.share)}/>
        </li>)}
      </ul>
    </div>)}
  </div>;
}

function Movers({ title, list, kind, t, locale, finance }: {
  title: string; list: MoverList; kind: "products" | "categories"; t: Dictionary; locale: Locale; finance: boolean;
}) {
  const c = t.adminProgress.changes, p = t.adminProgress.page;
  const words = unitWords(t);
  const empty = list.state === "noBase" ? t.adminProgress.reasons.noHistory
    : list.state === "steady" ? (kind === "products" ? c.steadyProducts : c.steadyCategories)
    : list.state === "tooFew" ? (kind === "products" ? c.tooFewProducts : c.tooFewCategories) : null;
  const name = (m: MoverList["items"][number]) => kind === "products" ? m.name
    : m.slug ? categoryLabel({ slug: m.slug, name: m.name }, locale) : t.journey.unknown;
  return <div className={css.movers}>
    <h3>{title}</h3>
    {empty ? <p className={css.quiet}>{empty}</p> : <>
      <div className={css.moverHead} data-money={finance ? "" : undefined} data-align="" aria-hidden="true">
        <span/><span/><span>{p.thisWeek}</span><span>{p.weekBefore}</span>{finance && <span>{t.adminProgress.metrics.productSales}</span>}
      </div>
      <AnimatedList as="ul" className={css.moverList}>
        {list.items.map(m => <li key={m.id || "none"} className={css.mover} data-money={finance ? "" : undefined} data-align="">
          <AdminIcon name={m.direction === "up" ? "arrowUp" : "arrowDown"} size={16}/>
          <span className={css.moverName} data-text="">{name(m)}
            {m.sales && <small className={css.moverSalesInline}>{formatTsh(m.sales.now)}</small>}</span>
          <span className={css.moverNum}><span className="kit-sr">{p.thisWeek} </span><ProgressNumber value={m.now} unit="count" words={words}/></span>
          <span className={css.moverNum} data-before=""><span className="kit-sr">{p.weekBefore} </span><ProgressNumber value={m.before} unit="count" words={words}/></span>
          {finance && <span className={css.moverSales}>{m.sales ? <ProgressNumber value={m.sales.now} unit="tzs" words={words}/> : "—"}</span>}
        </li>)}
      </AnimatedList>
    </>}
  </div>;
}

/** Plan F7 / slice S10: under the scorecard. Things are shown together, never as causes. */
export function WhatChanged({ changes, t, locale, finance, retry }: {
  changes: WeekChanges | null; t: Dictionary; locale: Locale; finance: boolean; retry: string;
}) {
  const c = t.adminProgress.changes;
  const day = weekday(locale);
  return <section className={`${overview.card} ${css.changes}`} aria-labelledby="progress-changes">
    <header className={css.changesHead}>
      <h2 id="progress-changes" className={css.title}>{c.title}</h2>
      {changes && <p>{changes.against ? fill(c.against, { date: longDate(locale)(changes.against) }) : c.noAgainst}</p>}
    </header>
    {!changes ? <Retry href={retry} t={t.adminOverview}/> : <>
      <Splits splits={changes.splits} t={t} finance={finance}/>
      <div className={css.moverGrid}>
        <Movers title={c.products} list={changes.products} kind="products" t={t} locale={locale} finance={finance}/>
        <Movers title={c.categories} list={changes.categories} kind="categories" t={t} locale={locale} finance={finance}/>
      </div>
      <div className={css.sameTime}>
        <h3>{c.sameTime}</h3>
        {changes.sameTime.length
          ? <AnimatedList as="ul" className={css.sameTimeList}>
            {changes.sameTime.map((item, i) => <li key={item.key + i} className={css.sameTimeItem} data-align="">
              <AdminIcon name={ICON[item.key]} size={16}/>
              <span className={css.day}>{item.day ? day(item.day) : ""}</span>
              <span data-text="">{sameTimeText(t, item)}</span>
            </li>)}
          </AnimatedList>
          : <p className={css.quiet}>{c.sameTimeNone}</p>}
        {!changes.activity && <p className={css.quiet}>{c.activityLimited}</p>}
      </div>
      <p className={css.footnote}><AdminIcon name="info" size={16}/><span>{c.footnote}</span></p>
    </>}
  </section>;
}
