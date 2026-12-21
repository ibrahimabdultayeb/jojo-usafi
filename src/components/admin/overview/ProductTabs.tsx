"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Segment } from "@/components/admin/kit/Segment";
import { ADMIN_DURATION_MS } from "@/components/admin/motion/tokens";
import css from "./journey.module.css";

type Tab = "rankings" | "opportunities";

/**
 * The Products panel's two views (analytics S16): the existing rankings and Opportunities,
 * switched with the admin's rubber segment. Both views stay mounted in one grid cell, so
 * switching never changes the panel's height or moves anything below it. They crossfade in
 * place: the admin's base duration, or its quick one with reduced motion. Like the admin's
 * list fades, this runs as a script animation, because the site-wide reduced-motion rule
 * turns CSS transitions off entirely. The choice survives filter and range changes because
 * the component stays mounted while the page's data refreshes.
 */
export function ProductTabs({ label, labels, count, rankings, opportunities }: {
  label: string;
  labels: Record<Tab, string>;
  /** Flagged products, shown on the Opportunities choice; omitted when the report failed. */
  count?: number;
  rankings: ReactNode;
  opportunities: ReactNode;
}) {
  const [tab, setTab] = useState<Tab>("rankings");
  const panes = useRef<HTMLDivElement>(null);
  const shown = useRef(tab);

  useLayoutEffect(() => {
    const root = panes.current;
    if (!root || shown.current === tab) return;
    shown.current = tab;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timing = { duration: reduced ? ADMIN_DURATION_MS.quick : ADMIN_DURATION_MS.base, easing: "ease-out" };
    const running: Animation[] = [];
    for (const pane of root.querySelectorAll<HTMLElement>("[data-pane]")) {
      if (!pane.animate) continue;
      // The leaving view stays visible while it fades out, then its hidden style takes over.
      running.push(pane.dataset.pane === tab
        ? pane.animate([{ opacity: 0 }, { opacity: 1 }], timing)
        : pane.animate([{ opacity: 1, visibility: "visible" }, { opacity: 0, visibility: "visible" }], timing));
    }
    return () => running.forEach(animation => animation.cancel());
  }, [tab]);

  const pane = (value: Tab, children: ReactNode) =>
    <div className={css.pane} data-active={tab === value} data-pane={value} inert={tab !== value}>{children}</div>;
  return <div className={css.tabs}>
    <Segment label={label} size="sm" value={tab} onChange={setTab}
      items={[{ value: "rankings", label: labels.rankings }, { value: "opportunities", label: labels.opportunities, count }]}/>
    <div ref={panes} className={css.panes}>
      {pane("rankings", rankings)}
      {pane("opportunities", opportunities)}
    </div>
  </div>;
}
