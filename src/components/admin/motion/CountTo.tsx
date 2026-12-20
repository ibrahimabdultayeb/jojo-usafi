"use client";

import { useLayoutEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { formatTsh } from "@/lib/admin/format";
import { interpolateCount } from "./feedback";
import { ADMIN_DURATION_MS } from "./tokens";
import "./feedback-motion.css";

const number = (n: number) => n.toLocaleString("en-TZ");
const headline = (n: number) => formatTsh(n, "headline");

export function CountTo({ value, money, format = money ? headline : number }: {
  value: number; money?: boolean; format?: (n: number) => string;
}) {
  const current = useRef(0);
  const output = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const formatter = useRef(format);
  useLayoutEffect(() => { formatter.current = format; }, [format]);
  useLayoutEffect(() => {
    const el = output.current;
    if (!el) return;
    const from = current.current;
    const instant = document.hidden || reduced || from === value ||
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bounds = instant ? null : el.getBoundingClientRect();
    // Reading innerHeight between text writes can force layout on mobile.
    const inView = bounds && bounds.bottom > 0 && bounds.top < innerHeight;
    const start = performance.now();
    let cancelled = false;
    let frame: number | undefined;
    const draw = (now: number) => {
      const elapsed = now - start;
      current.current = interpolateCount(from, value, elapsed);
      el.textContent = formatter.current(elapsed < ADMIN_DURATION_MS.count ? Math.round(current.current) : value);
      if (elapsed < ADMIN_DURATION_MS.count) frame = requestAnimationFrame(draw);
    };
    // Let sibling layout effects finish measuring before any counter writes
    // text. A microtask still starts the tween before the browser paints.
    queueMicrotask(() => {
      if (cancelled) return;
      if (inView) {
        draw(start);
      } else {
        current.current = value;
        const text = formatter.current(value);
        if (el.textContent !== text) el.textContent = text;
      }
    });
    return () => {
      cancelled = true;
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [value, reduced]);
  return <span className="admin-count"><span className="sr-only">{format(value)}</span>
    <span aria-hidden="true" ref={output}>{format(value)}</span></span>;
}
