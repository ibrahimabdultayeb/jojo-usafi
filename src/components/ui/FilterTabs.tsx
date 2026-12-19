"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useLocale } from "@/lib/i18n/client";
import RubberSegment from "./RubberSegment";
import { Spinner } from "./Spinner";
import "./FilterTabs.css";

export function FilterTabs({ items, value, onChange, onReselect, label, busy, locked, className = "" }: {
  items: { value: string; label: ReactNode; count?: number }[];
  onReselect?: (value: string) => void;
  value: string; onChange: (value: string) => void; label: string; busy?: boolean; locked?: boolean; className?: string;
}) {
  const { t } = useLocale();
  const stripRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const strip = stripRef.current;
    const active = strip?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!strip || !active) return;
    const revealActive = () => {
      const bounds = strip.getBoundingClientRect();
      const item = active.getBoundingClientRect();
      const inset = Math.min(8, Math.max(0, (strip.clientWidth - item.width) / 2));
      const left = bounds.left + strip.clientLeft + inset;
      const right = left + strip.clientWidth - 2 * inset;
      // Change only this strip's horizontal offset; never scroll the page.
      if (item.left < left) strip.scrollLeft += Math.floor(item.left - left);
      else if (item.right > right) strip.scrollLeft += Math.ceil(item.right - right);
    };
    revealActive();
    const observer = new ResizeObserver(revealActive);
    observer.observe(strip);
    observer.observe(active);
    return () => observer.disconnect();
  }, [value, items]);

  return <div className={`filter-tabs ${className}`} aria-busy={busy || undefined}>
    <div ref={stripRef} className="filter-tabs-scroll no-scrollbar"><RubberSegment value={value} onChange={onChange} onReselect={onReselect} aria-label={label} pending={busy || locked}
      items={items.map(item => ({value:item.value,label:<>{item.label}{item.count !== undefined && <span className="filter-count">{item.count}</span>}</>}))}/></div>
    {busy && <span className="filter-tabs-pending" role="status"><Spinner/><span className="sr-only">{t.common.loading}</span></span>}
  </div>;
}
