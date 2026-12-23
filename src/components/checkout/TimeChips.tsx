"use client";

import { visibleHeader } from "./KeepFieldVisible";

import { useEffect, useId, useRef, useState } from "react";
import { deliverySlots } from "@/lib/commerce/delivery-time";
import { Icon } from "@/components/ui/Icon";

const slots = deliverySlots.filter(Boolean);
/** Morning 08:00–11:30, Afternoon 12:00–15:30, Evening 16:00–18:00. Same values as the wheel. */
const groupOf = (slot: string) => {
  const hour = Number(slot.slice(0, 2));
  return hour < 12 ? 0 : hour < 16 ? 1 : 2;
};

/**
 * Phones only: the delivery time as 44 px chips, grouped into three collapsible periods.
 * Nothing is ticked until the customer chooses; an untouched picker and an explicit
 * "No Preference" both submit an empty time, exactly as before.
 */
export function TimeChips({ value, onChange, empty, label, hint, groups, disabled }: {
  value: string;
  onChange: (time: string) => void;
  empty: string;
  label: string;
  hint: string;
  groups: [string, string, string];
  disabled: boolean;
}) {
  const id = useId();
  const [explicitNone, setExplicitNone] = useState(false);
  // undefined = follow the chosen time (so a restored time opens its period); null = all closed.
  const [openChoice, setOpenChoice] = useState<number | null | undefined>(undefined);
  const periods = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // When the customer opens a period, scroll just enough that its times clear the
  // pinned bar at the bottom, without pushing the period buttons under the header.
  useEffect(() => {
    if (openChoice === undefined || openChoice === null) return;
    const frame = requestAnimationFrame(() => {
      const times = panel.current, row = periods.current;
      if (!times || !row) return;
      const barTop = document.querySelector("[data-checkout-bar]")?.getBoundingClientRect().top
        ?? window.innerHeight - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bottom-bar-h")) || 0);
      const overflow = times.getBoundingClientRect().bottom - (Math.min(barTop, window.innerHeight) - 12);
      if (overflow <= 0) return;
      const header = visibleHeader();
      const pinned = header && ["sticky", "fixed"].includes(getComputedStyle(header).position);
      const room = row.getBoundingClientRect().top - (pinned ? header.getBoundingClientRect().bottom : 0) - 12;
      const delta = Math.min(overflow, Math.max(0, room));
      if (delta < 1) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollBy({ top: delta, behavior: reduced ? "auto" : "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [openChoice]);
  const open = openChoice === undefined ? (value ? groupOf(value) : null) : openChoice;
  const noneOn = !value && explicitNone;
  const chip = (on: boolean) =>
    `min-h-11 rounded-full border-2 px-3 text-base font-bold tabular-nums transition-colors motion-reduce:transition-none disabled:opacity-50 ${on ? "border-brand-600 bg-brand-50 text-brand-800" : "border-slate-200 bg-white text-slate-800"}`;

  return (
    <div className="lg:hidden">
      <p id={`${id}-hint`} className="mb-3 text-sm font-medium text-slate-600">{hint}</p>
      <div role="radiogroup" aria-label={label} aria-describedby={`${id}-hint`} className="space-y-2">
        <button
          type="button"
          role="radio"
          aria-checked={noneOn}
          disabled={disabled}
          onClick={() => { setExplicitNone(true); onChange(""); }}
          className={`${chip(noneOn)} inline-flex items-center gap-2`}
        >
          {noneOn && <Icon name="check" className="h-4 w-4" />}
          {empty}
        </button>
        <div ref={periods} className="grid grid-cols-3 gap-2">
          {groups.map((name, index) => {
            const expanded = open === index;
            const chosenHere = !!value && groupOf(value) === index;
            return (
              <button
                key={name}
                type="button"
                aria-expanded={expanded}
                aria-controls={`${id}-panel`}
                disabled={disabled}
                onClick={() => setOpenChoice(expanded ? null : index)}
                className={`flex min-h-12 min-w-0 flex-col items-center justify-center rounded-2xl border-2 px-1 py-1 text-sm leading-tight font-bold transition-colors motion-reduce:transition-none disabled:opacity-50 ${expanded ? "border-slate-900 bg-slate-900 text-white" : chosenHere ? "border-brand-600 bg-brand-50 text-brand-800" : "border-slate-200 bg-white text-slate-800"}`}
              >
                <span className="flex items-center gap-1">
                  {name}
                  <Icon name="chevronDown" className={`h-3.5 w-3.5 shrink-0 ${expanded ? "rotate-180" : ""}`} />
                </span>
                {chosenHere && <span className="tabular-nums">{value}</span>}
              </button>
            );
          })}
        </div>
        <div ref={panel} id={`${id}-panel`} hidden={open === null} className="grid grid-cols-4 gap-2 pt-1 max-[360px]:grid-cols-3">
          {open !== null && slots.filter((slot) => groupOf(slot) === open).map((slot) => {
            const on = slot === value;
            return (
              <button
                key={slot}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={disabled}
                onClick={() => { setExplicitNone(false); onChange(slot); }}
                className={chip(on)}
              >
                {slot}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
