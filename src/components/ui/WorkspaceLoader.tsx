"use client";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/i18n/client";
import { stripLocale } from "@/lib/i18n/config";
import { SectionLoader } from "./Loader";

/** Use the actual visible workspace, including responsive chrome and scroll. */
export function WorkspaceLoader({ label, overlay = false }: { label: string; overlay?: boolean }) {
  const { t } = useLocale();
  // The destination is known before its page or streamed metadata is available.
  const path = stripLocale(usePathname());
  const purchaseRoute = !overlay && (path === "/cart" || path === "/checkout") ? path : undefined;
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 12000);
    return () => window.clearTimeout(timer);
  }, []);
  const marker = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState({ top: 0, bottom: 0 });
  useLayoutEffect(() => {
    const measure = () => {
      const header = document.querySelector("header");
      const dock = document.querySelector('[data-qa="mobile-dock"]');
      const top = overlay ? header?.getBoundingClientRect().bottom ?? 0 : marker.current?.getBoundingClientRect().top ?? 0;
      const bottom = dock?.getBoundingClientRect().height ?? 0;
      const next = { top: Math.max(0, Math.min(top, window.innerHeight)), bottom };
      setBounds(current => current.top === next.top && current.bottom === next.bottom ? current : next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const element of [document.documentElement, document.querySelector("header"), document.querySelector('[data-qa="mobile-dock"]')]) if (element) observer.observe(element);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure); };
  }, [overlay]);
  return <div ref={marker} data-purchase-route={purchaseRoute} className={overlay ? "workspace-loader-overlay" : "workspace-loader-route"}
    style={overlay ? { top: bounds.top, bottom: bounds.bottom } : { minHeight: `calc(100dvh - ${bounds.top + bounds.bottom}px)` }}>
    <SectionLoader label={label} />
    {slow && <div className="workspace-loader-recovery">
      <p role="status">{t.adminCatalogue.slow}</p>
      <button type="button" onClick={() => window.location.reload()}>{t.adminCatalogue.reload}</button>
    </div>}
  </div>;
}
