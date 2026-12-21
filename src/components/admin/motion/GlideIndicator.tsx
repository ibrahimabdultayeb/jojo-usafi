"use client";

import { afterFontsReady } from "@/components/ui/afterFontsReady";
import { useLayoutEffect, useRef } from "react";
import "./layout-motion.css";

/** Place inside a positioned group, alongside the selectable items. */
export function GlideIndicator({ active, selector = '[aria-selected="true"]', className = "", vertical = false }: {
  active: string | number;
  selector?: string;
  className?: string;
  /** Use the group's CSS gutters for width, even during a sidebar resize. */
  vertical?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const bar = ref.current!;
    const group = bar.parentElement!;
    function measure() {
      const item = group.querySelector<HTMLElement>(selector);
      if (!item?.offsetWidth) {
        bar.hidden = true;
        return;
      }
      bar.style.height = item.offsetHeight + "px";
      if (vertical) {
        // Links inside positioned branch groups have a different offset parent.
        const y = item.getBoundingClientRect().top - group.getBoundingClientRect().top;
        bar.style.transform = `translateY(${y}px)`;
      } else {
        // Normalize against the first item so only the transform interpolates.
        const width = bar.offsetWidth || item.offsetWidth;
        bar.style.width = width + "px";
        bar.style.transform = `translateX(${item.offsetLeft}px) translateY(${item.offsetTop}px) scaleX(${item.offsetWidth / width})`;
      }
      bar.hidden = false;
    }
    measure();
    const stop = afterFontsReady(measure);
    const resize = new ResizeObserver(measure);
    resize.observe(group);
    for (const child of group.children) if (child !== bar) resize.observe(child);
    const labels = new MutationObserver(measure);
    labels.observe(group, { childList:true, characterData:true, subtree:true, attributeFilter:["inert"] });
    return () => { stop(); resize.disconnect(); labels.disconnect(); };
  }, [active, selector, vertical]);

  return <span aria-hidden="true" hidden={vertical} ref={ref} className={`admin-glide ${className}`} />;
}
