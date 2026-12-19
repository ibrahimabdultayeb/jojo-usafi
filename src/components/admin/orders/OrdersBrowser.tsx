"use client";
import { DemoChip } from "@/components/admin/DemoChip";
import Link from "@/components/ui/LoadingLink";
import { ListToolbar, useListFilter } from "../ListToolbar";
import GlideSelect from "@/components/ui/GlideSelect";
import { FilterTabs } from "@/components/ui/FilterTabs";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { parseOverviewRange } from "@/lib/admin/dashboard-range";
import { Badge, Button, Card, EmptyState } from "@/components/admin/ui";
import { formatTsh, whenExactly } from "@/lib/admin/format";
import { formatPhoneE164 } from "@/lib/domain/phone";

import { orderTotals, NEXT_ACTION, STAGE_LABEL, STAGE_TONE, type AdminOrder, type OrderStage } from "@/lib/admin/model";

const FILTERS: {key:string;label:string;stages:OrderStage[]}[] = [
  {key:"all",label:"All",stages:[]},
  {key:"new",label:"New",stages:["new"]},
  {key:"awaiting_confirmation",label:"Awaiting confirmation",stages:["awaiting_confirmation"]},
  {key:"confirmed",label:"Confirmed",stages:["confirmed"]},
  {key:"preparing",label:"Preparing",stages:["preparing"]},
  {key:"out_for_delivery",label:"Out for delivery",stages:["out_for_delivery"]},
  {key:"completed",label:"Completed",stages:["completed"]},
  {key:"exceptions",label:"Exceptions",stages:["cancelled","delivery_failed"]},
];

function OrderCustomer({ order }: { order: AdminOrder }) {
  return <div className="admin-order-customer">
    <strong>{order.customer.name}</strong>
    <span className="admin-order-phone">{formatPhoneE164(order.customer.phone)}</span>
  </div>;
}

function OrderButton({ order }: { order: AdminOrder }) {
  const label = NEXT_ACTION[order.stage]?.label ?? "View order";
  return <Link href={`/admin/orders/${order.id}`} className="admin-order-open" aria-label={`${label} ${order.number}`}>
    <span>{label}</span>
  </Link>;
}

function paymentLabel(order: AdminOrder) {
  return order.payment.preference === "Cash on delivery" ? "Cash on delivery" : "Digital on delivery";
}

const confirmation = { key: "new,awaiting_confirmation", label: "To confirm", stages: ["new", "awaiting_confirmation"] as OrderStage[] };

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

