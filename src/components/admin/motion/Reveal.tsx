"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useNavigationFeedback } from "@/components/ui/NavigationFeedback";
import "./layout-motion.css";

export function Reveal({ ready, skeleton, children, className = "" }: {
  ready: boolean;
  skeleton: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const [pending, setPending] = useState(!ready);
  if (!ready && !pending) setPending(true);
  const placeholder = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!ready || !placeholder.current) return;
    let cancelled = false;
    Promise.allSettled(placeholder.current.getAnimations().map(a => a.finished)).then(() => {
      if (!cancelled) setPending(false);
    });
    return () => { cancelled = true; };
  }, [ready]);

  return <div className={`admin-reveal ${className}`} aria-busy={!ready}>
    {pending && <div ref={placeholder} className="admin-placeholder" inert>{skeleton}</div>}
    {ready && <div className="admin-result">{children}</div>}
  </div>;
}

/** Keep one shell loader through both link pending and streamed route work.
 * Layout effects transfer ownership in the same commit, before the next paint. */
export function RouteFallback({ children }: { children: ReactNode }) {
  const id = useId();
  const notify = useNavigationFeedback()?.setLinkPending;
  useLayoutEffect(() => {
    if (!notify) return;
    notify(id, true);
    return () => notify(id, false);
  }, [id, notify]);
  return notify ? <div className="admin-fallback" hidden/> : <>{children}</>;
}
