"use client";

import { useEffect, useLayoutEffect, useState, startTransition } from "react";
import { useRouter } from "next/navigation";
import { fill } from "@/lib/i18n";
import type { AdminOrder } from "@/lib/admin/model";
import { FuseButton } from "../kit/FuseButton";
import { useAdminToast } from "../motion/Toast";
import { useToolbarCopy } from "../toolbar/useAdminList";
import { delayedAdvance, type Target } from "./delayedAdvance";

type Pending = {
  action: ReturnType<typeof delayedAdvance>;
  target: Target;
  saving: boolean;
};

export function UndoAdvance({ pending, undo }: { pending: Pending; undo: () => void }) {
  const { orders } = useToolbarCopy().admin;
  const { action } = pending;
  useLayoutEffect(() => action.attach(), [action]);
  return <FuseButton durationMs={action.remaining()} label={orders.undo}
    timeLeft={count => fill(orders.seconds, {count})} undone={orders.undone} expired={orders.saving}
    onExpire={action.flush} onUndo={undo}/>;
}

export function useQuickAdvances(onSaved?:()=>void) {
  const router = useRouter();
  const { toast, copy } = useAdminToast();
  const { orders } = useToolbarCopy().admin;
  const [pending] = useState(() => new Map<string, Pending>());
  const [rows, setRows] = useState(() => new Map(pending));
  const redraw = () => setRows(new Map(pending));

  useEffect(() => {
    function flush() { pending.forEach(item => item.action.flush()); }
    function hide() { if (document.hidden) flush(); }
    function leaving(event: MouseEvent) {
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href]");
      if (link && !link.target && !link.hasAttribute("download") && event.button === 0 &&
          !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) flush();
    }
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
  }, [pending]);

  function start(order: Pick<AdminOrder, "id" | "number">, target: Target) {
    const { id, number } = order;
    if (pending.has(id)) return;
    const action = delayedAdvance(async () => {
      pending.set(id, { action, target, saving: true });
      redraw();
      const response = await fetch("/admin/orders/quick-action", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, target }), keepalive: true, redirect: "error",
      });
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (!result.ok) throw new Error();
      onSaved?.();
      pending.delete(id);
      toast({ message: result.message });
      // Keep the saving state until the refreshed server rows commit.
      startTransition(() => {
        router.refresh();
        redraw();
      });
    }, retry => {
      pending.delete(id);
      redraw();
      toast({ message: number + " · " + copy.failed, error: true,
        retry: () => { if (!pending.has(id)) retry(); } });
    });
    pending.set(id, { action, target, saving: false });
    redraw();
  }

  function undo(order: Pick<AdminOrder, "id" | "number">) {
    if (!pending.get(order.id)?.action.undo()) return;
    pending.delete(order.id);
    redraw();
    toast({ message: order.number + " · " + orders.undone, tone: "info" });
  }
  return { pending: rows, start, undo };
}
