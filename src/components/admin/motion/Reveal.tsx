"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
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

/** Next replaces loading.tsx wholesale. Keep only an inert visual copy for the exit. */
export function RouteFallback({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = ref.current!;
    // Keep the outgoing loader outside the route so its :has() padding resets immediately.
    const host = node.closest<HTMLElement>(".admin-workspace");
    if (!host) return;
    return () => {
      const bounds = node.getBoundingClientRect();
      if (!bounds.height || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const copy = node.cloneNode(true) as HTMLElement;
      copy.inert = true;
      copy.setAttribute("aria-hidden", "true");
      copy.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
      copy.classList.add("admin-fallback-out");
      Object.assign(copy.style, { left: bounds.left + "px", top: bounds.top + "px",
        width: bounds.width + "px", height: bounds.height + "px" });
      host.append(copy);
      Promise.allSettled(copy.getAnimations().map(a => a.finished)).then(() => copy.remove());
    };
  }, []);
  return <div className="admin-fallback" ref={ref}>{children}</div>;
}
