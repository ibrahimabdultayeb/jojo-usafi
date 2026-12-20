import { DemoChip } from "@/components/admin/DemoChip";
import { OrderIssues } from "./OrderIssues";
import { StaffNoteEditor } from "./StaffNoteEditor";
import { AnimatedList } from "@/components/ui/AnimatedList";
import Image from "next/image";
import Link from "@/components/ui/LoadingLink";
import { AdminPage } from "@/components/admin/AdminShell";
import { OrderActions, OrderBadge, OrderSteps } from "./OrderActions";
import { Badge, Card } from "@/components/admin/ui";
import { formatTsh, itemCount, whenExactly } from "@/lib/admin/format";
import { adminLocale } from "@/lib/admin/locale";
import { fill, getDictionary } from "@/lib/i18n";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { orderTotals, type AdminOrder, type TimelineEntry, type OrderStage } from "@/lib/admin/model";
import type { AmendableProduct } from "./AmendSheet";
import type { Role } from "@/lib/admin/permissions";
import { splitDeliveryTime } from "@/lib/commerce/delivery-time";
/** Checkout stores the chosen time as an English line; only the shown line follows the admin's language. */
function shownInstructions(stored: string, template: string) {
  const { notes, time } = splitDeliveryTime(stored);
  return time ? [notes, fill(template, { time })].filter(Boolean).join("\n") : stored;
}
const PATH: OrderStage[] =["new","awaiting_confirmation","confirmed","preparing","out_for_delivery","completed"];
export async function OrderDetail({order,timeline,role,catalogue,images}: {order:AdminOrder;timeline:TimelineEntry[];role:Role;catalogue:AmendableProduct[];images:Record<string,string>}) {
  const locale = await adminLocale();
  const dict = getDictionary(locale);
  const t = dict.admin.order;
  const totals = orderTotals(order);
  const current = PATH.indexOf(order.stage);
  const digits = order.customer.phone.replace(/[^0-9]/g,"").replace(/^0/,"255");
  const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(fill(t.waGreeting, { name: order.customer.name, order: order.number }))}`;
  const payment = order.payment.received;
  // Stored values stay English (they are records); only what is shown is translated.
  const method = (value: string) => value === "Cash" ? t.methodCash : value === "Mobile money" ? t.methodDigital : value;
  const preference = order.payment.preference === "Cash on delivery" ? t.preferenceCash : t.preferenceDigital;
  return <AdminPage title={order.number} subtitle={`${fill(t.placedOn, { when: whenExactly(order.placed, locale) })} · ${payment?fill(t.paidBy, { method: method(payment.method).toLowerCase() }):preference}`} back={{href:"/admin/orders",label:dict.admin.orders.title}} action={<div className="flex flex-wrap items-center gap-2">{order.channel === "demo" && <DemoChip/>}<OrderBadge stage={order.stage} /></div>}>
    {current>=0?<OrderSteps path={PATH} stage={order.stage} />:<div className="admin-exception"><strong>{dict.admin.stages[order.stage]}</strong>{order.exceptionReason && <p>{order.exceptionReason}</p>}{order.stage !== "delivery_failed" && <p>{order.stockReservationReleased?t.releasedNote:t.reviewNote}</p>}</div>}
    <OrderActions order={order} role={role} catalogue={catalogue} details={<>
      <Card><div className="admin-card-heading"><h2>{t.items}</h2><span>{itemCount(totals.items, locale)}</span></div><AnimatedList as="ul">{order.lines.map(item=><li key={item.sku} className="admin-line-item"><span className="admin-line-image">{images[item.sku]?<Image src={images[item.sku]} alt="" width={44} height={54}/>:<AdminIcon name="package" />}</span><div><strong>{item.name}</strong><small>{item.sku} · {item.size}</small></div><div className="admin-line-amount"><small>{item.quantity} × {formatTsh(item.unitPrice)}</small><strong>{formatTsh(item.quantity*item.unitPrice)}</strong></div></li> )}</AnimatedList><dl className="admin-detail-totals"><div><dt>{t.subtotal}</dt><dd>{formatTsh(totals.subtotal)}</dd></div>{totals.discount>0 && <div><dt>{t.discount}</dt><dd>−{formatTsh(totals.discount)}</dd></div>}<div><dt>{fill(t.delivery, { zone: order.delivery.zone })}</dt><dd>{totals.delivery?formatTsh(totals.delivery):dict.admin.common.free}</dd></div><div className="admin-total"><dt>{payment?t.orderTotal:t.dueOnDelivery}</dt><dd>{formatTsh(totals.total)}</dd></div>{payment && <div className="text-lime-700"><dt>{fill(t.collectedWith, { method: method(payment.method) })}</dt><dd>{formatTsh(payment.amount)}</dd></div>}</dl></Card>
      <Card><div className="admin-card-heading"><h2>{t.activity}</h2></div>{timeline.length?<AnimatedList as="ol" className="admin-timeline">{timeline.map((entry,i)=><li key={`${entry.at}-${i}`}><strong>{entry.label}</strong><p>{entry.by} · {whenExactly(entry.at, locale)}</p></li> )}</AnimatedList>:<p className="admin-empty-copy">{t.noActivity}</p>}</Card>
    </>} sidebar={<>
      <Card><div className="admin-card-heading"><h2>{t.customerDelivery}</h2></div><div className="admin-customer-body"><dl><dt>{t.name}</dt><dd><strong>{order.customer.id?<Link href={`/admin/customers/${order.customer.id}`}>{order.customer.name}</Link>:order.customer.name}</strong></dd><dt>{t.phone}</dt><dd><a href={`tel:${order.customer.phone.replace(/\s/g,"")}`}>{order.customer.phone}</a></dd><dt>{t.zone}</dt><dd>{order.delivery.zone}</dd><dt>{t.address}</dt><dd>{order.delivery.address}</dd>{order.delivery.landmark && <><dt>{t.landmark}</dt><dd>{order.delivery.landmark}</dd></>}{order.delivery.instructions && <><dt>{t.instructions}</dt><dd>{shownInstructions(order.delivery.instructions, t.preferredTime)}</dd></>}</dl>{order.note && <p className="admin-customer-note"><strong>{t.customerNote}</strong> {order.note}</p>}<div className="admin-contact-actions"><a href={waHref} target="_blank" rel="noopener noreferrer" className="admin-link-button admin-link-secondary"><WhatsAppIcon/>WhatsApp</a><a href={`tel:${order.customer.phone.replace(/\s/g,"")}`} className="admin-link-button admin-link-secondary"><AdminIcon name="phone" />{t.call}</a></div></div></Card>
      <Card><div className="admin-card-heading"><h2>{t.payment}</h2><Badge tone={payment?"good":"warn"}>{payment?t.paid:t.notPaid}</Badge></div><dl className="admin-detail-totals"><div><dt>{t.customerChose}</dt><dd>{preference}</dd></div>{payment && <><div><dt>{t.collected}</dt><dd>{formatTsh(payment.amount)} · {method(payment.method)}</dd></div>{payment.reference && <div><dt>{t.reference}</dt><dd className="break-all">{payment.reference}</dd></div>}</>}</dl></Card>
      <OrderIssues orderId={order.id}/>
      <StaffNoteEditor orderId={order.id} note={order.staffNote} updatedAt={order.staffNoteUpdatedAt}/>
    </>}/>
  </AdminPage>;
}
