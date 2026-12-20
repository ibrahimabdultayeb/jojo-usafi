"use client";

import { useLayoutEffect, useRef, useState, type DOMAttributes } from "react";
import { createCountdown } from "./countdown";

/** One countdown per mounted item. A null duration keeps the item open. */
export function useCountdown(duration: number | null, expire: () => void, {
  suspended = false, announce = false,
} = {}) {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [seconds, setSeconds] = useState(Math.ceil((duration ?? 0) / 1000));
  const latest = useRef(expire);
  const [clock] = useState(() => createCountdown(duration ?? 0, () => latest.current(), announce ? setSeconds : undefined));
  const paused = hover || focus || hidden || suspended || duration === null;

  useLayoutEffect(() => { latest.current = expire; }, [expire]);
  useLayoutEffect(() => {
    if (duration === null) return;
    const update = () => setHidden(document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, [duration]);

  useLayoutEffect(() => {
    if (!paused && !document.hidden) clock.resume();
    return clock.pause;
  }, [paused, clock]);

  const events = {
    onPointerEnter: event => { if (event.pointerType === "mouse") setHover(true); },
    onPointerLeave: () => setHover(false),
    onFocus: () => setFocus(true),
    onBlur: event => setFocus(event.currentTarget.contains(event.relatedTarget)),
  } satisfies DOMAttributes<HTMLElement>;
  return { events, paused, seconds, finish: clock.finish };
}
