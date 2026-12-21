"use client";

import { useState, type ReactNode } from "react";
import { Segment } from "@/components/admin/kit/Segment";
import css from "./journey.module.css";

type Tab = "rankings" | "opportunities";

/**
 * The Products panel's two views (analytics S16): the existing rankings and Opportunities,
 * switched with the admin's rubber segment. Both views stay mounted in one grid cell and
 * crossfade, so switching never changes the panel's height or moves anything below it;
 * with reduced motion the fade is simply quicker. The choice survives filter and range
 * changes because the component stays mounted while the page's data refreshes.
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
  const pane = (value: Tab, children: ReactNode) =>
    <div className={css.pane} data-active={tab === value} data-pane={value} inert={tab !== value}>{children}</div>;
  return <div className={css.tabs}>
    <Segment label={label} size="sm" value={tab} onChange={setTab}
      items={[{ value: "rankings", label: labels.rankings }, { value: "opportunities", label: labels.opportunities, count }]}/>
    <div className={css.panes}>
      {pane("rankings", rankings)}
      {pane("opportunities", opportunities)}
    </div>
  </div>;
}
