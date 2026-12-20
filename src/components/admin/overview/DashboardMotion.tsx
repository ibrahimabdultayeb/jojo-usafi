"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { CountTo } from "../motion/CountTo";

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
  return <CountTo value={value} money={money} />;
}
