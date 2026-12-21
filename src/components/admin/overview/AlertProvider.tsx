"use client";

import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { dismissalKey, dismissedToday } from "@/lib/admin/alert-state";
import { addDays } from "@/lib/admin/progress/calendar";
import type { OverviewAlert } from "@/lib/admin/alerts";

type Request = Promise<OverviewAlert[] | null>;
const Context = createContext<{
  request: Request; hidden: Set<string>; update: (ids: string[]) => void;
} | null>(null);

// The request starts in AdminOverview. Only the two consumers suspend, so a
// slow alert check cannot block the rest of the dashboard.
export function AlertProvider({ request, staffId, day, children }: {
  request: Request; staffId: string; day: string; children: ReactNode;
}) {
  const key = dismissalKey(staffId);
  const [hidden, setHidden] = useState(() => new Set<string>());
  const router = useRouter();
  useEffect(() => {
    const midnight = Date.parse(addDays(day, 1) + "T00:00:00+03:00");
    const refresh = () => router.refresh();
    const timer = window.setTimeout(refresh, Math.max(0, midnight - Date.now()));
    function sync(event?: StorageEvent) {
      if (event?.key && event.key !== key) return;
      try { setHidden(new Set(dismissedToday(localStorage.getItem(key), day))); }
      catch { /* Storage disabled. Dismissals still work in this tab. */ }
    }
    sync();
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.clearTimeout(timer);
    };
  }, [day, key, router]);

  function update(ids: string[]) {
    setHidden(new Set(ids));
    try {
      if (ids.length) localStorage.setItem(key, JSON.stringify({ day, ids }));
      else localStorage.removeItem(key);
    } catch { /* Keep the in-memory choice. */ }
  }

  return <Context.Provider value={{ request, hidden, update }}>{children}</Context.Provider>;
}

export function useAlerts() {
  const context = use(Context);
  if (!context) throw new Error("Missing AlertProvider");
  const { request, hidden, update } = context;
  const all = use(request);
  const visible = all?.filter(row => !hidden.has(row.id)) ?? null;
  return {
    visible, hasDismissed: visible?.length !== all?.length,
    dismiss: (id: string) => update([...hidden, id]),
    dismissAll: () => update([...hidden, ...(visible ?? []).map(row => row.id)]),
    restore: () => update([]),
  };
}
