"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useLocale } from "@/lib/i18n/client";
import RubberSegment from "./RubberSegment";
import { PendingContent } from "./Loader";
import "./FilterTabs.css";

export function FilterTabs({ items, value, onChange, onReselect, label, busy, restoring, locked, className = "" }: {
  items: { value: string; label: ReactNode; count?: number }[];
  onReselect?: (value: string) => void;
  value: string; onChange: (value: string) => void; label: string; busy?: boolean; restoring?: boolean; locked?: boolean; className?: string;
}) {
  const { t } = useLocale();
  const loading = busy && !restoring;
  const stripRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const strip = stripRef.current;
    const active = strip?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!strip || !active) return;
    // Supply edge hints on mobile browsers without scroll timelines.
    const fallback = window.matchMedia("(max-width: 1023.98px)").matches &&
      strip.parentElement?.classList.contains("shop-filter-tabs") &&
      !CSS.supports("animation-timeline: scroll(x)");
    const updateEdges = () => {
      strip.toggleAttribute("data-left", strip.scrollLeft > 1);
      strip.toggleAttribute("data-right", strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1);
    };
    if (fallback) strip.addEventListener("scroll", updateEdges, { passive: true });
    const revealActive = () => {
      const bounds = strip.getBoundingClientRect();
      const item = active.getBoundingClientRect();
      const inset = Math.min(strip.parentElement?.classList.contains("shop-filter-tabs") ? 32 : 8, Math.max(0, (strip.clientWidth - item.width) / 2));
      const left = bounds.left + strip.clientLeft + inset;
      const right = left + strip.clientWidth - 2 * inset;
      // Change only this strip's horizontal offset; never scroll the page.
      if (item.left < left) strip.scrollLeft += Math.floor(item.left - left);
      else if (item.right > right) strip.scrollLeft += Math.ceil(item.right - right);
      if (fallback) updateEdges();
    };
    revealActive();
    const observer = new ResizeObserver(revealActive);
    observer.observe(strip);
    observer.observe(active);
    return () => {
      observer.disconnect();
      strip.removeEventListener("scroll", updateEdges);
    };
  }, [value, items]);

  return <div className={`filter-tabs ${className}`}>
    <div ref={stripRef} data-restoring={restoring || undefined} aria-busy={loading || undefined} className="filter-tabs-scroll no-scrollbar"><RubberSegment radius={className === "shop-filter-tabs" ? 24 : undefined} value={value} onChange={onChange} onReselect={onReselect} aria-label={label} pending={locked}
      items={items.map(item => ({
        value: item.value,
        // RubberSegment renders the same label in the button and its sliding overlay.
        label: <PendingContent pending={!!busy && item.value === value}>
          {item.label}{item.count !== undefined && <span className="filter-count">{item.count}</span>}
        </PendingContent>,
      }))}/></div>
    <span className="sr-only" role="status">{loading ? t.common.loading : ""}</span>
  </div>;
}
