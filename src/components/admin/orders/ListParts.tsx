"use client";

import { useEffect, useState } from "react";
import { AdminState } from "../AdminState";
import { Pager } from "../toolbar/AdminToolbar";
import { pageRange, type PageSize } from "../toolbar/model";
import { useToolbarCopy, type AdminList } from "../toolbar/useAdminList";
import { fill } from "@/lib/i18n";
import styles from "./OrdersBrowser.module.css";

export function useClock(now:number) {
  const [clock,setClock] = useState(now);
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()),60000);
    return () => clearInterval(timer);
  },[]);
  return clock;
}

export function Age({ clock, at, waiting = false, oldest = false }: {
  clock:number; at:string; waiting?:boolean; oldest?:boolean;
}) {
  const o = useToolbarCopy().admin.orders;
  const minutes = Math.max(0, Math.floor((clock - Date.parse(at)) / 60000));
  return <small className={oldest ? styles.oldest : undefined}>
    {waiting && minutes < 60 ? fill(o.waiting,{minutes})
      : fill(waiting ? o.waitingHours : o.age,{hours:Math.floor(minutes/60),minutes:minutes%60})}
    {oldest && " · " + o.oldest}
  </small>;
}

export function PageBar({ list, data, pending }: {
  list:AdminList; data:{ result:{ total:number; page:number }; per:PageSize; view:AdminList["view"] }; pending:boolean;
}) {
  const t = useToolbarCopy().adminToolbar;
  const { total,page } = data.result;
  return <div className={styles.pageBar} data-page-bar="" aria-busy={pending} tabIndex={-1}>
    {data.view === "list" ? <Pager list={{ ...list,per:data.per }} result={pageRange(total,page,data.per)}/>
      : <span role="status">{t.board} · {total}</span>}
  </div>;
}

export function PageError({ error,reload }: { error:number; reload:()=>void }) {
  const dict = useToolbarCopy();
  return <AdminState cardless tone="error" icon="error" title={dict.adminOverview.error}
    body={error === 401 ? dict.admin.auth.signedOut : error === 403 ? dict.admin.auth.forbidden : dict.admin.orders.unavailable}
    action={<button type="button" className="admin-link-button" onClick={reload}>{dict.adminOverview.retry}</button>}/>;
}

// Limit the breadcrumb destination to one of these two lists.
export function detailHref(id:string, query:string, issues = false) {
  return "/admin/orders/" + id + "?" + new URLSearchParams({ origin:issues ? "order-issues" : "orders", list:query });
}
