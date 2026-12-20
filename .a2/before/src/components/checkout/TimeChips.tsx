"use client";

import { deliverySlots } from "@/lib/commerce/delivery-time";

/** Phones only: the delivery time as wrapping 44 px chips ("No Preference" first). Same values as the wheel. */
export function TimeChips({ value, onChange, empty, label, disabled }: {
  value: string;
  onChange: (time: string) => void;
  empty: string;
  label: string;
  disabled: boolean;
}) {
  const options = ["", ...deliverySlots.filter(Boolean)];
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2 lg:hidden">
      {options.map((slot) => {
        const on = slot === value;
        return (
          <button
            key={slot || "none"}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(slot)}
            className={`min-h-11 rounded-full border-2 px-4 text-base font-bold tabular-nums transition-colors disabled:opacity-50 ${on ? "border-brand-600 bg-brand-50 text-brand-800" : "border-slate-200 bg-white text-slate-800"}`}
          >
            {slot || empty}
          </button>
        );
      })}
    </div>
  );
}
