"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import "./layout-motion.css";

export function Appear({ show, from = "bottom", children, className = "" }: {
  show: boolean;
  from?: "top" | "bottom" | "none";
  children: ReactNode;
  className?: string;
}) {
  const node = useRef<HTMLDivElement>(null);
  const [present, setPresent] = useState(show);
  if (show && !present) setPresent(true);

  useLayoutEffect(() => {
    if (show || !node.current) return;
    let cancelled = false;
    // Also resolves for an immediate close or disabled transitions.
    Promise.allSettled(node.current.getAnimations().map(a => a.finished)).then(() => {
      if (!cancelled) setPresent(false);
    });
    return () => { cancelled = true; };
  }, [show]);

  return present ? <div ref={node} className={`admin-appear ${className}`}
    data-from={from} data-show={show} inert={!show}>{children}</div> : null;
}
