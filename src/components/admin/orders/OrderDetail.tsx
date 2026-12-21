import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "@/components/ui/LoadingLink";
import { AdminIcon } from "../kit/AdminIcon";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { StatusChip, StatusMark } from "../kit/StatusMark";
import { StaffNoteEditor } from "./StaffNoteEditor";
import { IssueReview } from "./IssueReview";
import { OrderWorkspace } from "./OrderWorkspace";
import { initials, telHref, timelineSteps } from "./orderDetailModel";
import { formatTsh, itemCount, whenExactly } from "@/lib/admin/format";
import { formatPhoneE164 } from "@/lib/domain/phone";
import { adminLocale } from "@/lib/admin/locale";
import { getIssues } from "@/lib/admin/issues";
import { fill, getDictionary } from "@/lib/i18n";
import { orderTotals, type AdminOrder, type TimelineEntry } from "@/lib/admin/model";
import { splitDeliveryTime } from "@/lib/commerce/delivery-time";
import type { AmendableProduct } from "./AmendSheet";
import type { Role } from "@/lib/admin/permissions";
import styles from "./OrderDetail.module.css";

/** Checkout stores the chosen time as an English line; only the shown line follows the admin's language. */
function shownInstructions(stored: string, template: string) {
  const { notes, time } = splitDeliveryTime(stored);
  return time ? [notes, fill(template, { time })].filter(Boolean).join("\n") : stored;
}
/** Where a card sits in the one-column phone layout (next step first). */
const slot = (n: number) => ({ "--o": n }) as CSSProperties;

/**
 * The single-order page (ADMIN-UI W3). Reads only what the existing loaders
 * return; there are no cost or profit figures on an order, so none can show.
 */
