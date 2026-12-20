"use client";

// Adapted from React Bits Swipe Toast (David Haz). See THIRD_PARTY_NOTICES.md.
import { useRef, useState, type PointerEvent, type Ref } from "react";
import { motion, useIsPresent, useMotionValue, useReducedMotion } from "motion/react";
import { Icon } from "@/components/ui/Icon";
import { toastTone, type Toast } from "../motion/feedback";
import { ADMIN_DURATION_MS, ADMIN_EASE, ADMIN_SHIFT_PX, seconds } from "../motion/tokens";
import { useCountdown } from "./useCountdown";
import { swipeOffset, toastControls, type TouchPoint } from "./swipe";
import "./fuse.css";
import "./swipe-toast.css";

const lifetime = 4000;
const icons = { success: "check", error: "close", info: "message" } as const;

export function SwipeToast({ item, copy, dismiss, ref }: {
  item: Toast;
  copy: { undo: string; retry: string; dismiss: string };
  dismiss: (id: number) => void;
  ref?: Ref<HTMLDivElement>;
}) {
  const reduced = useReducedMotion();
  const present = useIsPresent();
  const tone = toastTone(item);
  const persistent = tone === "error";
  const start = useRef<TouchPoint | null>(null);
  const [dragging, setDragging] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const { events, paused, finish } = useCountdown(persistent ? null : lifetime, () => dismiss(item.id), {
    suspended: dragging || !present,
  });
  const { actions, dismissOnly } = toastControls(item, copy, dismiss, finish);

  function end(event: PointerEvent, cancelled = false) {
    if (start.current?.pointerId !== event.pointerId) return;
    const swipe = swipeOffset(start.current, event);
    start.current = null;
    setDragging(false);
    if (!cancelled && swipe.dismiss) return dismissOnly();
    x.set(0);
    y.set(0);
  }

  return <motion.div ref={ref} inert={!present} layout={reduced ? false : "position"}
    initial={{ opacity: 0, y: reduced ? 0 : ADMIN_SHIFT_PX }} animate={{ opacity: 1, y: 0 }}
    transition={{ duration: seconds(ADMIN_DURATION_MS.base), ease: ADMIN_EASE.out }}
    exit={{ opacity: 0, y: reduced ? 0 : ADMIN_SHIFT_PX / 2,
      transition: { duration: seconds(ADMIN_DURATION_MS.exit), ease: ADMIN_EASE.in } }}>
    <motion.div {...events} className="admin-toast" data-tone={tone} data-swiping={dragging}
      style={{ x, y }}
      onKeyDown={event => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        dismissOnly();
      }}
      onPointerDown={event => {
        if (event.pointerType !== "touch" || !event.isPrimary || (event.target as Element).closest("button")) return;
        const { pointerId, clientX, clientY, timeStamp } = event;
        event.currentTarget.setPointerCapture(pointerId);
        start.current = { pointerId, clientX, clientY, timeStamp };
        setDragging(true);
      }}
      onPointerMove={event => {
        if (reduced || start.current?.pointerId !== event.pointerId) return;
        const offset = swipeOffset(start.current, event);
        x.set(offset.x);
        y.set(offset.y);
      }}
      onPointerUp={event => end(event)}
      onPointerCancel={event => end(event, true)}
      onLostPointerCapture={event => end(event, true)}>
      <div className="admin-toast-icon"><Icon name={icons[tone]}/></div>
      <div className="admin-toast-content">
        <span>{item.message}</span>
        {actions.map(({ label, run }, index) =>
          <button type="button" key={index} onClick={run}>{label}</button>)}
      </div>
      <button type="button" aria-label={copy.dismiss} onClick={dismissOnly}>
        <Icon name="close" className="size-4"/>
      </button>
      {!persistent && <span className="admin-fuse" aria-hidden="true" style={{
        animationDuration: lifetime + "ms", animationPlayState: paused ? "paused" : "running",
      }}/>}
    </motion.div>
  </motion.div>;
}