export function OrdersBrowser({orders: allOrders,initialStage}: {orders:AdminOrder[];initialStage?:string}) {
  const [stage, setFilter] = useListFilter("stage", initialStage);
  const params = useSearchParams();
  const from = params.get("from") ?? undefined;
  const to = params.get("to") ?? undefined;
  const by = params.get("by");
  const unpaid = params.get("payment") === "unpaid";
  const scopedZone = params.get("zone");
  const sku = params.get("sku");
  const method = params.get("method");
  const received = method === "cash" ? "Cash" : method === "digital" ? "Mobile money" : null;
  const range = useMemo(() => {
    if (!from || !to || !by || !Object.hasOwn(dateLabels, by)) return null;
    const dates = parseOverviewRange({ from, to });
    if (dates.invalid) return null;
    return { by: by as DateBasis, start: Date.parse(dates.query.from), end: Date.parse(dates.query.to) };
  }, [from, to, by]);
  const orders = useMemo(() => allOrders.filter(order => {
    if (unpaid && order.paymentStatus !== "unpaid") return false;
    if (received && order.payment.received?.method !== received) return false;
    if (scopedZone && order.delivery.zone !== scopedZone) return false;
    if (sku && !order.lines.some(line => line.sku === sku)) return false;
    if (!range) return true;
    const stamp = orderDate(order, range.by);
    if (!stamp) return false;
    const time = Date.parse(stamp);
    return time >= range.start && time < range.end;
  }), [allOrders, unpaid, range, received, scopedZone, sku]);
  function clearScope() {
    const url = new URL(window.location.href);
    for (const key of ["from", "to", "by", "payment", "zone", "sku", "method"]) url.searchParams.delete(key);
    window.history.pushState(null, "", url.href);
  }
  const filter = stage === confirmation.key || FILTERS.some(f => f.key === stage) || stage === "delivery_failed" || stage === "cancelled" ? stage : "all";
  const [term,setTerm] = useState("");
  const [zone,setZone] = useState("");
  const [sort,setSort] = useState("newest");
  const zones = useMemo(()=>Array.from(new Set(orders.map(o=>o.delivery.zone))).sort(),[orders]);
  const tabs = filter === confirmation.key ? [...FILTERS, confirmation] : (filter==="delivery_failed"||filter==="cancelled")?[...FILTERS,{key:filter,label:STAGE_LABEL[filter],stages:[filter] as OrderStage[]}]:FILTERS;
  const visible = useMemo(()=>{
    const active = filter === confirmation.key ? confirmation : FILTERS.find(f=>f.key===filter);
    const stages = active?.stages ?? [filter];
    const q = term.trim().toLowerCase().replace(/\s/g,"");
    return orders.filter(o=>(!stages.length||stages.includes(o.stage))&&(!zone||o.delivery.zone===zone)&&(!q||[o.number,o.customer.name,o.customer.phone].some(field=>field.toLowerCase().replace(/\s/g,"").includes(q))))
      .sort((a,b)=>sort==="total"?orderTotals(b).total-orderTotals(a).total:sort==="oldest"?Date.parse(a.placed)-Date.parse(b.placed):Date.parse(b.placed)-Date.parse(a.placed));
  },[orders,filter,term,zone,sort]);
  const count = (stages:OrderStage[])=>stages.length?orders.filter(o=>stages.includes(o.stage)).length:orders.length;
  const scoped = unpaid || range || scopedZone || sku || received;
  const hasFilters = !!scoped || filter!=="all"||term||zone||sort!=="newest";
  const clearFilters = () => {if (scoped) clearScope();setFilter("all");setTerm("");setZone("");setSort("newest");};
  return <>
    {scoped && <p className="flex flex-wrap items-center gap-3 text-sm">
      {unpaid ? "Unpaid" : range && `${range && dateLabels[range.by]} · ${from} – ${to} (EAT)`}
      {[scopedZone, sku, received].filter(Boolean).join(" · ")}
      <button type="button" className="min-h-11 text-blue-400 underline" onClick={clearScope}>Remove filter</button>
    </p>}
    <ListToolbar term={term} onSearch={setTerm} label="Search orders" placeholder="Order number, customer or phone"
      refined={!!zone || sort !== "newest"} options={<>
      <GlideSelect ariaLabel="Delivery zone" value={zone} onChange={setZone} options={[{value:"",label:"All zones"},...zones.map(value=>({value,label:value}))]}/>
      <GlideSelect ariaLabel="Sort orders" value={sort} onChange={setSort} options={[{value:"newest",label:"Newest first"},{value:"oldest",label:"Oldest first"},{value:"total",label:"Highest total"}]}/>
      {hasFilters && <button type="button" onClick={clearFilters}>Clear filters</button>}
    </>}>
      <FilterTabs label="Filter orders by status" value={filter} onChange={setFilter} items={tabs.map(tab=>({value:tab.key,label:tab.label,count:count(tab.stages)}))}/>
    </ListToolbar>
    <p className="admin-result-count" role="status">{visible.length} of {allOrders.length} orders</p>
    {!visible.length?<EmptyState fillPage icon={allOrders.length ? "search" : "bag"} title={allOrders.length ? "No orders match" : "Your first order starts here"} body={allOrders.length ? "Try a different status, delivery zone or search. Your other orders are still available." : "New customer orders will appear here, ready for you to review and prepare."} action={hasFilters ? <Button variant="secondary" onClick={clearFilters}>Clear filters</Button> : <Link className="admin-link-button admin-link-secondary" href="/">View store</Link>}/>:<>
      <Card className="admin-orders-table-wrap">
        <table className="admin-orders-table">
          <caption className="sr-only">Orders with customer contact details, delivery zones, totals and next steps</caption>
          <thead><tr>{["Order / placed", "Customer", "Delivery zone", "Total / payment", "Status", "Next step"].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <AnimatedList as="tbody" resetKey={`${filter}:${term}:${zone}:${sort}`}>
            {visible.map(order => {
              const totals = orderTotals(order);
              return <tr key={order.id}>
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
              </tr>;
            })}
          </AnimatedList>
        </table>
      </Card>
      <AnimatedList as="ul" className="admin-order-cards" label="Orders" resetKey={`${filter}:${term}:${zone}:${sort}`}>
        {visible.map(order => {
          const totals = orderTotals(order);
          return <li key={order.id}>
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
          </li>;
        })}
      </AnimatedList>
    </>}
  </>;
}
