"use client";

import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from "react";
import { cubicBezier } from "motion/react";
import { ChartLine } from "../motion/ChartDraw";
import { ADMIN_DURATION_MS, ADMIN_EASE } from "../motion/tokens";
import { trace } from "./ribbon";
import styles from "./insights.module.css";

type Curve = ReturnType<typeof trace>;
const ease = cubicBezier(...ADMIN_EASE.out);

// Sample normalized screen coordinates, never the underlying business values.
// Interpolating by horizontal position also handles unequal calendar lengths.
function sample(points: Curve["y"], x: number) {
  const i = x * (points.length - 1);
  const a = points[Math.floor(i)], b = points[Math.ceil(i)];
  return a == null || b == null ? null : a + (b - a) * (i % 1);
}

function between(from: Curve, to: Curve, amount: number) {
  const zero = from.zero + (to.zero - from.zero) * amount;
  const length = Math.max(from.y.length, to.y.length);
  const values = Array.from({ length }, (_, i) => {
    const x = i / Math.max(1, length - 1);
    const a = sample(from.y, x), b = sample(to.y, x);
    if (b == null) return null;
    const start = a ?? from.zero;
    return zero - (start + (b - start) * amount);
  });
  return trace(values, { top: zero, bottom: zero - 100 });
}

export function SeriesPath({ curve, area, ...props }: ComponentPropsWithoutRef<"path"> & {
  curve: Curve; area?: boolean;
}) {
  const live = useRef(curve);
  const group = useRef<SVGGElement>(null);
  const field = area ? "area" : "stroke";
  const target = curve[field];
  useLayoutEffect(() => {
    const path = group.current?.querySelector("path");
    const from = live.current;
    if (!path || from[field] === target || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      live.current = curve;
      return;
    }
    const start = performance.now();
    let frame: number;
    function draw(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / ADMIN_DURATION_MS.slow));
      live.current = t === 1 ? curve : between(from, curve, ease(t));
      path!.setAttribute("d", live.current[field]);
      if (t < 1) frame = requestAnimationFrame(draw);
    }
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, [curve, field, target]);
  return <g ref={group}>
    <ChartLine {...props} onAnimationEnd={event => {
      // Restore the solid stroke rasterization after the first draw.
      if (!area && !props.strokeDasharray) event.currentTarget.style.strokeDasharray = "none";
    }} className={area || props.strokeDasharray ? styles.fade : styles.line} d={target}/>
  </g>;
}
