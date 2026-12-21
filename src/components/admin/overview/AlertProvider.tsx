"use client";

import { createContext, use, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { dismissalKey, dismissedToday } from "@/lib/admin/alert-state";
import { addDays } from "@/lib/admin/progress/calendar";
import type { OverviewAlert } from "@/lib/admin/alerts";

type Request = Promise<OverviewAlert[] | null>;
const Context = createContext<{ request: Request; store: ReturnType<typeof deviceStore> } | null>(null);
const empty: ReadonlySet<string> = new Set();
const serverSnapshot = () => empty;

function deviceStore(key: string, day: string) {
  let hidden = empty;
  const listeners = new Set<() => void>();
  function publish(ids: string[]) {
    hidden = new Set(ids);
    listeners.forEach(listener => listener());
  }
  return {
    snapshot: () => hidden,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    sync(event?: StorageEvent) {
      if (event?.key && event.key !== key) return;
      try { publish(dismissedToday(localStorage.getItem(key), day)); }
      catch { /* Storage disabled. Dismissals still work in this tab. */ }
    },
    update(ids: string[]) {
      publish(ids);
      try {
        if (ids.length) localStorage.setItem(key, JSON.stringify({ day, ids }));
        else localStorage.removeItem(key);
      } catch { /* Keep the in-memory choice. */ }
    },
  };
}

// AdminOverview keys this provider by staff and shop date. Only the two
// consumers suspend, so a slow check cannot block the rest of the dashboard.
export function AlertProvider({ request, staffId, day, children }: {
  request: Request; staffId: string; day: string; children: ReactNode;
}) {
  const [store] = useState(() => deviceStore(dismissalKey(staffId), day));
  const router = useRouter();
  useEffect(() => {
    const midnight = Date.parse(addDays(day, 1) + "T00:00:00+03:00");
    const timer = window.setTimeout(() => router.refresh(), Math.max(0, midnight - Date.now()));
    store.sync();
    window.addEventListener("storage", store.sync);
    return () => {
      window.removeEventListener("storage", store.sync);
      window.clearTimeout(timer);
    };
  }, [day, store, router]);
  return <Context.Provider value={{ request, store }}>{children}</Context.Provider>;
}

export function useAlerts() {
  const context = use(Context);
  if (!context) throw new Error("Missing AlertProvider");
  const { request, store } = context;
  // Each streamed section hydrates against its own server render before
  // applying the device snapshot, even if the other section is ready first.
  const hidden = useSyncExternalStore(store.subscribe, store.snapshot, serverSnapshot);
  const all = use(request);
  const visible = all?.filter(row => !hidden.has(row.id)) ?? null;
  return {
    visible, hasDismissed: visible?.length !== all?.length,
    dismiss: (id: string) => store.update([...hidden, id]),
    dismissAll: () => store.update([...hidden, ...(visible ?? []).map(row => row.id)]),
    restore: () => store.update([]),
  };
}
