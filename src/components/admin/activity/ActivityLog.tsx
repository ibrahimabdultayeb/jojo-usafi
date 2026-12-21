"use client";

import { useSearchParams } from "next/navigation";
import Link from "@/components/ui/LoadingLink";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { whenExactly } from "@/lib/admin/format";
import type { ActivityPage } from "@/lib/admin/activity-page";
import { AdminLoadingState, AdminState } from "../AdminState";
import { useAdminLocale } from "../AdminLocale";
import { AdminToolbar, Pager } from "../toolbar/AdminToolbar";
import { options } from "../toolbar/model";
import { useAdminList, useToolbarCopy } from "../toolbar/useAdminList";
import { usePagedData } from "../toolbar/usePagedData";
import { activityControls } from "./config";

/** A log has no stages, so List only: pages, page size, search, filters and sort. */
export function ActivityLog({ catalogue }: { catalogue: boolean }) {
  const dict = useToolbarCopy();
  const locale = useAdminLocale();
  const t = dict.admin.activity;
  const controls = activityControls(dict, catalogue, new URLSearchParams(useSearchParams().toString()).getAll("actor"));
  const state = useAdminList(controls.facets, controls.sorts, [], { id: "activity", board: false });
  const { data, pending, error, reload } = usePagedData<ActivityPage>(state, "/admin/more/activity/records");
  const failure = error ? <AdminState cardless tone="error" icon="error" title={dict.adminOverview.error}
    body={error === 401 ? dict.admin.auth.signedOut : error === 403 ? dict.admin.auth.forbidden : t.unavailable}
    action={<button type="button" className="admin-link-button" onClick={reload}>{dict.adminOverview.retry}</button>}/> : null;
  if (!data) return failure ?? <AdminLoadingState/>;
  const result = data.result;
  // "Recorded by" offers every name in the whole log, not only this page's.
  const list = { ...state, facets: state.facets.map(f => f.key === "actor"
    ? { ...f, options: options([...result.actors, ...state.selected.actor]) } : f) };
  const filtered = !!list.q.trim() || Object.values(list.selected).some(values => values.length > 0);

  return <Pager list={list} data={data} pending={pending}
    toolbar={<AdminToolbar segmentedSort list={list} label={dict.adminToolbar.activity}/>}
    error={failure}>
    {!result.all ? <AdminState cardless icon="activityLog" title={t.emptyTitle} body={t.emptyBody}/>
    : !result.total ? <AdminState cardless icon="search" title={t.noMatchTitle} body={t.noMatchBody}
      action={filtered ? <button type="button" className="admin-link-button" onClick={list.clear}>{dict.adminToolbar.clear}</button> : undefined}/>
    : <AnimatedList as="ul" navigation className="admin-timeline" label={t.title}>
      {result.rows.map(e => <li key={e.key} className="min-w-0 [overflow-wrap:anywhere]" data-entry={e.key}>
        {e.changes ? (
          <details>
            <summary className="min-h-11 cursor-pointer py-2.5"><strong>{e.text}</strong></summary>
            {e.href && <Link href={e.href} className="underline">{t.openProduct}</Link>}
            {e.changes.length ? (
              <dl className="my-2 space-y-2">
                {e.changes.map(change => (
                  <div key={change.label}>
                    <dt className="font-medium">{change.label}</dt>
                    <dd>{change.from} → {change.to}</dd>
                  </div>
                ))}
              </dl>
            ) : <p>{t.noDetails}</p>}
          </details>
        ) : e.href ? <Link href={e.href}><strong>{e.text}</strong></Link> : <strong>{e.text}</strong>}
        <p>{e.by} · {whenExactly(e.at, locale)}</p>
      </li>)}
    </AnimatedList>}
  </Pager>;
}
