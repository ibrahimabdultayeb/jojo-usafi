'use client';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent
} from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue
} from 'motion/react';

import { deliverySlots } from "@/lib/commerce/delivery-time";
import { useShowroomMotion } from "@/components/layout/ShowroomMotion";

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));

// React Bits TimeWheel with a single bounded column for complete delivery slots.
export function TimeWheel({ value, onChange, label, empty, disabled, earlier, later }: {
  value: string;
  onChange: (time: string) => void;
  label: string;
  empty: string;
  disabled: boolean;
  earlier?: string;
  later?: string;
}) {
  const { reduced } = useShowroomMotion();
  const index = deliverySlots.indexOf(value);
  const step = (by: number) => onChange(deliverySlots[clamp(index + by, 0, deliverySlots.length - 1)]);
  const stepButton = "flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm active:bg-brand-100 disabled:opacity-40";
  return (
    <div className="relative flex h-36 max-w-xs items-center rounded-2xl border border-slate-200 bg-slate-50 p-1.5 font-bold text-slate-900 tabular-nums select-none">
      <div aria-hidden className="pointer-events-none absolute inset-x-2 h-11 rounded-xl bg-brand-100" />
      <Wheel label={label} count={deliverySlots.length} index={index}
        text={i => deliverySlots[i] || empty} change={i => onChange(deliverySlots[i])}
        height={44} rows={3} inertia={0.12} settle={reduced ? 0 : 0.28} disabled={disabled} />
      {/* Phones and tablets only: the wheel lets the page scroll under a finger, so these buttons step the time. */}
      <div className="relative ml-1.5 flex h-full shrink-0 flex-col justify-between py-1 lg:hidden">
        <button type="button" className={stepButton} aria-label={earlier ?? label} disabled={disabled || index <= 0} onClick={() => step(-1)}>
          <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 15 6-6 6 6" /></svg>
        </button>
        <button type="button" className={stepButton} aria-label={later ?? label} disabled={disabled || index >= deliverySlots.length - 1} onClick={() => step(1)}>
          <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
        </button>
      </div>
    </div>
  );
}

