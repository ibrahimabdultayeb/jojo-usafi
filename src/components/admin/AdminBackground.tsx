"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { isBareAdminRoute } from "./AdminShell";

const Waves = dynamic(() => import("./PatternWaves").catch(() => ({
  default: function NoBackground() { return null; },
})), { ssr: false });

/**
 * Pattern Waves behind the sign-in, setup and password screens only. The working
 * screens (theme B · Navy rail) keep a calm, flat light page: no moving texture
 * behind numbers, and no WebGL loop draining staff phones all shift.
 */
export function AdminBackground() {
  const pathname = usePathname();
  const signIn = isBareAdminRoute(pathname);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!signIn) return;
    const load = () => setReady(true);
    if (window.requestIdleCallback) {
      const idle = window.requestIdleCallback(load, { timeout: 1800 });
      return () => window.cancelIdleCallback(idle);
    }
    const timer = window.setTimeout(load, 250);
    return () => window.clearTimeout(timer);
  }, [signIn]);
  return signIn && ready ? <Waves /> : null;
}
