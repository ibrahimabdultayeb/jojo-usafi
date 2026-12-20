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
    const bounds = el.getBoundingClientRect();
    if (document.hidden || bounds.bottom <= 0 || bounds.top >= innerHeight || reduced || from === value || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = value;
      el.textContent = formatter.current(value);
      return;
    }
    const start = performance.now();
    let frame: number;
    const draw = (now: number) => {
      const elapsed = now - start;
      current.current = interpolateCount(from, value, elapsed);
      el.textContent = formatter.current(elapsed < ADMIN_DURATION_MS.count ? Math.round(current.current) : value);
      if (elapsed < ADMIN_DURATION_MS.count) frame = requestAnimationFrame(draw);
    };
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);
  return <span className="admin-count"><span className="sr-only">{format(value)}</span>
    <span aria-hidden="true" ref={output}>{format(value)}</span></span>;
}
