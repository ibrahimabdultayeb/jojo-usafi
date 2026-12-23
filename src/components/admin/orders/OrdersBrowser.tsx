"use client";

import { useSearchParams } from "next/navigation";
import { DemoChip } from "@/components/admin/DemoChip";
import GlideSelect from "@/components/ui/GlideSelect";
import Link from "@/components/ui/LoadingLink";
import { AnimatedRows } from "@/components/admin/motion/AnimatedRows";
import { AdminToolbar, Pager } from "../toolbar/AdminToolbar";
import { Board } from "../toolbar/Board";
import { useAdminList, useToolbarCopy } from "../toolbar/useAdminList";
import { usePagedData } from "../toolbar/usePagedData";
import { options } from "../toolbar/model";
import { AdminLoadingState } from "../AdminState";
import { Button, EmptyState } from "../ui";
import { formatTsh, itemCount, whenExactly } from "@/lib/admin/format";
import { formatPhoneE164 } from "@/lib/domain/phone";
import { useAdminLocale } from "../AdminLocale";
import { fill } from "@/lib/i18n";
import { nextOrderAction, type OrderStage } from "@/lib/admin/model";
import type { OrdersPage, OrderRow } from "@/lib/admin/order-page";
import { Segment } from "../kit/Segment";
import { PageHeader } from "../kit/PageHeader";
import { StatusChip } from "../kit/StatusMark";
import { AdminIcon } from "../kit/AdminIcon";
import { UndoAdvance, useQuickAdvances } from "./QuickAdvance";
import { quickTarget } from "./delayedAdvance";
import { STAGE_PROGRESS, stageTone } from "./orderDetailModel";
import { orderControls, stages } from "./config";
import { Age, detailHref, PageError, useClock } from "./ListParts";
import styles from "./OrdersBrowser.module.css";

