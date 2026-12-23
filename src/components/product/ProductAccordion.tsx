"use client";

import { useId, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

export interface AccordionItem {
  id: string;
  title: string;
  defaultOpen?: boolean;
  content: ReactNode;
}

/**
 * Product information dropdowns. A button + region pair (aria-expanded /
 * aria-controls) whose body animates height (grid 0fr -> 1fr) and opacity, with a
 * chevron that turns. Closed bodies are `inert`, so hidden text cannot be tabbed
 * to or read. Reduced motion (system or the site toggle) makes it instant.
 */
export function ProductAccordion({ items, label, className = "", marker }: {
  items: AccordionItem[]; label: string; className?: string;
  /** Hook for the phone/tablet styles (`data-pdp`). */
  marker?: string;
}) {
  const base = useId();
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(items.map(item => [item.id, !!item.defaultOpen])));
  return (
    <section aria-label={label} data-pdp={marker} className={`mt-8 divide-y divide-slate-200 rounded-3xl border border-slate-200 bg-white px-5 sm:px-7 ${className}`}>
      {items.map(item => {
        const expanded = !!open[item.id];
        const panel = `${base}-${item.id}`;
        return (
          <div key={item.id} data-open={expanded}>
            <h2>
              <button type="button" aria-expanded={expanded} aria-controls={panel} id={`${panel}-button`}
                onClick={() => setOpen(current => ({ ...current, [item.id]: !current[item.id] }))}
                className="flex min-h-14 w-full items-center justify-between gap-4 py-5 text-left font-display text-lg font-bold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                {item.title}
                <Icon name="chevronDown" className={`h-5 w-5 shrink-0 text-slate-600 transition-transform duration-300 ease-out motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`} />
              </button>
            </h2>
            <div id={panel} role="region" aria-labelledby={`${panel}-button`} inert={!expanded}
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
              <div className="min-h-0 overflow-hidden">{item.content}</div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
