"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { formatTsh } from "@/lib/admin/format";

function display(value: number, money: boolean) {
  return money ? formatTsh(value, "headline") : value.toLocaleString("en-TZ");
}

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

export function MetricNumber({ value, money }: { value: number; money: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const enter = useFirstRange();
  useEffect(() => {
    const el = ref.current;
    if (!el || !value || !enter || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame: number;
    function tick(now: number) {
      const progress = Math.min(1, Math.max(0, (now - start) / 360));
      el!.textContent = display(progress === 1 ? value : Math.round(value * (1 - (1 - progress) ** 3)), money);
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [value, money, enter]);
  return <span ref={ref}>{display(value, money)}</span>;
}
