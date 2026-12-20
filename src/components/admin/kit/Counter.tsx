"use client";

// Adapted from React Bits Counter by David Haz (https://reactbits.dev/components/counter).
// See THIRD_PARTY_NOTICES.md. Kept: odometer digits that roll to each new value,
// tabular numerals, an sr-only final value. Changed for the admin: no spring loop,
// no per-digit blur filters and NO layout measurement — tabular digits are all
// one width, so each digit is a 0–9 strip moved by a single CSS transform. A
// re-render with the same value writes the same transform, so nothing re-runs.
// See docs/qa/ADM-NAV-SPEED/REPORT.md for why measuring counters slowed phones.
import { useReducedMotion } from "motion/react";
import type { CSSProperties } from "react";
import { counterView, type CounterInput } from "./counter-slots";
import "./kit.css";

const NUMERALS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

export interface CounterProps extends Omit<CounterInput, "reducedMotion"> {
  className?: string;
  style?: CSSProperties;
}

export function Counter({ className = "", style, ...input }: CounterProps) {
  const reducedMotion = !!useReducedMotion();
  const view = counterView({ ...input, reducedMotion });
  if (view.kind === "empty") {
    return <span className={`kit-counter ${className}`} style={style}>
      <span className="kit-sr">{view.spoken}</span>
      <span aria-hidden="true">{view.visible}</span>
    </span>;
  }
  return <span className={`kit-counter${view.still ? " kit-counter--still" : ""} ${className}`} style={style}>
    <span className="kit-sr">{view.spoken}</span>
    <span className="kit-counter__row" aria-hidden="true">
      {view.slots.map(slot => slot.kind === "digit"
        ? <span key={slot.key} className="kit-counter__digit">
          <span className="kit-counter__sizer">{NUMERALS[slot.digit]}</span>
          <span className="kit-counter__strip" style={{ "--kit-d": slot.digit } as CSSProperties}>
            {NUMERALS.map(numeral => <span key={numeral}>{numeral}</span>)}
          </span>
        </span>
        : <span key={slot.key} className="kit-counter__symbol">{slot.text}</span>)}
    </span>
  </span>;
}
