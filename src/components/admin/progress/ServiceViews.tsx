"use client";

import { useState, type ReactNode } from "react";
import { Segment } from "@/components/admin/kit/Segment";
import css from "./progress.module.css";

type View = "zones" | "reasons";

/**
 * "By zone / By reason" for the Service section (S12), with the shared
 * RubberSegment (through the admin kit's Segment). Both views stay mounted in
 * one grid cell, so the section keeps its height and nothing jumps; switching
 * crossfades, and the hidden view is inert for keyboard and screen readers.
 */
export function ServiceViews({ zones, reasons, labels }: {
  zones: ReactNode; reasons: ReactNode; labels: { view: string; byZone: string; byReason: string };
}) {
  const [view, setView] = useState<View>("zones");
  const panel = (name: View, content: ReactNode) => <div className={css.view} id={"service-" + name}
    data-active={view === name ? "" : undefined} inert={view !== name} aria-hidden={view !== name}>{content}</div>;
  return <div className={css.serviceViews}>
    <Segment<View> label={labels.view} size="sm" value={view} onChange={setView}
      items={[{ value: "zones", label: labels.byZone }, { value: "reasons", label: labels.byReason }]}/>
    <div className={css.viewStack}>
      {panel("zones", zones)}
      {panel("reasons", reasons)}
    </div>
  </div>;
}
