"use client";

import { useLayoutEffect, useRef } from "react";
import Link from "@/components/ui/LoadingLink";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { useAdminLocale } from "../AdminLocale";
import { AdminLoadingState } from "../AdminState";
import { DemoChip } from "../DemoChip";
import { StatusChip } from "../kit/StatusMark";
import { AdminToolbar } from "../toolbar/AdminToolbar";
import { Board } from "../toolbar/Board";
import { PageTransition } from "../toolbar/Paging";
import { useAdminList, useToolbarCopy } from "../toolbar/useAdminList";
import { usePagedData } from "../toolbar/usePagedData";
import { Button, Card } from "../ui";
import { formatTsh, whenExactly } from "@/lib/admin/format";
import type { IssueRow, IssuesPage } from "@/lib/admin/order-page";
import { issueControls } from "./config";
import { Age, detailHref, PageBar, PageError, useClock } from "./ListParts";
import { ResolveIssue } from "./ResolveIssue";
import styles from "./OrdersBrowser.module.css";
import "./orders-motion.css";

export function OrderIssues({ now }: { now:number }) {
  const locale = useAdminLocale();
  const dict = useToolbarCopy();
  const t = dict.admin.issues;
  const labels = dict.adminToolbar;
  const controls = issueControls(dict);
  const list = useAdminList(controls.facets,controls.sorts,[],{id:"order-issues",board:true});
  const { data,pending,more,error,reload } = usePagedData<IssuesPage>(list,"/admin/order-issues/records");
  const result = data?.result;
  const filtered = !!list.q.trim() || list.selected.filter.length > 0;
  const clock = useClock(now);
  const root = useRef<HTMLDivElement>(null);
  const resolved = useRef<{ id:string; index:number } | null>(null);

  useLayoutEffect(() => {
    const focus = resolved.current;
    if (!focus || !result || pending) return;
    resolved.current = null;
    if (error || !root.current) return;
    const rows = data.view === "board" ? result.columns.open.rows : result.rows;
    const neighbor = rows[Math.min(focus.index,rows.length-1)];
    const button = neighbor && document.getElementById("resolve-" + neighbor.id)?.querySelector("button");
    const card = root.current.querySelector<HTMLElement>('[data-active=true] [data-issue="' + focus.id + '"] a');
    (button ?? card ?? root.current.querySelector<HTMLElement>("[data-page-bar]"))?.focus({preventScroll:true});
  },[pending,data,result,error]);

  if (!data || !result) return error ? <PageError error={error} reload={reload}/> : <AdminLoadingState/>;
  const board = data.view === "board";
  const open = board ? result.columns.open.rows : result.rows;
  function render(issue:IssueRow) {
    const content = <>
      <div className="flex flex-wrap items-center gap-3">
        <Link prefetch={false} className={styles.issueLink} href={detailHref(issue.orderId,list.resetKey,true)}>
          <strong>{issue.number}</strong>
        </Link>
        {issue.channel === "demo" && <DemoChip/>}
        <strong>{labels[issue.kind]}</strong>
        <StatusChip tone={issue.status === "open" ? "warning" : "success"}>{t[issue.status]}</StatusChip>
        <time className="text-sm" dateTime={issue.at}>{whenExactly(issue.at,locale)}</time>
      </div>
      {board && <>
        <div><strong>{issue.name}</strong> · {issue.zone}</div>
        {issue.total !== undefined && <strong>{formatTsh(issue.total)}</strong>}
        <Age at={issue.at} clock={clock} waiting={issue.status === "open"}/>
      </>}
      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">{issue.message}</p>
      {issue.status === "open" && <ResolveIssue id={issue.id} onSaved={() => {
        resolved.current = {id:issue.id,index:open.findIndex(row => row.id === issue.id)};
        reload();
      }}/>}
    </>;
    return <article data-issue={issue.id} className={board ? styles.card : undefined}>
      {board ? content : <Card className="p-4">{content}</Card>}
    </article>;
  }

  return <div ref={root} className={"admin-kit " + styles.page}>
    <div className={styles.tools}><AdminToolbar list={list} label={labels.issue} segmentedSort/></div>
    <PageBar list={list} data={data} pending={pending}/>
    <section aria-label={labels.kind} aria-busy={pending} data-results="">
      {error ? <PageError error={error} reload={reload}/> : <PageTransition identity={data.key}>
        {!result.total ? <Card className="p-5">
          <p role="status">{filtered ? labels.empty : t.none}</p>
          {filtered && <Button variant="secondary" onClick={list.clear}>{dict.admin.common.clearFilters}</Button>}
        </Card> : board ? <Board columns={controls.columns.map(c => ({...c,...result.columns[c.id]}))}
          label={labels.board} getKey={issue => issue.id} pending={pending} more={more}>
          {render}
        </Board> : <AnimatedList items={result.rows} getKey={row => row.id} setKey={result.page} exit reorder
          className="order-issue-list grid min-w-0 grid-cols-1 gap-3">
          {render}
        </AnimatedList>}
      </PageTransition>}
    </section>
  </div>;
}
