"use client";

import Link from "@/components/ui/LoadingLink";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { formatTsh, whenWords } from "@/lib/admin/format";
import type { CustomerCard, CustomersPage } from "@/lib/admin/customer-page";
import { fill, localeTag } from "@/lib/i18n";
import { AdminIcon } from "../kit/AdminIcon";
import { DemoChip } from "../DemoChip";
import { AdminLoadingState, AdminState } from "../AdminState";
import { useAdminLocale } from "../AdminLocale";
import { AdminToolbar, Pager } from "../toolbar/AdminToolbar";
import { Board } from "../toolbar/Board";
import { useAdminList, useToolbarCopy } from "../toolbar/useAdminList";
import { usePagedData } from "../toolbar/usePagedData";
import { customerControls, type CustomerLane } from "./config";
import styles from "./customers.module.css";

/** The record keeps the list's address, so its Back link returns to the same page. */
export function customerHref(id: string, list: string, origin?: "regular") {
  const params = new URLSearchParams(origin ? { origin, list } : { list });
  return "/admin/customers/" + id + "?" + params;
}

function initials(name: string) {
  return name.split(" ").map(part => part[0]).slice(0, 2).join("");
}

export function CustomersBrowser({ finance }: { finance: boolean }) {
  const dict = useToolbarCopy();
  const locale = useAdminLocale();
  const t = dict.admin.customers;
  const r = dict.adminRhythm;
  const controls = customerControls(dict);
  const list = useAdminList(controls.facets, controls.sorts, [], { id: "customers", board: finance });
  const { data, pending, more, error, reload } = usePagedData<CustomersPage>(list, "/admin/customers/records");
  const failure = error ? <AdminState cardless tone="error" icon="error" title={dict.adminOverview.error}
    body={error === 401 ? dict.admin.auth.signedOut : error === 403 ? dict.admin.auth.forbidden : t.unavailable}
    action={<button type="button" className="admin-link-button" onClick={reload}>{dict.adminOverview.retry}</button>}/> : null;
  if (!data) return failure ?? <AdminLoadingState/>;
  const result = data.result;
  const filtered = !!list.q.trim() || Object.values(list.selected).some(values => values.length > 0);
  const date = new Intl.DateTimeFormat(localeTag[locale], { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const laneOf = new Map(Object.entries(result.columns).flatMap(([lane, group]) =>
    group.rows.map(c => [c.id, lane as CustomerLane] as const)));
  const facts = (c: CustomerCard) => fill(c.orders === 1 ? t.orderOne : t.orderMany, { count: c.orders })
    + " · " + t.last + " " + whenWords(c.lastOrder, locale).toLowerCase();

  function status(c: CustomerCard, lane: CustomerLane) {
    if (lane === "due") return { tone: c.status === "overdue" ? "bad" : "warn", text: c.status === "overdue" ? r.overdue : r.due };
    if (lane !== "returning") return null;
    return { tone: "calm", text: c.status === "later" && c.dueDate ? fill(r.later, { date: date.format(new Date(c.dueDate)) }) : r.unknown };
  }

  const outside = data.view === "board" && result.outside > 0 && <p className={styles.outside} role="note">
    <span>{result.outside === 1 ? t.outsideOne : fill(t.outside, { n: result.outside })}</span>
    <button type="button" className="admin-link-button admin-link-secondary" onClick={() => list.change({ view: "list" })}>
      {t.showList}</button>
  </p>;

  return <>
    <Pager list={list} data={data} pending={pending}
      toolbar={<AdminToolbar segmentedSort list={list} label={dict.adminToolbar.customer}/>}
      boardSummary={dict.adminToolbar.board + " · " + result.total}
      error={failure}>
      {!result.all ? <AdminState cardless icon="customers" title={t.emptyTitle} body={t.emptyBody}/>
      : !result.total && !outside ? <AdminState cardless icon="search" title={t.noMatchTitle} body={t.noMatchBody}
        action={filtered ? <button type="button" className="admin-link-button" onClick={list.clear}>{dict.adminToolbar.clear}</button> : undefined}/>
      : data.view === "board" ? <div className={styles.board}>
        {outside}
        {result.total > 0 && <Board label={dict.adminToolbar.board} pending={pending} more={more} getKey={c => c.id}
          columns={controls.columns.map(column => ({ ...column, ...result.columns[column.id] }))}>
          {c => {
            const badge = status(c, laneOf.get(c.id)!);
            return <Link prefetch={false} href={customerHref(c.id, list.resetKey)} className={styles.card} data-customer={c.id}>
              <strong>{c.name}{c.demo && <DemoChip/>}</strong>
              <bdi className={styles.phone}>{c.phone}</bdi>
              {badge && <span className={styles.badge} data-tone={badge.tone}>{badge.text}</span>}
              <span className={styles.facts}>{fill(c.paidOrders === 1 ? t.completedOne : t.completedMany, { count: c.paidOrders ?? 0 })
                + " · " + t.last + " " + whenWords(c.paidLast, locale).toLowerCase()}</span>
              {c.spendTzs !== undefined && <span className={styles.money}>{formatTsh(c.spendTzs)} <small>{t.spent}</small></span>}
            </Link>;
          }}
        </Board>}
      </div>
      : <AnimatedList as="ul" navigation label={t.title} className={styles.rows}>
        {result.rows.map(c => <li key={c.id}>
          <Link prefetch={false} href={customerHref(c.id, list.resetKey)}
            className="admin-customer-row transition-colors hover:bg-slate-50" data-customer={c.id}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-medium text-white" aria-hidden>
              {initials(c.name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block break-words text-sm font-medium text-slate-900">{c.name} {c.demo && <DemoChip/>}</span>
              <span className="block break-words text-[13px] font-semibold text-slate-500 tabular-nums">{c.phone}</span>
              <span className="mt-1 block text-[13px] font-normal text-slate-500 tabular-nums">{facts(c)}</span>
            </span>
            {c.spendTzs !== undefined && <span className="admin-customer-spend shrink-0 text-right">
              <span className="block text-sm font-semibold text-slate-900 tabular-nums">{formatTsh(c.spendTzs)}</span>
              <span className="block text-[13px] font-medium text-slate-400">{t.spent}</span>
            </span>}
            <AdminIcon name="chevronRight" className="shrink-0 text-slate-300" size={16}/>
          </Link>
        </li>)}
      </AnimatedList>}
    </Pager>
    {finance && data.view === "board" && <div className={styles.note}>
      <details><summary>{t.boardHow}</summary><p>{t.boardMethod}</p></details>
    </div>}
  </>;
}
