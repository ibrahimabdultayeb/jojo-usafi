"use client";
import { DemoChip } from "@/components/admin/DemoChip";
import Link from "@/components/ui/LoadingLink";
import { AdminToolbar, Pager } from "@/components/admin/toolbar/AdminToolbar";
import { useAdminList, useToolbarCopy } from "@/components/admin/toolbar/useAdminList";
import { options, paginate } from "@/components/admin/toolbar/model";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { Appear } from "@/components/admin/motion/Appear";
import { CountTo } from "@/components/admin/motion/CountTo";
import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { parseOverviewRange } from "@/lib/admin/dashboard-range";
import { Badge, Button, Card, EmptyState } from "@/components/admin/ui";
import { formatTsh, whenExactly } from "@/lib/admin/format";
import { formatPhoneE164 } from "@/lib/domain/phone";

import { orderTotals, nextOrderAction, STAGE_LABEL, STAGE_TONE, type AdminOrder, type OrderStage } from "@/lib/admin/model";

function OrderCustomer({ order }: { order: AdminOrder }) {
  return <div className="admin-order-customer">
    <strong>{order.customer.name}</strong>
    <span className="admin-order-phone">{formatPhoneE164(order.customer.phone)}</span>
  </div>;
}

function OrderButton({ order }: { order: AdminOrder }) {
  const copy = useToolbarCopy().adminDelivery;
  const next = nextOrderAction(order);
  const label = next && order.stage === "delivery_failed" ? copy.retry : next?.label ?? "View order";
  return <Link href={`/admin/orders/${order.id}`} className="admin-order-open" aria-label={`${label} ${order.number}`}>
    <span>{label}</span>
  </Link>;
}

function paymentLabel(order: AdminOrder) {
  return order.payment.preference === "Cash on delivery" ? "Cash on delivery" : "Digital on delivery";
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

export function OrdersBrowser({orders: allOrders}: {orders:AdminOrder[];initialStage?:string}) {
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
  const t = useToolbarCopy().adminToolbar;
  const stages = Object.keys(STAGE_LABEL) as OrderStage[];
  const list = useAdminList([
    { key: "stage", label: t.stage, options: stages.map(value => ({value, label: t[value]})) },
    { key: "payment", label: t.payment, options: [{value:"unpaid",label:t.unpaid},{value:"paid",label:t.paid}] },
    { key: "method", label: t.method, options: [{value:"cash",label:t.cash},{value:"digital",label:t.digital}] },
    { key: "zone", label: t.zone, options: options([...allOrders.map(o => o.delivery.zone), ...params.getAll("zone")]) },
  ], [
    {value:"newest",label:t.newest},{value:"oldest",label:t.oldest},{value:"total",label:t.total},
  ], [
    ...range ? [{label: t[range.by] + " · " + from + " – " + to + " (EAT)", keys:["by","from","to"]}] : [],
    ...sku ? [{label: sku, keys:["sku"]}] : [],
  ]);
  const visible = allOrders.filter(order => {
    if (sku && !order.lines.some(line => line.sku === sku)) return false;
    if (range) {
      const stamp = orderDate(order, range.by);
      if (!stamp || !(Date.parse(stamp) >= range.start && Date.parse(stamp) < range.end)) return false;
    }
    const method = order.payment.received?.method;
    return list.matches([order.number, order.customer.name, order.customer.phone].join(" "), {
      stage: order.stage, zone: order.delivery.zone, payment: order.paymentStatus,
      method: method === "Cash" ? "cash" : method === "Mobile money" ? "digital" : undefined,
    });
  }).sort((a,b) => list.sort === "total" ? orderTotals(b).total - orderTotals(a).total
    : (list.sort === "oldest" ? 1 : -1) * (Date.parse(a.placed) - Date.parse(b.placed)));
  const result = paginate(visible, list.page);
  const hasFilters = list.q || list.scopes.length || Object.values(list.selected).some(values => values.length);
  return <>
    <AdminToolbar list={list} label={t.order}/>
    <p className="admin-result-count" role="status"><CountTo value={visible.length} format={String}/> of {allOrders.length} orders</p>
    {!visible.length?<Appear show from="none" className="admin-list-empty"><EmptyState fillPage icon={allOrders.length ? "search" : "bag"} title={allOrders.length ? "No orders match" : "Your first order starts here"} body={allOrders.length ? "Try a different status, delivery zone or search. Your other orders are still available." : "New customer orders will appear here, ready for you to review and prepare."} action={hasFilters ? <Button variant="secondary" onClick={list.clear}>Clear filters</Button> : <Link className="admin-link-button admin-link-secondary" href="/">View store</Link>}/></Appear>:<>
      <Card className="admin-orders-table-wrap">
        <table className="admin-orders-table">
          <caption className="sr-only">Orders with customer contact details, delivery zones, totals and next steps</caption>
          <thead><tr>{["Order / placed", "Customer", "Delivery zone", "Total / payment", "Status", "Next step"].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <AnimatedList as="tbody" items={result.rows} getKey={order => order.id} setKey={result.page} exit reorder>
            {order => {
              const totals = orderTotals(order);
              return <>
                <td>
                  <Link className="admin-order-number" href={`/admin/orders/${order.id}`}>{order.number}</Link> {order.channel === "demo" && <DemoChip/>}
                  <time className="admin-order-placed" dateTime={order.placed}>{whenExactly(order.placed)}</time>
                </td>
                <td><OrderCustomer order={order}/></td>
                <td>{order.delivery.zone}</td>
                <td>
                  <strong className="admin-order-total">{formatTsh(totals.total)}</strong>
                  <span className="admin-order-meta">{totals.items} {totals.items === 1 ? "item" : "items"}</span>
                  <span className="admin-order-meta">{paymentLabel(order)}</span>
                </td>
                <td><Badge tone={STAGE_TONE[order.stage]}>{STAGE_LABEL[order.stage]}</Badge></td>
                <td><OrderButton order={order}/></td>
              </>;
            }}
          </AnimatedList>
        </table>
      </Card>
      <div role="group" aria-label="Orders" className="contents">
      <AnimatedList as="ul" className="admin-order-cards" items={result.rows} getKey={order => order.id} setKey={result.page} exit reorder>
        {order => {
          const totals = orderTotals(order);
          return <>
            <Card className="admin-order-card">
              <div className="admin-order-card-heading">
                <Link className="admin-order-number" href={`/admin/orders/${order.id}`}>{order.number}</Link> {order.channel === "demo" && <DemoChip/>}
                <Badge tone={STAGE_TONE[order.stage]}>{STAGE_LABEL[order.stage]}</Badge>
              </div>
              <OrderCustomer order={order}/>
              <dl className="admin-order-facts">
                <div><dt>Placed</dt><dd><time dateTime={order.placed}>{whenExactly(order.placed)}</time></dd></div>
                <div><dt>Delivery zone</dt><dd>{order.delivery.zone}</dd></div>
                <div><dt>Items</dt><dd>{totals.items} {totals.items === 1 ? "item" : "items"}</dd></div>
                <div><dt>Payment</dt><dd>{paymentLabel(order)}</dd></div>
              </dl>
              <div className="admin-order-card-footer">
                <div><span className="admin-order-meta">Order total</span><strong className="admin-order-total">{formatTsh(totals.total)}</strong></div>
                <OrderButton order={order}/>
              </div>
            </Card>
          </>;
        }}
      </AnimatedList>
      </div>
    </>}
    <Pager list={list} result={result}/>
  </>;
}
