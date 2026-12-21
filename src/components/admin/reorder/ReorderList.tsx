"use client";

import { AdminToolbar, Pager } from "../toolbar/AdminToolbar";
import { Board } from "../toolbar/Board";
import { PageTransition } from "../toolbar/Paging";
import { pageRange } from "../toolbar/model";
import { useAdminList } from "../toolbar/useAdminList";
import { usePagedData } from "../toolbar/usePagedData";
import type { ForecastPage } from "@/lib/admin/forecast-page";
import { reorderControls } from "./config";
import { AnimatedList } from "@/components/ui/AnimatedList";
import Link from "@/components/ui/LoadingLink";
import { formatTsh } from "@/lib/admin/format";
import type { ForecastRow } from "@/lib/admin/stock-forecast";
import { fill, getDictionary, type Locale } from "@/lib/i18n";
import { AdminIcon } from "../kit/AdminIcon";
import { AdminLoadingState, AdminState } from "../AdminState";
import { StockMeter } from "../charts/Meters";
import { ForecastSettings } from "./ForecastSettings";
import { forecastFigures, forecastNumber as number } from "@/lib/admin/forecast-display";
import styles from "./reorder.module.css";

type Props = { locale: Locale; manage: boolean };

function Product({ row: r, today, locale, manage }: Props & { row: ForecastRow; today: string }) {
  const dict = getDictionary(locale);
  const t = dict.adminReorder;
  const { out, order, urgent, runsOut, orderBy, pace, suggested, days, long } = forecastFigures(r, today, locale);
  const status = r.available === null ? t.noStock : r.pace !== null ? null : out ? t.noPace : t.unsure;
  return <li className={styles.line} data-sku={r.sku}>
    <div className={styles.identity}>
      <strong>{r.name}</strong>
      <small>{r.sku}{long && <> · {t.long}</>}</small>
      {r.slow && <small>{r.lastSaleDays == null ? t.never : fill(t.last,{n:r.lastSaleDays})}</small>}
      {status && <small>{status}</small>}
      {out && r.views !== null && <small>{fill(t.views, { n: number(r.views) })}</small>}
      {r.stockValueTzs != null && r.available !== 0 && <small>{t.value} · {formatTsh(r.stockValueTzs)}</small>}
    </div>
    <div className={styles.cell}><span>{t.left}</span><b>{r.available === null ? "—" : number(r.available)}</b></div>
    <div className={styles.cell}><span>{t.pace}</span><b>{pace}</b></div>
    <div className={styles.cell} data-out={out}>
      <span>{t.runsOut}</span><b>{runsOut}</b>
      {r.daysLeft !== null && !out && <div className={styles.meter}>
        <StockMeter stock={{ available: r.available!, days_of_cover: days }} locale={locale}/>
      </div>}
    </div>
    <div className={styles.cell}>
      <span>{t.orderBy}</span>
      <b className={urgent ? styles.urgent : undefined}>
        {urgent && <AdminIcon name="pending" size={16}/>}
        {orderBy}
      </b>
      {order && <small>{fill(r.leadDays === 1 ? t.oneDay : t.lead, { n: r.leadDays })}</small>}
    </div>
    <div className={styles.cell}><span>{t.suggest}</span>
      <b className={r.suggested ? styles.amount : undefined}>{suggested}</b>
    </div>
    {manage && <Link prefetch={false} className={styles.receive}
      href={"/admin/products/" + encodeURIComponent(r.sku) + "?receive=1#receive-stock"}>
      <AdminIcon name="plus" size={16}/>{dict.adminOverview.operations.receive}
      <span className="sr-only"> · {r.name}</span>
    </Link>}
  </li>;
}

