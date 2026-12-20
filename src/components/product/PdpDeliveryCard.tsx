"use client";

import { useId, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

/**
 * Delivery & Payment card. From 640 px up it is exactly the full card. On phones it
 * shows a two-line summary with a "Details" button; the full text opens in place.
 */
export function PdpDeliveryCard({ title, summary, detailsLabel, hideLabel, children }: {
  title: string; summary: [string, string]; detailsLabel: string; hideLabel: string; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <section data-pdp="delivery" className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="font-display text-lg font-bold text-slate-900">{title}</h2>
      <div className="sm:hidden">
        {!open && (
          <p className="mt-2 text-sm leading-relaxed font-medium text-slate-700">
            {summary[0]}<br />{summary[1]}
          </p>
        )}
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(v => !v)}
          className="mt-1 -ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-bold text-brand-800 underline underline-offset-4">
          {open ? hideLabel : detailsLabel}
          <Icon name="chevronDown" className={`h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      <div id={id} data-open={open} className="max-sm:data-[open=false]:hidden">{children}</div>
    </section>
  );
}
