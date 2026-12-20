"use client";
import { DemoChip } from "@/components/admin/DemoChip";
import Link from "@/components/ui/LoadingLink";
import { AdminToolbar, Pager } from "@/components/admin/toolbar/AdminToolbar";
import { useAdminList, useToolbarCopy } from "@/components/admin/toolbar/useAdminList";
import { options, paginate, pageSize } from "@/components/admin/toolbar/model";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { Appear } from "@/components/admin/motion/Appear";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { parseOverviewRange } from "@/lib/admin/dashboard-range";
import { Button, EmptyState } from "@/components/admin/ui";
import { formatTsh, itemCount, shopDayStart, whenExactly } from "@/lib/admin/format";
import { formatPhoneE164 } from "@/lib/domain/phone";
import { useAdminLocale } from "@/components/admin/AdminLocale";
import { fill } from "@/lib/i18n";

import { orderTotals, nextOrderAction, STAGE_LABEL, type AdminOrder, type OrderStage } from "@/lib/admin/model";

import { PageHeader } from "../kit/PageHeader";
import { StatusChip } from "../kit/StatusMark";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { UndoAdvance, useQuickAdvances } from "./QuickAdvance";
import { quickTarget } from "./delayedAdvance";
import styles from "./OrdersBrowser.module.css";

const progress = { confirmed: .35, preparing: .6, out_for_delivery: .85 };
const waiting = (stage: OrderStage) => stage === "new" || stage === "awaiting_confirmation";

function Status({ stage }: { stage: OrderStage }) {
  const { admin } = useToolbarCopy();
  const tone = waiting(stage) ? "warning" : stage === "cancelled" ? "neutral"
    : stage === "completed" ? "success" : stage === "delivery_failed" ? "danger" : "info";
  return <StatusChip tone={tone} progress={progress[stage as keyof typeof progress]}>{admin.stages[stage]}</StatusChip>;
}

const dateLabels = { placed: "Placed", paid: "Paid", completed: "Completed", failed: "Failed", cancelled: "Cancelled" };
type DateBasis = keyof typeof dateLabels;

function orderDate(order: AdminOrder, by: DateBasis) {
  switch (by) {
    case "placed": return order.stage !== "cancelled" && order.placed;
    case "paid": return order.stage !== "cancelled" && order.paidAt;
    case "completed": return order.stage === "completed" && order.completedAt;
    case "failed": return order.stage === "delivery_failed" && order.failedAt;
    case "cancelled": return order.stage === "cancelled" && order.cancelledAt;
  }
}