export function OrdersBrowser({ now, mayAdvance }: { now:number; mayAdvance:boolean }) {
  const clock = useClock(now);
  const dict = useToolbarCopy();
  const t = dict.adminToolbar;
  const o = dict.admin.orders;
  const locale = useAdminLocale();
  const controls = orderControls(dict,new URLSearchParams(useSearchParams().toString()));
  const state = useAdminList(controls.facets,controls.sorts,controls.scopes,{ id:"orders",board:true });
  const { data,pending,more,error,reload } = usePagedData<OrdersPage>(state,"/admin/orders/records");
  const quick = useQuickAdvances(reload);
  if (!data) return error ? <PageError error={error} reload={reload}/> : <AdminLoadingState/>;
  const result = data.result;
  const list = { ...state,facets:state.facets.map(f => f.key === "zone"
    ? { ...f,options:options([...result.zones,...state.selected.zone]) } : f) };
  const selected = list.selected.stage;
  const hasFilters = list.q || list.scopes.length || Object.values(list.selected).some(values => values.length);
  const shortcuts = [
    { value:"",label:o.all,count:stages.reduce((n,s) => n + (result.counts[s] ?? 0),0) },
    ...stages.filter(s => s !== "awaiting_confirmation" || selected.includes(s) || result.awaiting)
      .map(value => ({ value,label:dict.admin.stages[value],count:result.counts[value] ?? 0 })),
  ];
  if (selected.length > 1) shortcuts.push({ value:selected.join(","),
    label:selected.map(stage => t[stage as OrderStage]).join(" + "),count:result.total });

  function render(order:OrderRow, card:boolean) {
    const href = detailHref(order.id,list.resetKey);
    const { stage,total,placed } = order;
    const target = quickTarget(stage,mayAdvance);
    const action = quick.pending.get(order.id);
    const shown = action?.target ?? stage;
    const next = nextOrderAction(order);
    const waiting = stage === "new" || stage === "awaiting_confirmation";
    const hint = waiting ? o.call : stage === "out_for_delivery" && !order.paid
      ? fill(o.collect,{amount:formatTsh(total)}) : stage === "delivery_failed" && next ? dict.adminDelivery.retry
      : stage === "completed" && order.paid ? o.paid
      : next && stage !== "cancelled" && stage !== "completed" ? dict.admin.nextAction[stage] : null;
    const identity = <Link prefetch={false} href={href}>
      <strong>{order.number}</strong> {order.channel === "demo" && <DemoChip/>}
      <time dateTime={placed}>{whenExactly(placed,locale)}</time>
    </Link>;
    const customer = <><strong>{order.name}</strong>
      <small><bdi>{formatPhoneE164(order.phone)}</bdi> · {order.zone}</small></>;
    const amount = <><strong>{formatTsh(total)}</strong>
      <small>{itemCount(order.items,locale)} · {order.cash ? t.cash : t.digital}</small></>;
    const status = <StatusChip tone={stageTone(shown)} progress={STAGE_PROGRESS[shown]}>{dict.admin.stages[shown]}</StatusChip>;
    const step = <>
      {action?.saving ? <span role="status">{o.saving}</span>
        : action ? <UndoAdvance pending={action} undo={() => quick.undo(order)}/>
        : target ? <Button onClick={() => quick.start(order,target)}>{hint}</Button>
        : stage !== "confirmed" && stage !== "preparing" ? hint : null}
      {(waiting || card) && <Age clock={clock} at={placed} waiting={waiting} oldest={order.id === result.oldest}/>}
    </>;
    const open = <Link prefetch={false} href={href} aria-label={o.open + " " + order.number}>
      {o.open}<AdminIcon name="chevronRight" size={16}/></Link>;
    return card ? <article className={styles.card} data-order={order.id}>
      <div>{identity}</div><div>{status}</div><div>{customer}</div><div>{amount}</div>
      <div className={styles.step}>{step}</div><div className={styles.open}>{open}</div>
    </article> : <>
      <td className={styles.identity} data-order={order.id}>{identity}</td>
      <td className={styles.customer}>{customer}</td>
      <td className={styles.amount}>{amount}</td>
      <td className={styles.status}>{status}</td>
      <td className={styles.step}>{step}</td>
      <td className={styles.open}>{open}</td>
    </>;
  }

  return <section className={"admin-kit admin-page " + styles.page} data-admin-width="wide">
    <PageHeader title={o.title} description={fill(o.subtitle,{ count:result.all })}/>
    <Pager list={list} data={data} pending={pending}
      toolbar={<>
        <div className={styles.tools}>
          <AdminToolbar segmentedSort list={list} label={t.order}/>
          {["zone","payment","placed","sort"].map((key,i) => {
            const facet = list.facets.find(f => f.key === key);
            const values = facet ? list.selected[key] : [list.sort];
            const label = facet?.label ?? t.sort;
            const value = values.join(",");
            return <GlideSelect className={styles.filter} key={key} ariaLabel={label} size="lg"
              value={value} onChange={next => list.change({ [key]: next })}
              align={i % 2 ? "right" : "left"} menuWidth={208}
              options={[
                ...(facet ? [{ value: "", label: [o.anyZone, o.anyPayment, o.anytime][i] }] : []),
                ...(values.length > 1 ? [{ value, label: label + " (" + values.length + ")", disabled: true }] : []),
                ...(facet?.options ?? list.sorts),
              ]}/>;
          })}
        </div>
        <Segment label={t.stage} items={shortcuts} value={selected.join(",")} onChange={stage => list.change({ stage })}/>
      </>}
      boardSummary={t.board + " · " + result.total}
      error={error ? <PageError error={error} reload={reload}/> : null}>
      {!result.total ? <EmptyState fillPage icon={result.all ? "search" : "orders"}
        title={result.all ? o.noMatchTitle : o.firstTitle} body={result.all ? o.noMatchBody : o.firstBody}
        action={hasFilters ? <Button variant="secondary" onClick={list.clear}>{dict.admin.common.clearFilters}</Button>
          : <Link className="admin-link-button admin-link-secondary" href="/">{dict.admin.common.viewStore}</Link>}/>
      : data.view === "board" ? <Board label={t.board} pending={pending} more={more}
        columns={controls.columns.map(c => ({...c,...result.columns[c.id]}))} getKey={order => order.id}>
        {order => render(order,true)}
      </Board> : <div className={styles.panel}>
        <table className={styles.table}>
          <caption className="sr-only">{o.caption}</caption>
          <thead><tr>{[o.identity,o.colCustomer,o.amount,o.colStatus,o.colNext].map(label =>
            <th key={label} scope="col">{label}</th>)}<th scope="col"><span className="sr-only">{o.open}</span></th></tr></thead>
          <AnimatedRows as="tbody" items={result.rows} getKey={order => order.id} setKey={result.page} exit reorder>
            {order => render(order,false)}
          </AnimatedRows>
        </table>
      </div>}
    </Pager>
  </section>;
}
