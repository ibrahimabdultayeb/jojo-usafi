"use client";

import { startTransition, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/admin/ui";
import { FuseButton } from "../kit/FuseButton";
import { SpringCheck } from "../kit/SpringCheck";
import { useAdminToast } from "../motion/Toast";
import { useToolbarCopy } from "../toolbar/useAdminList";
import { fill } from "@/lib/i18n";
import { delayedAdvance } from "./delayedAdvance";
import styles from "./OrderDetail.module.css";

type Pending = { action: ReturnType<typeof delayedAdvance>; saving: boolean };

function UndoResolve({ action, undo }: { action: Pending["action"]; undo: () => void }) {
  const { orders } = useToolbarCopy().admin;
  // attach() pauses the background timer while the kit's fuse shows; its return value resumes it.
  useLayoutEffect(() => action.attach(), [action]);
  return <FuseButton durationMs={action.remaining()} label={orders.undo}
    timeLeft={count => fill(orders.seconds, { count })} undone={orders.undone} expired={orders.saving}
    onExpire={action.flush} onUndo={undo} />;
}

/**
 * Review, then resolve. The two checks are a reading step for the person
 * resolving (they are not stored); Resolve stays disabled until both are ticked.
 * Resolving waits five seconds with Undo, like the Orders list's advances, and
 * flushes at once (keepalive) if the page is left or hidden.
 */
export function IssueReview({ id, orderNumber }: { id: string; orderNumber: string }) {
  const dict = useToolbarCopy();
  const t = dict.admin.order;
  const router = useRouter();
  const { toast, copy } = useAdminToast();
  const group = useId();
  const [read, setRead] = useState(false);
  const [handled, setHandled] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const latest = useRef<Pending | null>(null);
  useEffect(() => { latest.current = pending; }, [pending]);

  // Leaving or hiding the page sends a waiting resolve straight away.
  useEffect(() => {
    const flush = () => latest.current?.action.flush();
    const hide = () => { if (document.hidden) flush(); };
    const leaving = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href]");
      if (link && !link.target && !link.hasAttribute("download") && event.button === 0 &&
          !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) flush();
    };
    document.addEventListener("click", leaving, true);
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", flush);
    window.addEventListener("popstate", flush);
    return () => {
      document.removeEventListener("click", leaving, true);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("popstate", flush);
      flush();
    };
  }, []);

  function start() {
    if (pending) return;
    const action = delayedAdvance(async () => {
      setPending({ action, saving: true });
      const response = await fetch("/admin/orders/issue-action", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }), keepalive: true, redirect: "error",
      });
      if (!response.ok) throw new Error();
      setPending(null);
      toast({ message: t.issueResolved });
      startTransition(() => router.refresh());
    }, retry => {
      setPending(null);
      toast({ message: orderNumber + " · " + copy.failed, error: true, retry: () => { if (!latest.current) retry(); } });
    });
    setPending({ action, saving: false });
  }

  function undo() {
    if (!pending?.action.undo()) return;
    setPending(null);
    toast({ message: t.issueLeftOpen, tone: "info" });
  }

  const ready = read && handled;
  return <div>
    <p className={styles.reviewTitle} id={group}>{t.reviewTitle}</p>
    <div className={styles.review} role="group" aria-labelledby={group}>
      <SpringCheck label={t.reviewRead} checked={read} onChange={setRead} disabled={!!pending} />
      <SpringCheck label={t.reviewHandled} checked={handled} onChange={setHandled} disabled={!!pending} />
    </div>
    <div className={styles.resolveRow}>
      {pending?.saving ? <span className={styles.saving} role="status">{dict.admin.orders.saving}</span>
        : pending ? <UndoResolve action={pending.action} undo={undo} />
        : <Button variant={ready ? "accent" : "secondary"} disabled={!ready} onClick={start}>{dict.admin.issues.resolve}</Button>}
      <span className={styles.sub}>{t.reviewHint}</span>
    </div>
  </div>;
}
