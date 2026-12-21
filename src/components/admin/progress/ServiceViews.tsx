"use client";

import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { Segment } from "@/components/admin/kit/Segment";
import { fade, useChartMotion } from "@/components/admin/charts/motion";
import css from "./progress.module.css";

type View = "zones" | "reasons";

/** --admin-dur-base with --admin-ease-out: the admin's fade with a small move. */
const enter = { duration: 0.2, ease: [0.23, 1, 0.32, 1] as const };

/**
 * "By zone / By reason" for the Service section (S12), with the shared
 * RubberSegment (through the admin kit's Segment). Both views stay mounted in
 * one grid cell, so the section keeps its height and nothing jumps. Switching
 * fades the new view in with a small move; with reduced motion it is the
 * charts' quick 120ms crossfade without travel. Like the charts' Crossfade it
 * runs in JavaScript, so the site-wide CSS rule that zeroes transitions under
 * reduced motion cannot turn it into a cut. The hidden view is inert.
 */
export function ServiceViews({ zones, reasons, labels }: {
  zones: ReactNode; reasons: ReactNode; labels: { view: string; byZone: string; byReason: string };
}) {
  const [view, setView] = useState<View>("zones");
  const reduced = useChartMotion();
  const panel = (name: View, content: ReactNode) => {
    const active = view === name;
    return <motion.div className={css.view} id={"service-" + name} initial={false}
      animate={{ opacity: active ? 1 : 0, y: active || reduced ? 0 : 8 }} transition={reduced ? fade : enter}
      inert={!active} aria-hidden={!active}>{content}</motion.div>;
  };
  return <div className={css.serviceViews}>
    <Segment<View> label={labels.view} size="sm" value={view} onChange={setView}
      items={[{ value: "zones", label: labels.byZone }, { value: "reasons", label: labels.byReason }]}/>
    <div className={css.viewStack}>
      {panel("zones", zones)}
      {panel("reasons", reasons)}
    </div>
  </div>;
}
