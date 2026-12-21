"use client";

import { useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { resolveIssue } from "@/lib/admin/resolve-issue";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { AdminToolbar, Pager } from "../toolbar/AdminToolbar";
import { useAdminList, useToolbarCopy } from "../toolbar/useAdminList";
import { paginate } from "../toolbar/model";
import { Appear } from "../motion/Appear";
import { CountTo } from "../motion/CountTo";
import { useAdminToast } from "../motion/Toast";
import { Button } from "../ui";
import "./orders-motion.css";

type Entry = { id: string; group: string; at: string; text: string; row: ReactNode };

// RecordList owns its count and renders issue cards directly. Use the same
// list model and controls here so keyed rows can survive a refresh for exit.
export function IssueList({ entries, empty }: { entries: Entry[]; empty: ReactNode }) {
  const t = useToolbarCopy().adminToolbar;
  const groups = ["damaged", "wrong_item", "missing_item", "other"] as const;
  const list = useAdminList([{ key: "filter", label: t.kind,
    options: groups.map(value => ({ value, label: t[value] })) }],
    [{ value: "oldest", label: t.oldest }, { value: "newest", label: t.newest }]);
  const visible = entries.filter(e => list.matches(e.text, { filter: e.group }))
    .sort((a, b) => (list.sort === "oldest" ? 1 : -1) * (Date.parse(a.at) - Date.parse(b.at)));
  const result = paginate(visible, list.page);
  const count = useRef<HTMLParagraphElement>(null);
  const focused = useRef<string | null>(null);
  const previous = useRef(result.rows);
  useLayoutEffect(() => {
    const index = previous.current.findIndex(row => row.id === focused.current);
    if (index >= 0 && !entries.some(row => row.id === focused.current)) {
      const neighbor = result.rows[Math.min(index, result.rows.length - 1)];
      const button = neighbor && document.getElementById("resolve-" + neighbor.id)?.querySelector("button");
      (button ?? count.current)?.focus({ preventScroll: true });
      focused.current = null;
    }
    previous.current = result.rows;
  }, [entries, result.rows]);

  return <>
    <AdminToolbar segmentedSort list={list} label={t.issue}/>
    {!entries.length && empty}
    <p ref={count} tabIndex={-1} className={entries.length ? "admin-result-count" : "sr-only"} role="status">
      {visible.length || !entries.length
        ? <><CountTo value={visible.length}/> / <CountTo value={entries.length}/></> : t.empty}
    </p>
    <section aria-label={t.kind} className={result.rows.length ? "mb-5" : ""}
      onFocusCapture={event => { focused.current = event.target.closest<HTMLElement>("[data-issue]")?.dataset.issue ?? null; }}>
      <AnimatedList items={result.rows} getKey={row => row.id} setKey={result.page} exit reorder
        className="order-issue-list grid min-w-0 grid-cols-1 gap-3">
        {row => <div data-issue={row.id}>{row.row}</div>}
      </AnimatedList>
    </section>
    <Pager list={list} result={result}/>
  </>;
}

export function ResolveIssue({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { toast, copy } = useAdminToast();
  const t = useToolbarCopy().admin.issues;
  function resolve() {
    setError(null);
    start(async () => {
      let message;
      try { message = await resolveIssue(id); }
      catch { message = t.offline; }
      if (!message) {
        toast({ message: copy.done });
        return;
      }
      setError(message);
      toast({ message, error: true, retry: () => document.getElementById("resolve-" + id)?.querySelector("button")?.click() });
    });
  }
  return <div className="mt-3" id={"resolve-" + id}>
    <Button state={pending ? "busy" : error ? "failed" : "idle"} onClick={resolve}>{t.resolve}</Button>
    <Appear show={!!error}><p className="mt-2" role="alert">{error}</p></Appear>
  </div>;
}
