"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const Waves = dynamic(() => import("./PatternWaves").catch(() => ({
  default: function NoBackground() { return null; },
})), { ssr: false });

export function AdminBackground() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const load = () => setReady(true);
    if (window.requestIdleCallback) {
      const idle = window.requestIdleCallback(load, { timeout: 1800 });
      return () => window.cancelIdleCallback(idle);
    }
    const timer = window.setTimeout(load, 250);
    return () => window.clearTimeout(timer);
  }, []);
  return ready ? <Waves /> : null;
}
