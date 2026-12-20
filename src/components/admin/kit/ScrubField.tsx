"use client";

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { canScrub, keySteps, scrubRange } from "./scrub";
import styles from "./forms.module.css";

export interface ScrubFieldProps {
  label: string;
  name?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  decreaseLabel: string;
  increaseLabel: string;
  disabled?: boolean;
  hint?: string;
  error?: string;
  /** Shown while a typed draft is outside the range or off step. */
  invalidMessage?: string;
}

type Drag = { id: number; x: number; start: number };

/**
 * React Bits Scrub Field for quantities. Only the grip scrubs, so the number
 * remains directly editable. Typing commits on Enter or blur. Escape reverts.
 */
export function ScrubField({
  name, label, value, onChange, min, max, step, suffix, decreaseLabel, increaseLabel,
  disabled, hint, error, invalidMessage,
}: ScrubFieldProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const drag = useRef<Drag | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const range = scrubRange(min, max, step);
  const current = draft === null ? value : range.typed(draft, value);
  const stepFrom = draft && Number.isFinite(Number(draft)) ? Number(draft) : value;
  const invalid = draft !== null && (!draft || Number(draft) !== current);
  const message = error || (invalid && invalidMessage);
  const describedBy = [suffix && `${id}-unit`, hint && `${id}-hint`, message && `${id}-error`].filter(Boolean).join(" ");

  function commit(next: number) {
    setDraft(null);
    if (next !== value) onChange(next);
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    const steps = keySteps(event.key, event.shiftKey);
    if (steps !== undefined) commit(range.move(stepFrom, steps));
    else if (event.key === "Home") commit(range.min);
    else if (event.key === "End" && range.max !== undefined) commit(range.max);
    else if (event.key === "Enter") commit(current);
    else if (event.key === "Escape" && (draft !== null || drag.current)) {
      commit(drag.current?.start ?? value);
      drag.current = null;
      event.stopPropagation();
    } else return;
    event.preventDefault();
  }

  function begin(event: PointerEvent<HTMLSpanElement>) {
    if (disabled || drag.current || !canScrub(event.pointerType, event.button)) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    input.current?.focus({ preventScroll: true });
    commit(current);
    drag.current = { id: event.pointerId, x: event.clientX, start: current };
  }

  function move(event: PointerEvent<HTMLSpanElement>) {
    const origin = drag.current;
    if (disabled || !origin || origin.id !== event.pointerId) return;
    const distance = Math.trunc((event.clientX - origin.x) / 8);
    commit(range.move(origin.start, distance));
  }

  function finish(event: PointerEvent<HTMLSpanElement>) {
    if (drag.current?.id !== event.pointerId) return;
    if (!disabled && event.type === "pointercancel") commit(drag.current.start);
    drag.current = null;
  }

  return (
    <div className={styles.group}>
      <label htmlFor={id} className={styles.label}>{label}</label>
      <div className={styles.scrub}>
        <button type="button" aria-label={decreaseLabel} aria-controls={id}
          disabled={disabled || current <= range.min} onClick={() => commit(range.move(stepFrom, -1))}>
          <Icon name="minus" width={18} height={18} />
        </button>
        <span className={styles.grip} aria-hidden="true"
          onPointerDown={begin} onPointerMove={move} onPointerUp={finish}
          onPointerCancel={finish} onLostPointerCapture={finish} />
        <input
          id={id}
          ref={input}
          name={name}
          type="number"
          inputMode={Number.isInteger(range.step) && Number.isInteger(range.min) ? "numeric" : "decimal"}
          value={draft ?? value}
          min={range.min}
          max={max}
          step={range.step}
          disabled={disabled}
          aria-invalid={!!error || invalid || undefined}
          aria-describedby={describedBy || undefined}
          onChange={event => setDraft(event.currentTarget.value)}
          onBlur={() => { if (draft !== null) commit(current); }}
          onKeyDown={handleKey}
        />
        {suffix && <span id={`${id}-unit`} className={styles.unit}>{suffix}</span>}
        <button type="button" aria-label={increaseLabel} aria-controls={id}
          disabled={disabled || (range.max !== undefined && current >= range.max)} onClick={() => commit(range.move(stepFrom, 1))}>
          <Icon name="plus" width={18} height={18} />
        </button>
      </div>
      {hint && <p className={styles.description} id={`${id}-hint`}>{hint}</p>}
      {message && <p className={styles.error} id={`${id}-error`} role="alert">{message}</p>}
    </div>
  );
}
