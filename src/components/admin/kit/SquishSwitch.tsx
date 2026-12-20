"use client";

// Adapted from React Bits Squish Switch by David Haz (https://reactbits.dev/micro/squish-switch).
// See THIRD_PARTY_NOTICES.md. Kept: the spring-driven thumb that stretches with
// speed and squashes into place, drag to flip, Escape to cancel a drag. Changed
// for the admin: admin colours and sizes (46 × 28 track inside a 44 px target,
// 48 px on phones), a visible label wired with aria-labelledby, explicit
// Space/Enter handling, a disabled state and a pending state that keeps focus.
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from "motion/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { SWITCH_TRAVEL, switchAttributes, switchKeyAction, switchPosition, switchRelease } from "./switch-state";
import "./kit.css";

const FLOW_SPRING = { stiffness: 320, damping: 40, mass: 0.6 };
const SWELL_SPRING = { stiffness: 520, damping: 34, mass: 0.6 };
const TAP_SLOP = { fine: 4, coarse: 8 };
const { min: MIN, max: MAX } = SWITCH_TRAVEL;

export interface SquishSwitchProps {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  /** Visible label; also the switch's accessible name. */
  label: ReactNode;
  /** Optional line under the label (announced as the description). */
  description?: ReactNode;
  disabled?: boolean;
  /** A save is in flight. Presses are ignored and focus stays on the switch. */
  pending?: boolean;
  /** Spoken while pending, e.g. "Saving…". */
  pendingLabel?: string;
  id?: string;
  className?: string;
}

export function SquishSwitch({ checked, onCheckedChange, label, description, disabled = false, pending = false,
  pendingLabel, id, className = "" }: SquishSwitchProps) {
  const reduce = !!useReducedMotion();
  const autoId = useId();
  const buttonId = id ?? autoId;
  const blocked = disabled || pending;
  const [dragging, setDragging] = useState(false);
  const grip = useRef<{ id: number; origin: number; moved: boolean; startX: number; slop: number } | null>(null);
  const skipClick = useRef(false);

  const x = useMotionValue<number>(checked ? MAX : MIN);
  const flow = useSpring(useVelocity(x), FLOW_SPRING);
  const swell = useSpring(1, SWELL_SPRING);
  const stretchOf = (v: number) => 1 + Math.min(0.4, Math.abs(v) / 600) * (reduce ? 0 : 0.36);
  const scaleX = useTransform([flow, swell], ([v, h]: number[]) => stretchOf(v) * h);
  const scaleY = useTransform([flow, swell], ([v, h]: number[]) => h / stretchOf(v));

  useEffect(() => {
    if (dragging) return;
    const target = checked ? MAX : MIN;
    if (reduce) { x.jump(target); return; }
    if (x.get() === target) return;
    const controls = animate(x, target, { type: "spring", stiffness: 320, damping: 29, mass: 0.9, restDelta: 0.001 });
    return () => controls.stop();
  }, [checked, dragging, reduce, x]);

  function down(event: PointerEvent<HTMLButtonElement>) {
    if (blocked || grip.current || !event.isPrimary || event.button !== 0) return;
    skipClick.current = false;
    grip.current = { id: event.pointerId, origin: x.get(), moved: false, startX: event.clientX,
      slop: event.pointerType === "touch" ? TAP_SLOP.coarse : TAP_SLOP.fine };
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* capture is optional */ }
    if (!reduce) swell.set(1.09);
    setDragging(true);
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    const g = grip.current;
    if (!g || g.id !== event.pointerId) return;
    if (!g.moved && Math.abs(event.clientX - g.startX) > g.slop) g.moved = true;
    if (g.moved && !blocked) x.set(switchPosition(g.origin, event.clientX - g.startX));
  }
  function up(pointerId: number, cancelled: boolean) {
    const g = grip.current;
    if (!g || g.id !== pointerId) return;
    grip.current = null;
    const next = switchRelease(x.get(), g.moved, cancelled, checked);
    skipClick.current = g.moved || cancelled;
    swell.set(1);
    setDragging(false);
    if (!blocked && next !== null) onCheckedChange(next);
  }
  function key(event: KeyboardEvent<HTMLButtonElement>) {
    const action = switchKeyAction(event.key, { checked, disabled, pending, dragging: !!grip.current, repeat: event.repeat });
    if (action === "cancel" && grip.current) {
      event.preventDefault();
      event.stopPropagation();
      up(grip.current.id, true);
      return;
    }
    if (event.key === " " || event.key === "Enter" || event.key === "Spacebar") event.preventDefault();
    if (action === "toggle") onCheckedChange(!checked);
  }
  function click(event: MouseEvent<HTMLButtonElement>) {
    // Ignore a drag's trailing pointer click, never an assistive activation.
    const skip = skipClick.current && event.detail > 0;
    skipClick.current = false;
    if (!skip && !blocked && !grip.current) onCheckedChange(!checked);
  }

  const labelId = buttonId + "-label";
  const descId = description ? buttonId + "-desc" : undefined;
  return <span className={`kit-switch ${className}`} data-disabled={disabled || undefined} data-pending={pending || undefined}>
    <button id={buttonId} type="button" className="kit-switch__hit" {...switchAttributes({ checked, disabled, pending })}
      aria-labelledby={labelId} aria-describedby={descId}
      data-on={checked || undefined} data-held={dragging || undefined}
      onPointerDown={down} onPointerMove={move}
      onPointerUp={event => up(event.pointerId, false)} onPointerCancel={event => up(event.pointerId, true)}
      onLostPointerCapture={event => up(event.pointerId, true)}
      onPointerEnter={event => { if (event.pointerType === "mouse" && !blocked && !reduce) swell.set(1.035); }}
      onPointerLeave={() => swell.set(1)}
      onKeyDown={key} onKeyUp={event => { if (event.key === " ") event.preventDefault(); }}
      onBlur={() => { if (grip.current) up(grip.current.id, true); }}
      onClick={click}>
      <span className="kit-switch__track">
        <motion.span className="kit-switch__thumb" aria-hidden="true" style={reduce ? { x } : { x, scaleX, scaleY }}>
          {pending && <span className="kit-switch__spin"/>}
        </motion.span>
      </span>
    </button>
    <span className="kit-switch__text">
      <label id={labelId} htmlFor={buttonId} className="kit-switch__label">{label}</label>
      {description && <span id={descId} className="kit-switch__desc">{description}</span>}
      <span className="kit-sr" role="status" aria-atomic="true">{pending ? pendingLabel : ""}</span>
    </span>
  </span>;
}
