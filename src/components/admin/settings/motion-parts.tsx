"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Appear } from "../motion/Appear";
import { Collapse } from "../motion/Collapse";
import { AdminNotice } from "../AdminState";
import "./settings-motion.css";

/**
 * Small pieces shared by the G2 settings screens (Store Settings, Delivery Zones,
 * Catalogue Sync, Website). They compose the shared motion primitives
 * (Collapse, Appear) rather than re-implementing them.
 */

/** New G2 labels, Title Case, English and Kiswahili. */
export const G2_COPY = {
  en: {
    zoneSaved: "Zone Saved",
    zoneActivated: "Zone Activated",
    syncing: "Syncing With The Sheet…",
    checking: "Checking The Sheet…",
    resolving: "Saving Your Choice…",
    uploading: "Uploading Logo…",
    draftSaved: "Draft Saved",
  },
  sw: {
    zoneSaved: "Eneo Limehifadhiwa",
    zoneActivated: "Eneo Limewashwa",
    syncing: "Inasawazisha Na Google Sheet…",
    checking: "Inakagua Google Sheet…",
    resolving: "Inahifadhi Chaguo Lako…",
    uploading: "Inapakia Nembo…",
    draftSaved: "Rasimu Imehifadhiwa",
  },
} as const;

/** The admin's language follows `?lang=sw`, the same switch the rest of the admin uses. */
export function useG2Copy() {
  return G2_COPY[useSearchParams()?.get("lang") === "sw" ? "sw" : "en"];
}

/**
 * A message slot that opens smoothly instead of shoving the page down.
 *
 * The space grows with Collapse (grid rows) while the message itself rises in with
 * Appear. When there is no message nothing is reserved, so a settled screen without
 * an error is exactly what it was. `gap` is the spacing the message used to carry as
 * a margin; it lives inside the slot so a closed slot takes no room, even inside
 * `space-y-*` stacks (the slot cancels their margin with `my-0`).
 */
export function NoticeSlot({ message, tone = "error", gap = "" }: {
  message: string | null | undefined;
  tone?: "error" | "success" | "info";
  gap?: string;
}) {
  const [shown, setShown] = useState(message ?? null);
  if (message && message !== shown) setShown(message);
  return <Collapse open={!!message} className="my-0">
    <Appear show={!!message} from="top">
      <div className={gap}>{shown && <AdminNotice tone={tone}>{shown}</AdminNotice>}</div>
    </Appear>
  </Collapse>;
}

/** Indeterminate progress for work whose size is unknown (uploads, sheet syncs). */
export function Progress({ label, edge = false }: { label: string; edge?: boolean }) {
  return <div role="progressbar" aria-label={label} className={`g2-progress ${edge ? "g2-progress-edge" : ""}`}/>;
}

/** Keys that should glow briefly because they changed without the user typing in them. */
export function useFlash() {
  const [keys, setKeys] = useState<ReadonlySet<string>>(new Set());
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const flash = useCallback((next: Iterable<string>) => {
    const set = new Set(next);
    if (!set.size) return;
    window.clearTimeout(timer.current);
    setKeys(set);
    timer.current = window.setTimeout(() => setKeys(new Set()), 700);
  }, []);
  return [keys, flash] as const;
}

/** Wraps one field or switch so it can glow. Renders a plain div otherwise. */
export function Flash({ on, children }: { on: boolean; children: ReactNode }) {
  return <div data-g2-flash={on || undefined}>{children}</div>;
}
