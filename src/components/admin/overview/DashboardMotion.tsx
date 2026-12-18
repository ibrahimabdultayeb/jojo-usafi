"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

const FirstRange = createContext(true);

export function DashboardMotion({ period, children }: { period: string; children: ReactNode }) {
  const [initial, setInitial] = useState<string | null>(period);
  useEffect(() => {
    if (period !== initial) setInitial(null);
  }, [period, initial]);
  return <FirstRange.Provider value={initial === period}>{children}</FirstRange.Provider>;
}

export function useFirstRange() {
  return useContext(FirstRange);
}

export function MetricNumber({ value, compact }: { value: number; compact: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const enter = useFirstRange();
  const format = new Intl.NumberFormat("en-TZ", compact
    ? { notation: "compact", maximumFractionDigits: 2 } : {});
  useEffect(() => {
    const el = ref.current;
    if (!el || !value || !enter || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    const final = el.textContent;
    const formatter = new Intl.NumberFormat("en-TZ", compact
      ? { notation: "compact", maximumFractionDigits: 2 } : {});
    let frame: number;
    function tick(now: number) {
      const progress = Math.min(1, Math.max(0, (now - start) / 360));
      el!.textContent = formatter.format(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = final;
    };
  }, [value, compact, enter]);
  return <span ref={ref}>{format.format(value)}</span>;
}