interface WheelProps {
  label: string;
  index: number;
  count: number;
  text: (i: number) => string;
  change: (i: number) => void;
  rows: number;
  height: number;
  inertia: number;
  settle: number;
  disabled: boolean;
}
function Wheel({
  label,
  index,
  count,
  text,
  change,
  rows,
  height,
  inertia,
  settle,
  disabled
}: WheelProps) {
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const position = useMotionValue(index);
  const [center, setCenter] = useState(index);
  const drag = useRef<{ id: number; start: number; from: number; last: number; at: number; velocity: number } | null>(
    null
  );
  const wheelDelta = useRef(0);
  const wheelAt = useRef(0);
  useMotionValueEvent(position, 'change', v => setCenter(Math.round(v)));
  const valid = (n: number) => clamp(n, 0, count - 1);
  const snap = useCallback(
    (n: number) => {
      if (reduced || settle <= 0) position.jump(n);
      else animate(position, n, { type: 'spring', duration: settle, bounce: 0.14 });
    },
    [position, reduced, settle]
  );
  useLayoutEffect(() => {
    if (disabled) drag.current = null;
    if (!drag.current) snap(index);
  }, [index, snap, disabled]);
  const choose = (n: number) => {
    const next = valid(Math.round(n));
    if (next !== index) change(next);
    snap(next);
  };
  useEffect(() => {
    const el = root.current;
    if (!el || disabled) return;
    const wheel = (e: WheelEvent) => {
      if (document.activeElement !== el || e.ctrlKey || !e.deltaY || drag.current) return;
      e.preventDefault();
      if (e.timeStamp - wheelAt.current > 130) wheelDelta.current = 0;
      wheelAt.current = e.timeStamp;
      wheelDelta.current += e.deltaY * (e.deltaMode === 0 ? 1 : height);
      if (Math.abs(wheelDelta.current) >= height * 0.65) {
        choose(index + Math.sign(wheelDelta.current));
        wheelDelta.current = 0;
      }
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  });
  const keyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const steps: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      PageDown: index + 5,
      PageUp: index - 5,
      Home: 0,
      End: count - 1
    };
    if (!Object.prototype.hasOwnProperty.call(steps, e.key)) return;
    e.preventDefault();
    drag.current = null;
    choose(steps[e.key]);
  };
  const end = (e: PointerEvent<HTMLDivElement>, cancel = false) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    if (cancel || disabled) {
      snap(index);
      return;
    }
    if (Math.abs(d.start - e.clientY) < 4) {
      const rect = e.currentTarget.getBoundingClientRect();
      const offset = ((e.clientY - rect.top - rect.height / 2) / rect.height) * rows;
      choose(d.from + offset);
    } else {
      const carry =
        reduced || !settle || e.timeStamp - d.at > 85
          ? 0
          : clamp(d.velocity * inertia, -Math.min(count / 2 - 0.1, 7), Math.min(count / 2 - 0.1, 7));
      choose(position.get() + carry);
    }
  };
  return (
    <div
      className="relative h-full min-w-0 flex-1 touch-none max-lg:touch-pan-y cursor-grab active:cursor-grabbing aria-disabled:cursor-not-allowed overflow-hidden rounded-[14px] [-webkit-tap-highlight-color:transparent] outline-offset-[-3px] focus-visible:outline-2 focus-visible:outline-brand-600"
      role="spinbutton"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={count - 1}
      aria-valuenow={index}
      aria-valuetext={text(index)}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      ref={root}
      onKeyDown={keyDown}
      onPointerDown={e => {
        if (disabled || !e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.focus({ preventScroll: true });
        position.stop();
        drag.current = {
          id: e.pointerId,
          start: e.clientY,
          last: e.clientY,
          from: position.get(),
          at: e.timeStamp,
          velocity: 0
        };
      }}
      onPointerMove={e => {
        const d = drag.current;
        if (!d || disabled || d.id !== e.pointerId) return;
        const pitch = e.currentTarget.getBoundingClientRect().height / rows;
        const next = d.from + (d.start - e.clientY) / pitch;
        const interval = Math.max(8, e.timeStamp - d.at);
        const speed = (((d.last - e.clientY) / pitch) * 1000) / interval;
        d.velocity = interval > 90 ? 0 : d.velocity * 0.45 + speed * 0.55;
        d.at = e.timeStamp;
        d.last = e.clientY;
        position.set(clamp(next, -0.18, count - 0.82));
      }}
      onPointerUp={e => end(e)}
      onPointerCancel={e => end(e, true)}
      onLostPointerCapture={e => end(e, true)}
    >
      {Array.from({ length: rows + 4 }, (_, i) => {
        const slot = center + i - Math.floor(rows / 2) - 2;
        if (slot < 0 || slot >= count) return null;
        return <Tick key={slot} slot={slot} position={position} rows={rows} height={height} text={text(valid(slot))} />;
      })}
    </div>
  );
}

function Tick({
  position,
  slot,
  rows,
  height,
  text
}: {
  position: MotionValue<number>;
  slot: number;
  rows: number;
  height: number;
  text: string;
}) {
  const transform = useTransform(() => {
    const angle = clamp((slot - position.get()) / (rows * 0.49), -1.6, 1.6);
    return `translateY(${Math.sin(angle) * height * rows * 0.49}px) scale(${0.81 + 0.19 * Math.cos(angle)}) rotateX(${-angle * 47}deg)`;
  });
  // Keep the neighbouring slots readable. Fade only as they leave the wheel.
  const opacity = useTransform(position, [slot - 1.9, slot - 1, slot, slot + 1, slot + 1.9], [0, 0.72, 1, 0.72, 0]);
  return (
    <motion.span
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-1/2 grid place-items-center"
      style={{ height, marginTop: -height / 2, transform, opacity }}
    >
      {text}
    </motion.span>
  );
}
