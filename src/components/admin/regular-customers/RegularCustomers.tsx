import Link from "@/components/ui/LoadingLink";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { formatTsh } from "@/lib/admin/format";
import { formatPhoneE164 } from "@/lib/domain/phone";
import { fill, getDictionary, localeTag, type Locale } from "@/lib/i18n";
import { reminderHref, weeklyShare, type CustomerRhythm, type RegularCustomer } from "@/lib/admin/customer-rhythm-model";
import { AdminIcon } from "../kit/AdminIcon";
import { AdminState } from "../AdminState";
import styles from "./rhythm.module.css";

const path = "/admin/more/analytics/regular-customers";
const pageSize = 12;
type Props = { data: CustomerRhythm; locale: Locale; all: boolean; page: number };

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

function Summary({ data, copy }: { data: CustomerRhythm; copy: Copy }) {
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

function CustomerRow({ row, copy }: { row: RegularCustomer; copy: Copy }) {
  const { t, days, ago, date } = copy;
  const href = reminderHref(row);
  const status = row.status === "later" && row.dueDate
    ? fill(t.later, { date: date(row.dueDate) }) : t[row.status];
  return <li className={styles.line} data-status={row.status}>
    <div className={styles.identity}>
      {row.id
        ? <Link href={"/admin/customers/" + row.id} prefetch={false}>
            <strong>{row.name}</strong><AdminIcon name="chevronRight" size={16}/>
          </Link>
        : <strong>{row.name}</strong>}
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
    <div className={styles.contact}>
      {href ? <a href={href} target="_blank" rel="noopener noreferrer" aria-label={fill(t.message, { name: row.name })}
        title={t.consent}><WhatsAppIcon className="size-4 shrink-0"/>WhatsApp</a>
        : <span><AdminIcon name="lock" size={16}/>{t.noConsent}</span>}
    </div>
    <div className={styles.status}><span>{status}</span></div>
  </li>;
}

export function RegularCustomers({ data, locale, all, page }: Props) {
  const copy = labels(locale);
  const { t } = copy;
  const due = data.customers.filter(c => c.status === "overdue" || c.status === "due");
  const rows = all ? data.customers : due;
  const pages = Math.ceil(rows.length / pageSize);
  const current = Number.isSafeInteger(page) && page >= 1 && page <= pages ? page : 1;
  const href = (n: number) => path + (all ? "?view=all&page=" : "?page=") + n;
  const heading = all ? t.all : t.dueList;
  return <div className={styles.page}>
    <Summary data={data} copy={copy}/>
    <aside className={styles.notice}><AdminIcon name="info"/><p>{t.notice}</p></aside>
    <section className="admin-card">
      <div className={styles.top}>
        <h2>{heading}<span>{rows.length}</span></h2>
        {!!data.customers.length && <Link prefetch={false} className="admin-link-button admin-link-secondary"
          href={all ? path : path + "?view=all"}>
          {all ? t.dueList : t.all}<AdminIcon name="arrowRight" size={16}/>
        </Link>}
      </div>
      <details className={styles.help}><summary>{t.how}</summary><p>{t.method}</p></details>
      {rows.length ? <>
        <div className={styles.head} aria-hidden>
          {[t.customer, t.orders, t.usual, t.last, t.buys, t.contact].map(key => <span key={key}>{key}</span>)}
        </div>
        <AnimatedList as="ul" label={heading} resetKey={href(current)}>
          {rows.slice((current - 1) * pageSize, current * pageSize).map(row =>
            <CustomerRow key={row.phone} row={row} copy={copy}/>)}
        </AnimatedList>
        {pages > 1 && <div className={styles.pager}>
          {current > 1 && <Link className="admin-link-button admin-link-secondary" href={href(current-1)}>
            <AdminIcon name="chevronLeft" size={16}/>{t.previous}</Link>}
          <span>{fill(t.page, { n: current, total: pages })}</span>
          {current < pages && <Link className="admin-link-button admin-link-secondary" href={href(current+1)}>
            {t.next}<AdminIcon name="chevronRight" size={16}/></Link>}
        </div>}
      </> : <AdminState cardless icon="customers"
        title={data.customers.length ? t.none : t.empty}
        body={data.customers.length ? t.noneBody : t.emptyBody}/>}
    </section>
  </div>;
}
