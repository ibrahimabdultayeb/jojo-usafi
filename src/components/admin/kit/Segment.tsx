"use client";

import { afterFontsReady } from "@/components/ui/afterFontsReady";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import RubberSegment from "@/components/ui/RubberSegment";
import { revealOffset, visibleEdges } from "./segmentLayout";
import styles from "./Segment.module.css";

export interface SegmentProps<Value extends string> {
  label: string;
  items: readonly { value: Value; label: ReactNode; count?: number }[];
  value: Value;
  onChange: (value: Value) => void;
  onReselect?: (value: Value) => void;
  size?: "sm" | "md";
  pending?: boolean;
}

export function Segment<Value extends string>({
  items, value, label, onChange, onReselect, size = "md", pending = false,
}: SegmentProps<Value>) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const strip = ref.current!;
    const active = strip.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!active) return;
    function edges() {
      const { left, right } = visibleEdges(strip);
      strip.toggleAttribute("data-left", left);
      strip.toggleAttribute("data-right", right);
    }
    function reveal() {
      const box = strip.getBoundingClientRect();
      const item = active!.getBoundingClientRect();
      const offset = revealOffset(box, item);
      if (offset) strip.scrollLeft += offset;
      edges();
    }
    reveal();
    const stop = afterFontsReady(reveal);
    const observer = new ResizeObserver(reveal);
    observer.observe(strip);
    observer.observe(active.parentElement!);
    observer.observe(active);
    strip.addEventListener("scroll", edges, { passive: true });
    return () => {
      stop();
      observer.disconnect();
      strip.removeEventListener("scroll", edges);
    };
  }, [value, items.length]);

  return <div ref={ref} className={styles.strip} data-size={size} aria-busy={pending}>
    <RubberSegment aria-label={label} size={size} value={value} pending={pending}
      trackColor="var(--admin-surface)"
      thumbColor="var(--admin-selected)"
      textColor="var(--admin-muted)"
      activeTextColor="var(--admin-selected-ink)"
      onChange={(_, index) => onChange(items[index].value)}
      onReselect={() => onReselect?.(value)}
      items={items.map(item => ({
        value: item.value,
        label: <>{item.label}{item.count !== undefined && <span className={styles.count}>{item.count}</span>}</>,
      }))}/>
  </div>;
}