export function OrdersBrowser({ orders: allOrders, now, mayAdvance }: {
  orders: AdminOrder[]; now: number; mayAdvance: boolean;
}) {
  const [clock, setClock] = useState(now);
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const today = Date.parse(shopDayStart(new Date(clock)));
  const quick = useQuickAdvances();
  const params = useSearchParams();
  const from = params.get("from") ?? undefined;
  const to = params.get("to") ?? undefined;
  const by = params.get("by");
  const sku = params.get("sku");
  const range = useMemo(() => {
    if (!from || !to || !by || !Object.hasOwn(dateLabels, by)) return null;
    const dates = parseOverviewRange({ from, to });
    if (dates.invalid) return null;
    return { by: by as DateBasis, start: Date.parse(dates.query.from), end: Date.parse(dates.query.to) };
  }, [from, to, by]);
  const dict = useToolbarCopy();
  const t = dict.adminToolbar;
  const o = dict.admin.orders;
  const locale = useAdminLocale();
  const stages = Object.keys(STAGE_LABEL) as OrderStage[];
  const list = useAdminList([
    { key: "stage", label: t.stage, options: stages.map(value => ({value, label: t[value]})) },
    { key: "payment", label: t.payment, options: [{value:"unpaid",label:t.unpaid},{value:"paid",label:t.paid}] },
    { key: "placed", label: o.placed, options: [{value:"today",label:dict.admin.common.today},{value:"week",label:o.week},{value:"month",label:o.month}] },
    { key: "method", label: t.method, options: [{value:"cash",label:t.cash},{value:"digital",label:t.digital}] },
    { key: "zone", label: t.zone, options: options([...allOrders.map(o => o.delivery.zone), ...params.getAll("zone")]) },
  ], [
    {value:"newest",label:t.newest},{value:"oldest",label:t.oldest},{value:"total",label:t.total},
  ], [
    ...range ? [{label: t[range.by] + " · " + from + " – " + to + " (EAT)", keys:["by","from","to"]}] : [],
    ...sku ? [{label: sku, keys:["sku"]}] : [],
  ]);
  const matching = allOrders.filter(order => {
    if (sku && !order.lines.some(line => line.sku === sku)) return false;
    if (range) {
      const stamp = orderDate(order, range.by);
      if (!stamp || !(Date.parse(stamp) >= range.start && Date.parse(stamp) < range.end)) return false;
    }
    const method = order.payment.received?.method;
    const days = (today - Date.parse(order.placed)) / 86_400_000;
    // Count the stage shortcuts against all the other active filters.
    return list.matches([order.number, order.customer.name, order.customer.phone].join(" "), {
      stage: list.selected.stage,
      placed: [days <= 0 && "today", days <= 6 && "week", days <= 29 && "month"].filter((v): v is string => !!v),
      zone: order.delivery.zone, payment: order.paymentStatus,
      method: method === "Cash" ? "cash" : method === "Mobile money" ? "digital" : undefined,
    });
  }).sort((a,b) => list.sort === "total" ? orderTotals(b).total - orderTotals(a).total
    : (list.sort === "oldest" ? 1 : -1) * (Date.parse(a.placed) - Date.parse(b.placed)));
  const selected = list.selected.stage;
  const visible = matching.filter(order => !selected.length || selected.includes(order.stage));
  const oldest = allOrders.filter(order => waiting(order.stage)).sort((a,b) => Date.parse(a.placed) - Date.parse(b.placed))[0];
  const result = paginate(visible, list.page);
  const hasFilters = list.q || list.scopes.length || Object.values(list.selected).some(values => values.length);
  const start = (result.page - 1) * pageSize;
  const shortcuts = [
    { value: "", label: o.all, count: matching.length },
    ...stages.filter(value => value !== "awaiting_confirmation" || selected.includes(value) || allOrders.some(row => row.stage === value)).map(value => ({value, label: dict.admin.stages[value], count: matching.filter(row => row.stage === value).length})),
  ];
  return <section className={`admin-kit admin-page ${styles.page}`} data-admin-width="wide">
    <PageHeader title={o.title} description={fill(o.subtitle, { count: allOrders.length })}/>
    <div className={styles.tools}>
      <AdminToolbar list={list} label={t.order}/>
      {["zone","payment","placed","sort"].map((key,i) => {
        const facet = list.facets.find(f => f.key === key);
        const values = facet ? list.selected[key] : [list.sort];
        const label = facet?.label ?? t.sort;
        return <select className={styles.filter} key={key} aria-label={label} value={values.join(",")}
          onChange={e => list.change({ [key]: e.target.value })}>
          {facet && <option value="">{[o.anyZone,o.anyPayment,o.anytime][i]}</option>}
          {values.length > 1 && <option disabled value={values.join(",")}>{label} ({values.length})</option>}
          {(facet?.options ?? list.sorts).map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </select>;
      })}
    </div>
    <div className={styles.stages} role="group" aria-label={t.stage}>
      {shortcuts.map(({value,label,count}) => <button type="button" key={value} data-urgent={value === "new"} data-failed={value === "delivery_failed"} aria-pressed={value ? selected.includes(value) : !selected.length}
        onClick={() => list.change({ stage: value })}>{label} <span>{count}</span></button>)}
    </div>
    <select className={styles.mobileStage} aria-label={t.stage} value={selected.join(",")}
      onChange={e => list.change({ stage:e.target.value })}>
      {selected.length > 1 && <option disabled value={selected.join(",")}>{t.stage} ({selected.length})</option>}
      {shortcuts.map(({value,label,count}) => <option key={value} value={value}>{label} · {count}</option>)}
    </select>
    <p className={styles.count} role="status">{fill(o.showing, { start: visible.length ? start + 1 : 0, end: start + result.rows.length, count: visible.length })} · {list.sorts.find(s => s.value === list.sort)?.label}</p>
    {!visible.length?<Appear show from="none" className="admin-list-empty"><EmptyState fillPage icon={allOrders.length ? "search" : "orders"} title={allOrders.length ? o.noMatchTitle : o.firstTitle} body={allOrders.length ? o.noMatchBody : o.firstBody} action={hasFilters ? <Button variant="secondary" onClick={list.clear}>{dict.admin.common.clearFilters}</Button> : <Link className="admin-link-button admin-link-secondary" href="/">{dict.admin.common.viewStore}</Link>}/></Appear>:<>
      <div className={styles.panel}>
        <table className={styles.table}>
          <caption className="sr-only">{o.caption}</caption>
          <thead><tr>{[o.identity,o.colCustomer,o.amount,o.colStatus,o.colNext].map(label => <th key={label} scope="col">{label}</th>)}<th scope="col"><span className="sr-only">{o.open}</span></th></tr></thead>
          <AnimatedList as="tbody" items={result.rows} getKey={order => order.id} setKey={result.page} exit reorder>
            {order => {
              const {total,items} = orderTotals(order);
              const href = "/admin/orders/" + order.id;
              const stage = order.stage;
              const target = quickTarget(stage, mayAdvance);
              const pending = quick.pending.get(order.id);
              const next = nextOrderAction(order);
              const method = order.payment.received?.method;
              const cash = method ? method === "Cash" : order.payment.preference === "Cash on delivery";
              const minutes = Math.max(0, Math.floor((clock - Date.parse(order.placed)) / 60000));
              const hint = waiting(stage) ? o.call : stage === "out_for_delivery" && !order.payment.received
                ? fill(o.collect, {amount: formatTsh(total)}) : stage === "delivery_failed" && next ? dict.adminDelivery.retry
                : stage === "completed" && order.payment.received ? o.paid : next?.becomes && stage !== "cancelled" && stage !== "completed" ? dict.admin.nextAction[stage] : null;
              return <>
                <td className={styles.identity}>
                  <Link href={href}>{order.number}</Link> {order.channel === "demo" && <DemoChip/>}
                  <time dateTime={order.placed}>{whenExactly(order.placed,locale)}</time>
                </td>
                <td className={styles.customer}><strong>{order.customer.name}</strong>
                  <small><bdi>{formatPhoneE164(order.customer.phone)}</bdi> · {order.delivery.zone}</small></td>
                <td className={styles.amount}><strong>{formatTsh(total)}</strong>
                  <small>{itemCount(items,locale)} · {cash ? t.cash : t.digital}</small></td>
                <td className={styles.status}><Status stage={pending?.target ?? stage}/></td>
                <td className={styles.step}>
                  {pending?.saving ? <span role="status">{o.saving}</span>
                    : pending ? <UndoAdvance pending={pending} undo={() => quick.undo(order)}/>
                    : target ? <Button onClick={() => quick.start(order, target)}>{hint}</Button>
                    : stage !== "confirmed" && stage !== "preparing" ? hint : null}
                  {waiting(stage) && <small className={order.id === oldest?.id ? styles.oldest : undefined}>
                    {minutes < 60 ? fill(o.waiting, {minutes}) : fill(o.waitingHours, {hours: Math.floor(minutes / 60), minutes: minutes % 60})}{order.id === oldest?.id && " · " + o.oldest}
                  </small>}
                </td>
                <td className={styles.open}><Link href={href} aria-label={o.open + " " + order.number}>{o.open}<AdminIcon name="chevronRight" size={16} /></Link></td>
              </>;
            }}
          </AnimatedList>
        </table>
      </div>
    </>}
    <Pager list={list} result={result}/>
  </section>;
}