function ProductCard({ row:r, today, locale, manage }: Props & { row:ForecastRow; today:string }) {
  const dict = getDictionary(locale);
  const t = dict.adminReorder;
  const figures = forecastFigures(r,today,locale);
  return <article className={styles.card} data-sku={r.sku}>
    <strong>{r.name}</strong><small>{r.sku}</small>
    {r.available === null && <small>{t.noStock}</small>}
    {r.pace === null && r.available !== null && <small>{figures.out ? t.noPace : t.unsure}</small>}
    <dl>
      <dt>{t.left}</dt><dd>{r.available === null ? "—" : number(r.available)}</dd>
      <dt>{t.runsOut}</dt><dd>{figures.runsOut}</dd>
      <dt>{t.orderBy}</dt><dd className={figures.urgent ? styles.urgent : undefined}>{figures.orderBy}</dd>
      <dt>{t.suggest}</dt><dd>{figures.suggested}</dd>
    </dl>
    {manage && <Link prefetch={false} className={styles.receive}
      href={"/admin/products/" + encodeURIComponent(r.sku) + "?receive=1#receive-stock"}>
      <AdminIcon name="plus" size={16}/>{dict.adminOverview.operations.receive}
      <span className="sr-only"> · {r.name}</span>
    </Link>}
  </article>;
}

export function ReorderList({ locale, manage }: Props) {
  const dict = getDictionary(locale);
  const t = dict.adminReorder;
  const controls = reorderControls(dict,manage);
  const list = useAdminList(controls.facets,controls.sorts,[],{id:"reorder",board:true});
  const { data, pending, more, error, reload } = usePagedData<ForecastPage>(list,"/admin/more/analytics/reorder/records");
  const result = data?.result;
  const filtered = list.q.trim() || Object.values(list.selected).some(values => values.length);
  const forbidden = error === 401 || error === 403;
  if (!result && !error) return <AdminLoadingState/>;
  return <div className={styles.page}>
    {result && <ForecastSettings data={result} onSaved={reload}/>}
    <div className={"admin-card " + styles.workspace}>
      <div className={styles.controls}>
        <AdminToolbar list={list} label={t.search} segmentedSort/>
        <div data-page-bar="" aria-busy={pending}>
        {result && data?.view === "list" ? <Pager list={{...list,per:data.per}} result={pageRange(result.total,result.page,data.per)}/>
          : <div className={styles.total} role="status">{result && fill(t.rows,{n:result.total})}</div>}
        </div>
      </div>
      <div aria-busy={pending} data-results="">
        {error ? <AdminState cardless tone="error" icon="error" title={dict.adminOverview.error}
          body={error === 401 ? dict.admin.auth.signedOut : forbidden ? dict.admin.auth.forbidden : t.error}
          action={<button type="button" className="admin-link-button" onClick={reload}>{dict.adminOverview.retry}</button>}/>
        : result && data && <PageTransition identity={data.key}>
          {!result.total ? filtered ? <AdminState cardless icon="search" title={t.none} body={t.noneBody}
            action={<button type="button" className="admin-link-button" onClick={list.clear}>{dict.adminToolbar.clear}</button>}/> :
            <AdminState cardless title={t.empty} body={t.emptyBody}/>
          : data.view === "board" ? <div className={styles.board}>
            <Board columns={controls.columns.map(({value,label}) => ({id:value,title:label,...result.columns[value]}))}
              label={dict.adminToolbar.board} getKey={r => r.sku} pending={pending} more={more}>
              {row => <ProductCard row={row} today={result.today} locale={locale} manage={manage}/>}
            </Board>
          </div> : <div data-manage={manage}>
            <div className={styles.head} aria-hidden>
              {[t.product,t.left,t.pace,t.runsOut,t.orderBy,t.suggest].map(label => <span key={label}>{label}</span>)}
            </div>
            <AnimatedList as="ul" navigation label={fill(t.rows,{ n:result.total })}>
              {result.rows.map(row => <Product key={row.sku} row={row} today={result.today} locale={locale} manage={manage}/>)}
            </AnimatedList>
          </div>}
        </PageTransition>}
      </div>
    </div>
    {manage && !!result?.slowCount && !error && <section className="admin-card">
      <div className={styles.tools}>
        <h2>{t.slow} · {result.slowCount}</h2>
        <strong>{t.value} · {result.slowValue == null ? t.unknown : formatTsh(result.slowValue)}</strong>
        <button type="button" className="admin-link-button admin-link-secondary"
          onClick={() => list.toggle("filter","slow")}>{list.selected.filter.includes("slow") ? dict.adminToolbar.remove + " · " : ""}{t.slow}</button>
      </div>
      <p className={styles.note}>{t.slowNote}</p>
    </section>}
    <div className={styles.note}>
      <details><summary>{t.method}</summary><p>{t.period} {t.explain}</p></details>
    </div>
  </div>;
}
