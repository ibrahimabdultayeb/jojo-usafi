"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

/**
 * Below 1024 px the content sits behind a 56 px header button (an accordion);
 * at 1024 px and wider the button is hidden and the content is always shown,
 * exactly as before. It opens by itself when the page address points inside it
 * (for example `/contact#report`).
 */
export function MobileDisclosure({ title, id, hashIds = [], className, defaultOpen = false, children }: {
  title: string;
  id?: string;
  hashIds?: string[];
  className?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const body = useId();
  useEffect(() => {
    const names = [...hashIds, ...(id ? [id] : [])];
    const check = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      if (!hash || !names.includes(hash)) return;
      setOpen(true);
      requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div id={id} className={className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={body}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-14 w-full items-center justify-between gap-3 text-left font-display text-lg font-bold text-slate-900 lg:hidden"
      >
        <span>{title}</span>
        <Icon name="chevronRight" className={`h-5 w-5 shrink-0 transition-transform ${open ? "rotate-90" : ""}`} />
      </button>
      <div id={body} className={open ? "max-lg:mt-2" : "max-lg:hidden"}>{children}</div>
    </div>
  );
}
