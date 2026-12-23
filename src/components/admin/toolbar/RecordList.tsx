"use client";

import type { ReactNode } from "react";
import { AnimatedRows } from "@/components/admin/motion/AnimatedRows";
import { CountTo } from "../motion/CountTo";
import { Card } from "../ui";
import { AdminToolbar, Pager } from "./AdminToolbar";
import { useAdminList, useToolbarCopy } from "./useAdminList";
import { options, paginate } from "./model";

// Keep the authorized server-rendered rows intact. Only the visible fields
// needed to search and order them accompany each row.
type Entry = {
  id: string;
  text: string;
  at: string | null;
  group: string;
  actor?: string;
  orders?: number;
  row: ReactNode;
};

export function RecordList({ mode, entries, empty }: { empty?: ReactNode; mode: "customer" | "activity" | "issue"; entries: Entry[] }) {
  const t = useToolbarCopy().adminToolbar;
  const issues = mode === "issue";
  const customer = mode === "customer";
  const groups = customer ? ["none","first","repeat"] as const
    : issues ? ["damaged","wrong_item","missing_item","other"] as const
    : ["audit","orders","inventory"] as const;
  const dates = [{value:"newest",label:t.newest},{value:"oldest",label:t.oldest}];
  const list = useAdminList([
    { key:"filter", label:customer ? t.orders : issues ? t.kind : t.source,
      options:groups.map(value => ({value, label:t[value]})) },
    ...mode === "activity" ? [{key:"actor",label:t.actor,options:options(entries.map(e=>e.actor))}] : [],
  ], customer ? [...dates, {value:"name",label:t.name},{value:"most",label:t.most}] : issues ? dates.reverse() : dates);
  const visible = entries.filter(e => list.matches(e.text, {filter:e.group, actor:e.actor}))
    .sort((a,b) => {
      if (list.sort === "name") return a.text.localeCompare(b.text);
      if (list.sort === "most") return (b.orders ?? 0) - (a.orders ?? 0);
      if (!a.at || !b.at) return Number(!!b.at) - Number(!!a.at);
      return (list.sort === "oldest" ? 1 : -1) * (Date.parse(a.at) - Date.parse(b.at));
    });
  const result = paginate(visible, list.page);
  return <>
    <AdminToolbar segmentedSort list={list} label={t[mode]}/>
    {!entries.length ? empty : issues
      ? <p className="admin-result-count" role="status">{visible.length ? visible.length + " / " + entries.length : t.empty}</p>
      : <p className="admin-result-count" role="status">{visible.length ? <><CountTo value={visible.length} format={String}/>{" / " + entries.length}</> : <span className="admin-list-fade">{t.empty}</span>}</p>}
    {result.rows.length > 0 && (issues ? <section aria-label={t.kind} className="mb-5">
      <AnimatedRows as="ul" items={result.rows} getKey={entry => entry.id} setKey={result.page} exit reorder
        className="grid min-w-0 grid-cols-1 gap-3">{entry => entry.row}</AnimatedRows>
    </section> :
      <Card><AnimatedRows as="ul" className={customer ? "" : "admin-timeline"} items={result.rows} getKey={entry => entry.id}
        setKey={result.page} exit reorder rowClassName={customer ? undefined : () => "min-w-0 [overflow-wrap:anywhere]"}>
        {entry => entry.row}
      </AnimatedRows></Card>)}
    <Pager list={list} result={result}/>
  </>;
}
