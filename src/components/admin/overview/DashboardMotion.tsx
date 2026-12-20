"use client";

import { createContext, useContext, useEffect, useState, type ReactNode, type TransitionEvent } from "react";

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

// The indicator rounds button bounds to device pixels. Hand the fill back
// to the button at rest so fractional widths and corner radii remain exact.
function glideState(event: TransitionEvent<HTMLElement>) {
  const bar = event.target;
  if (event.propertyName !== "transform" || !(bar instanceof HTMLElement) ||
      !bar.classList.contains("admin-glide")) return;
  bar.toggleAttribute("data-moving", event.type === "transitionrun");
}

export const glideEvents = {
  onTransitionRun: glideState,
  onTransitionEnd: glideState,
  onTransitionCancel: glideState,
};