export async function OrderDetail({ order, timeline, role, catalogue, images }: {
  order: AdminOrder; timeline: TimelineEntry[]; role: Role; catalogue: AmendableProduct[]; images: Record<string, string>;
}) {
  const locale = await adminLocale();
  const dict = getDictionary(locale);
  const t = dict.admin.order;
  const totals = orderTotals(order);
  const paid = order.payment.received;
  const method = (value: string) => value === "Cash" ? t.methodCash : value === "Mobile money" ? t.methodDigital : value;
  const preference = order.payment.preference === "Cash on delivery" ? t.preferenceCash : t.preferenceDigital;
  const digits = order.customer.phone.replace(/[^0-9]/g, "").replace(/^0/, "255");
  const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(fill(t.waGreeting, { name: order.customer.name, order: order.number }))}`;
  const issues = await getIssues(order.id);
  const issueRows = [...(issues.data ?? [])].sort((a, b) => Number(b.status === "open") - Number(a.status === "open"));
  const openIssues = issueRows.filter(issue => issue.status === "open").length;
  const steps = timelineSteps(order, timeline);

  const timelineCard = <section className={`${styles.card} ${styles.timeline}`} style={slot(3)} aria-labelledby="order-timeline">
    <div className={styles.cardHead}><h2 id="order-timeline">{t.timelineTitle}</h2></div>
    <ol className={styles.steps} style={{ "--count": steps.length } as CSSProperties}>
      {steps.map(step => <li key={step.stage + step.state} data-state={step.state} aria-current={step.state === "now" ? "step" : undefined}>
        <span className={styles.mark}><StatusMark glyph={step.glyph} progress={step.progress} size={22} /></span>
        <b>{dict.admin.stages[step.stage]}</b>
        <span>{step.at ? [whenExactly(step.at, locale), step.by].filter(Boolean).join(" · ")
          : step.state === "skipped" ? t.skipped : t.notYet}</span>
      </li>)}
    </ol>
  </section>;

  const issueCards = issues.error ? <p role="alert" style={slot(2)}>{issues.error}</p>
    : issueRows.map((issue, index) => {
      const open = issue.status === "open";
      return <section key={issue.id} id={index === 0 ? "order-issues" : undefined} className={`${styles.card} ${styles.issue}`}
        style={slot(2)} aria-labelledby={"issue-" + issue.id}>
        <div className={styles.cardHead}>
          <div className={styles.issueTitle}>
            <h2 id={"issue-" + issue.id}>{fill(t.issueTitle, { kind: dict.adminToolbar[issue.kind as keyof typeof dict.adminToolbar] ?? issue.kind })}</h2>
            <StatusChip tone={open ? "warning" : "success"}>{open ? dict.admin.issues.open : dict.admin.issues.resolved}</StatusChip>
          </div>
          <span className={styles.sub}>{fill(t.issueReported, { when: whenExactly(issue.created_at, locale) })}</span>
        </div>
        <blockquote className={styles.quote}><p>“{issue.message}”</p></blockquote>
        {open && <IssueReview id={issue.id} orderNumber={order.number} />}
      </section>;
    });

  const itemsCard = <section className={styles.card} style={slot(5)} aria-labelledby="order-items">
    <div className={styles.cardHead}><h2 id="order-items">{t.items}</h2><span className={styles.sub}>{itemCount(totals.items, locale)}</span></div>
    <ul className={styles.items}>
      {order.lines.map(line => <li key={line.sku}>
        <span className={styles.thumb}>{images[line.sku] ? <Image src={images[line.sku]} alt="" width={44} height={44} /> : <AdminIcon name="photo" />}</span>
        <span className={styles.name}>{line.name}{line.size && <span className={styles.size}>{line.size}</span>}<small>{line.sku}</small></span>
        <span className={styles.qty}>{line.quantity} × {formatTsh(line.unitPrice)}</span>
        <b className={styles.lineTotal}>{formatTsh(line.quantity * line.unitPrice)}</b>
      </li>)}
    </ul>
    <dl className={styles.totals}>
      <div><dt>{t.subtotal}</dt><dd>{formatTsh(totals.subtotal)}</dd></div>
      {totals.discount > 0 && <div><dt>{t.discount}</dt><dd>−{formatTsh(totals.discount)}</dd></div>}
      <div><dt>{fill(t.delivery, { zone: order.delivery.zone })}</dt><dd>{totals.delivery ? formatTsh(totals.delivery) : dict.admin.common.free}</dd></div>
      <div className={styles.grand}><dt>{paid ? t.orderTotal : t.dueOnDelivery}</dt><dd>{formatTsh(totals.total)}</dd></div>
      {paid && <div className={styles.collected}><dt>{fill(t.collectedWith, { method: method(paid.method) })}</dt><dd>{formatTsh(paid.amount)}</dd></div>}
    </dl>
  </section>;

  const historyCard = <section className={styles.card} style={slot(9)} aria-labelledby="order-history">
    <div className={styles.cardHead}><h2 id="order-history">{t.historyTitle}</h2><span className={styles.sub}>{timeline.length}</span></div>
    {timeline.length ? <ol className={styles.history}>
      {[...timeline].reverse().map((entry, index) => <li key={`${entry.at}-${index}`}>
        <p>{entry.label}</p><span className={styles.sub}>{entry.by} · {whenExactly(entry.at, locale)}</span>
      </li>)}
    </ol> : <p className={styles.sub}>{t.noActivity}</p>}
  </section>;

  const customerCard = <section className={styles.card} style={slot(4)} aria-labelledby="order-customer">
    <div className={styles.cardHead}>
      <h2 id="order-customer">{t.customerTitle}</h2>
      {order.customer.id && <Link className={styles.link} href={`/admin/customers/${order.customer.id}`}>{t.customerProfile}<AdminIcon name="arrowRight" size={16} /></Link>}
    </div>
    <div className={styles.customer}>
      <span className={styles.avatar} aria-hidden="true">{initials(order.customer.name)}</span>
      <div><b>{order.customer.name}</b><span className={styles.sub}>{order.delivery.zone}</span></div>
    </div>
    <a className={styles.tel} href={telHref(order.customer.phone)}><bdi>{formatPhoneE164(order.customer.phone)}</bdi></a>
    <div className={styles.contact}>
      <a className={styles.callLink} href={telHref(order.customer.phone)}><AdminIcon name="phone" size={16} />{t.call}</a>
      <a className={styles.callLink} href={waHref} target="_blank" rel="noopener noreferrer"><WhatsAppIcon />WhatsApp</a>
    </div>
    <dl className={styles.kv}>
      <div><dt>{t.address}</dt><dd>{order.delivery.address}</dd></div>
      {order.delivery.landmark && <div><dt>{t.landmark}</dt><dd>{order.delivery.landmark}</dd></div>}
      <div><dt>{t.zone}</dt><dd>{order.delivery.zone} · {totals.delivery ? formatTsh(totals.delivery) : dict.admin.common.free}</dd></div>
      {order.delivery.instructions && <div><dt>{t.instructions}</dt><dd>{shownInstructions(order.delivery.instructions, t.preferredTime)}</dd></div>}
    </dl>
    {order.note && <p className={styles.customerNote}><b>{t.customerNote}</b>{order.note}</p>}
  </section>;

  const paymentCard = <section className={styles.card} style={slot(6)} aria-labelledby="order-payment">
    <div className={styles.cardHead}>
      <h2 id="order-payment">{t.payment}</h2>
      <StatusChip tone={paid ? "success" : "warning"}>{paid ? t.paid : t.notPaid}</StatusChip>
    </div>
    <dl className={`${styles.kv} ${styles.kvTop}`}>
      <div><dt>{t.customerChose}</dt><dd>{preference}</dd></div>
      {paid ? <>
        <div><dt>{t.collected}</dt><dd>{formatTsh(paid.amount)} · {method(paid.method)}</dd></div>
        {paid.reference && <div><dt>{t.reference}</dt><dd>{paid.reference}</dd></div>}
      </> : order.stage !== "cancelled" && <div><dt>{t.amountToCollect}</dt><dd className={styles.big}>{formatTsh(totals.total)}</dd></div>}
    </dl>
  </section>;

  const notes = <div style={slot(7)}><StaffNoteEditor orderId={order.id} note={order.staffNote} updatedAt={order.staffNoteUpdatedAt} /></div>;

  return <OrderWorkspace order={order} role={role} catalogue={catalogue} openIssues={openIssues} slots={{
    timeline: timelineCard, issues: issueCards, items: itemsCard, history: historyCard,
    customer: customerCard, payment: paymentCard, notes,
  }} />;
}
