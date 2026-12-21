"use client";

import { useState } from "react";
import { AnimatedList } from "@/components/ui/AnimatedList";
import Link from "@/components/ui/LoadingLink";
import { formatTsh } from "@/lib/admin/format";
import type { Forecast, ForecastRow } from "@/lib/admin/stock-forecast";
import { fill, getDictionary, type Locale } from "@/lib/i18n";
import { AdminIcon } from "../kit/AdminIcon";
import { AdminState } from "../AdminState";
import { StockMeter } from "../charts/Meters";
import { ForecastSettings } from "./ForecastSettings";
import { forecastFigures, forecastNumber as number } from "@/lib/admin/forecast-display";
import { pageSize, reorderRows } from "./model";
import styles from "./reorder.module.css";

type Props = { data: Forecast; locale: Locale; manage: boolean };

function Product({ row: r, today, locale, manage }: Omit<Props, "data"> & { row: ForecastRow; today: string }) {
  const dict = getDictionary(locale);
  const t = dict.adminReorder;
  const { out, order, urgent, runsOut, orderBy, pace, suggested, days, long } = forecastFigures(r, today, locale);
  const status = r.available === null ? t.noStock : r.pace !== null ? null : out ? t.noPace : t.unsure;
  return <li className={styles.line} data-sku={r.sku}>
    <div className={styles.identity}>
      <strong>{r.name}</strong>
      <small>{r.sku}{long && <> · {t.long}</>}</small>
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

export function ReorderList({ data, locale, manage }: Props) {
  const t = getDictionary(locale).adminReorder;
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(pageSize);
  function search(value: string) { setQuery(value); setLimit(pageSize); }
  const rows = reorderRows(data.rows, query);
  const slow = manage ? rows.filter(r => r.slow) : [];
  const knownCosts = slow.every(r => r.stockValueTzs != null);
  return <div className={styles.page}>
    <ForecastSettings data={data}/>
    <div className="admin-card">
      <header className={styles.tools}>
        <h2 aria-live="polite">{fill(t.rows, { n: rows.length })}</h2>
        <label className={styles.search}><AdminIcon name="search"/>
          <input type="search" placeholder={t.search} aria-label={t.search} value={query}
            onChange={e => search(e.target.value)}/>
        </label>
      </header>
      <div className={styles.note}>
        <p>{t.period}</p>
        <details><summary>{t.method}</summary><p>{t.explain}</p></details>
      </div>
      {rows.length > 0 ? <div data-manage={manage}>
        <div className={styles.head} aria-hidden>
          {[t.product,t.left,t.pace,t.runsOut,t.orderBy,t.suggest].map(label => <span key={label}>{label}</span>)}
        </div>
        <AnimatedList as="ul" label={fill(t.rows, { n: rows.length })} resetKey={query}>
          {rows.slice(0, limit).map(row => <Product key={row.sku} row={row} today={data.today} locale={locale} manage={manage}/>)}
        </AnimatedList>
        {rows.length > limit && <div className={styles.more}>
          <button className="admin-link-button admin-link-secondary" onClick={() => setLimit(limit + pageSize)}>
            {fill(t.more, { n: rows.length - limit })}<AdminIcon name="chevronDown" size={16}/>
          </button>
        </div>}
      </div> : query ? <AdminState cardless icon="search" title={t.none} body={t.noneBody}
        action={<button className="admin-link-button" onClick={() => search("")}>{t.clear}</button>}/> :
        <AdminState cardless title={t.empty} body={t.emptyBody}/>}
    </div>
    {slow.length > 0 && <section className="admin-card">
      <div className={styles.tools}><h2>{t.slow}</h2>
        <strong>{t.value} · {knownCosts
          ? formatTsh(slow.reduce((total, r) => total + r.stockValueTzs!, 0)) : t.unknown}</strong>
      </div>
      <p className={styles.note}>{t.slowNote}</p>
      <AnimatedList as="ul" resetKey={query}>
        {slow.map(r => <li key={r.sku} className={styles.slow}>
          <div><strong>{r.name}</strong><small>{r.sku} · {t.left} {r.available}</small></div>
          <span>{r.lastSaleDays == null ? t.never : fill(t.last, { n: r.lastSaleDays })}</span>
          <strong>{r.stockValueTzs == null ? t.unknown : formatTsh(r.stockValueTzs)}</strong>
        </li>)}
      </AnimatedList>
    </section>}
  </div>;
}
