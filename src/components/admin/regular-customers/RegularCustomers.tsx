"use client";

import Link from "@/components/ui/LoadingLink";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { formatTsh } from "@/lib/admin/format";
import { formatPhoneE164 } from "@/lib/domain/phone";
import { fill, getDictionary, localeTag, type Locale } from "@/lib/i18n";
import { reminderHref, weeklyShare, type RhythmSummary } from "@/lib/admin/customer-rhythm-model";
import type { RhythmPage, RhythmRow } from "@/lib/admin/customer-rhythm-page";
import { AdminIcon } from "../kit/AdminIcon";
import { Segment } from "../kit/Segment";
import { AdminLoadingState, AdminState } from "../AdminState";
import { customerHref } from "../customers/CustomersBrowser";
import { AdminToolbar, Pager } from "../toolbar/AdminToolbar";
import { Board } from "../toolbar/Board";
import { useAdminList } from "../toolbar/useAdminList";
import { usePagedData } from "../toolbar/usePagedData";
import { rhythmControls, rhythmLanes } from "./config";
import styles from "./rhythm.module.css";

const path = "/admin/more/analytics/regular-customers";

function labels(locale: Locale) {
  const t = getDictionary(locale).adminRhythm;
  const number = new Intl.NumberFormat(localeTag[locale], { maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat(localeTag[locale], { style: "percent", maximumFractionDigits: 1 });
  const date = new Intl.DateTimeFormat(localeTag[locale], {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
  const days = (n: number) => n === 1 ? t.oneDay : fill(t.days, { n: number.format(n) });
  const ago = (n: number) => n === 0 ? t.today : n === 1 ? t.yesterday : fill(t.ago, { n: number.format(n) });
  return { t, days, ago, percent: percent.format, date: (d: string) => date.format(new Date(d)) };
}

type Copy = ReturnType<typeof labels>;

function Summary({ data, copy }: { data: RhythmSummary; copy: Copy }) {
  const { t, days, percent } = copy;
  const weekly = weeklyShare(data);
  return <section className={styles.summary} aria-label={t.share}>
    <div className={styles.metric}>
      <h2><AdminIcon name="customers"/>{t.share}</h2>
      {data.returningShare === null ? <p>{t.waiting}</p> : <>
        <div className={styles.figure}><b>{percent(data.returningShare)}</b><span>{t.allTime}</span></div>
        {weekly && <dl className={styles.trend}>
          <div><dt>{t.lastWeek}</dt><dd>{percent(weekly.share)}</dd></div>
          {weekly.typical && <div><dt>{fill(t.typical, { n: weekly.typical.count })}</dt>
            <dd>{percent(weekly.typical.value)}</dd></div>}
        </dl>}
      </>}
    </div>
    <div className={styles.metric}>
      <h2><AdminIcon name="placed"/>{t.categories}</h2>
      {data.categories.length ? <dl className={styles.categories}>
        {data.categories.map(category => <div key={category.name}>
          <dt>{category.name}</dt><dd>{days(category.days)}</dd>
        </div>)}
      </dl> : <p>{t.shortSample}</p>}
    </div>
  </section>;
}

function statusText(row: RhythmRow, { t, date }: Copy) {
  return row.status === "later" && row.dueDate ? fill(t.later, { date: date(row.dueDate) }) : t[row.status];
}

/** WhatsApp only with the customer's current, explicit consent (S8, unchanged). */
function Contact({ row, copy: { t } }: { row: RhythmRow; copy: Copy }) {
  const href = reminderHref(row);
  return href ? <a href={href} target="_blank" rel="noopener noreferrer" aria-label={fill(t.message, { name: row.name })}
    title={t.consent}><WhatsAppIcon className="size-4 shrink-0"/>WhatsApp</a>
    : <span><AdminIcon name="lock" size={16}/>{t.noConsent}</span>;
}

function Identity({ row, list }: { row: RhythmRow; list: string }) {
  return row.id
    ? <Link href={customerHref(row.id, list, "regular")} prefetch={false}>
        <strong>{row.name}</strong><AdminIcon name="chevronRight" size={16}/>
      </Link>
    : <strong>{row.name}</strong>;
}

function CustomerRow({ row, copy, list }: { row: RhythmRow; copy: Copy; list: string }) {
  const { t, days, ago, date } = copy;
  return <li className={styles.line} data-status={row.status} data-phone={row.phone}>
    <div className={styles.identity}>
      <Identity row={row} list={list}/>
      <small>{row.displayPhone || formatPhoneE164(row.phone)}</small>
    </div>
    <div className={styles.cell}>
      <span>{t.orders}</span><b>{row.orders}</b>
      <small><span className="sr-only">{t.spend} </span>{formatTsh(row.spendTzs)}</small>
    </div>
    <div className={styles.cell}>
      <span>{t.usual}</span><b>{row.intervalDays === null ? t.unknown : days(row.intervalDays)}</b>
      {row.orders === 2 && row.intervalDays !== null && <small>{t.categoryEstimate} · {row.category}</small>}
    </div>
    <div className={styles.cell}>
      <span>{t.last}</span><b>{ago(row.daysSince)}</b>
      <small><time dateTime={row.lastOrder}>{date(row.lastOrder)}</time></small>
    </div>
    <div className={styles.products}>
      <span>{t.buys}</span>
      {row.products.length ? row.products.map((item, i) => <div key={i}>{item}</div>) : "—"}
    </div>
    <div className={styles.contact}><Contact row={row} copy={copy}/></div>
    <div className={styles.status}><span>{statusText(row, copy)}</span></div>
  </li>;
}

function CustomerCard({ row, copy, list }: { row: RhythmRow; copy: Copy; list: string }) {
  const { t, ago } = copy;
  return <article className={styles.card} data-status={row.status} data-phone={row.phone}>
    <div className={styles.identity}>
      <Identity row={row} list={list}/>
      <small>{row.displayPhone || formatPhoneE164(row.phone)}</small>
    </div>
    <span className={styles.badge}>{statusText(row, copy)}</span>
    <dl>
      <dt>{t.orders}</dt><dd>{row.orders}</dd>
      <dt>{t.spend}</dt><dd>{formatTsh(row.spendTzs)}</dd>
      <dt>{t.last}</dt><dd>{ago(row.daysSince)}</dd>
    </dl>
    <div className={styles.contact}><Contact row={row} copy={copy}/></div>
  </article>;
}

export function RegularCustomers({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const copy = labels(locale);
  const { t } = copy;
  const controls = rhythmControls(dict);
  const list = useAdminList(controls.facets, controls.sorts, [], { id: "regular-customers", board: true });
  const { data, pending, more, error, reload } = usePagedData<RhythmPage>(list, path + "/records");
  const failure = error ? <AdminState cardless tone="error" icon="error" title={dict.adminOverview.error}
    body={error === 401 ? dict.admin.auth.signedOut : error === 403 ? dict.admin.auth.forbidden : t.unavailable}
    action={<button type="button" className="admin-link-button" onClick={reload}>{dict.adminOverview.retry}</button>}/> : null;
  if (!data) return failure ?? <AdminLoadingState/>;
  const result = data.result;
  const selected = list.selected.timing;
  const filtered = !!list.q.trim() || selected.length > 0;
  const shortcuts = [
    { value: "", label: t.everyone, count: rhythmLanes.reduce((n, lane) => n + result.counts[lane], 0) },
    ...controls.columns.map(c => ({ value: c.id as string, label: c.title, count: result.counts[c.id] })),
  ];
  if (selected.length > 1) shortcuts.push({ value: selected.join(","),
    label: selected.map(id => controls.columns.find(c => c.id === id)!.title).join(" + "), count: result.total });

  return <div className={styles.page}>
    <Summary data={result} copy={copy}/>
    <aside className={styles.notice}><AdminIcon name="info"/><p>{t.notice}</p></aside>
    <Pager list={list} data={data} pending={pending}
      toolbar={<>
        <AdminToolbar segmentedSort list={list} label={t.search}/>
        <Segment label={t.timing} items={shortcuts} value={selected.join(",")}
          onChange={value => list.change({ timing: value ? value.split(",") : "" })}/>
      </>}
      boardSummary={dict.adminToolbar.board + " · " + result.total}
      error={failure}>
      {!result.regulars ? <AdminState cardless icon="customers" title={t.empty} body={t.emptyBody}/>
      : !result.total ? <AdminState cardless icon="search" title={filtered ? t.noMatch : t.none}
        body={filtered ? t.noMatchBody : t.noneBody}
        action={filtered ? <button type="button" className="admin-link-button" onClick={list.clear}>{dict.adminToolbar.clear}</button> : undefined}/>
      : data.view === "board" ? <div className={styles.board}>
        <Board label={dict.adminToolbar.board} pending={pending} more={more} getKey={row => row.phone}
          columns={controls.columns.map(c => ({ ...c, ...result.columns[c.id] }))}>
          {row => <CustomerCard row={row} copy={copy} list={list.resetKey}/>}
        </Board>
      </div> : <div>
        <div className={styles.head} aria-hidden>
          {[t.customer, t.orders, t.usual, t.last, t.buys, t.contact].map(key => <span key={key}>{key}</span>)}
        </div>
        <AnimatedList as="ul" navigation label={fill(dict.adminToolbar.showing, {
          from: (result.page - 1) * data.per + 1, to: (result.page - 1) * data.per + result.rows.length, total: result.total })}>
          {result.rows.map(row => <CustomerRow key={row.phone} row={row} copy={copy} list={list.resetKey}/>)}
        </AnimatedList>
      </div>}
    </Pager>
    <div className={styles.help}>
      <details><summary>{t.how}</summary><p>{t.method}</p><p>{t.lanesHow}</p></details>
    </div>
  </div>;
}
