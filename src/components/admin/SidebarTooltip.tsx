"use client";

// Adapted from React Bits Warm Tooltip (MIT + Commons Clause).
// A single portalled label serves the rail, outside the scrolling mask.
import { afterFontsReady } from "@/components/ui/afterFontsReady";
import { useEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";

type Tip = { text: string; x: number; y: number };

export function SidebarTooltip({ sidebar, rail }: {
  sidebar: RefObject<HTMLElement | null>;
  rail: boolean;
}) {
  const [tip, setTip] = useState<Tip | null>(null);
  useEffect(() => {
    const root = sidebar.current;
    if (!root) return;
    let timer: number | undefined;
    let warmUntil = 0;
    let current: HTMLElement | null = null;
    let visible = false;
    function hide() {
      window.clearTimeout(timer);
      if (visible) warmUntil = performance.now() + 300;
      visible = false;
      current = null;
      setTip(null);
    }
    function place(el: HTMLElement) {
      const rect = el.getBoundingClientRect();
      visible = true;
      setTip({
        text: el.dataset.sidebarTip!,
        x: root!.getBoundingClientRect().right + 10,
        y: Math.max(28, Math.min(innerHeight - 28, rect.top + rect.height / 2)),
      });
    }
    // Tabbing past a scroll edge moves the list after focusin.
    function scroll(event: Event) {
      const el = current;
      if (!el?.matches(":focus-visible") || !(event.target instanceof HTMLElement)) return hide();
      const bounds = event.target.getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      if (rect.bottom <= bounds.top || rect.top >= bounds.bottom) return hide();
      place(el);
    }
    function show(event: Event) {
      const el = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-sidebar-tip]") : null;
      if (!el || el === current) return;
      const keyboard = event.type === "focusin";
      if (keyboard && !el.matches(":focus-visible")) return;
      hide();
      current = el;
      timer = window.setTimeout(() => {
        if (!el.isConnected || !el.offsetWidth) return;
        place(el);
      }, keyboard || performance.now() < warmUntil ? 0 : 400);
    }
    function leave(event: MouseEvent) {
      if (current && !current.matches(":focus-visible") && !current.contains(event.relatedTarget as Node | null)) hide();
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") hide();
    }
    const stop = afterFontsReady(() => {
      if (visible && current?.isConnected) place(current);
    });
    root.addEventListener("mouseover", show);
    root.addEventListener("mouseout", leave);
    root.addEventListener("focusin", show);
    root.addEventListener("focusout", hide);
    root.addEventListener("click", hide);
    root.addEventListener("scroll", scroll, true);
    window.addEventListener("keydown", escape);
    window.addEventListener("resize", hide);
    return () => {
      stop();
      hide();
      root.removeEventListener("mouseover", show);
      root.removeEventListener("mouseout", leave);
      root.removeEventListener("focusin", show);
      root.removeEventListener("focusout", hide);
      root.removeEventListener("click", hide);
      root.removeEventListener("scroll", scroll, true);
      window.removeEventListener("keydown", escape);
      window.removeEventListener("resize", hide);
    };
  }, [sidebar, rail]);

  return tip && createPortal(
    <span className="admin-warm-tip" aria-hidden style={{ left: tip.x, top: tip.y }}>{tip.text}</span>,
    document.body,
  );
}
