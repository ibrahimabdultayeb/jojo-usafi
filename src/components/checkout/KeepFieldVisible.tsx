"use client";

import { useEffect } from "react";

/**
 * Phones and tablets only: when a form field gets focus (the on-screen keyboard
 * opens) or the visible area changes while it is focused, scroll the field, with
 * its hint or error text, to the middle of what the person can actually see.
 * It never runs while the person scrolls by hand: only on focus and resize.
 * Renders nothing; laptops (and mouse devices) are not affected.
 */
export function KeepFieldVisible() {
  useEffect(() => {
    const phone = window.matchMedia("(max-width: 1023.98px) and (pointer: coarse)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const vv = window.visualViewport;
    let timer = 0;

    const field = (): HTMLElement | null => {
      const el = document.activeElement as HTMLElement | null;
      return el && el.matches("input:not([type=checkbox]):not([type=radio]):not([type=hidden]), select, textarea") ? el : null;
    };

    const centre = (smooth: boolean) => {
      const el = field();
      if (!el || !phone.matches) return;
      const area = vv ? { top: vv.offsetTop, height: vv.height } : { top: 0, height: window.innerHeight };
      // The sticky header must not cover the field.
      const header = document.querySelector("header");
      const headerStyle = header ? getComputedStyle(header) : null;
      const covered = header && headerStyle && (headerStyle.position === "fixed" || headerStyle.position === "sticky")
        ? Math.max(0, header.getBoundingClientRect().bottom - area.top) : 0;
      // A fixed bar along the bottom (the mobile navigation) must not cover it either.
      let bottomCovered = 0;
      for (const bar of document.querySelectorAll<HTMLElement>(".fixed")) {
        if (bar.contains(el) || getComputedStyle(bar).position !== "fixed") continue;
        const r = bar.getBoundingClientRect();
        if (r.width < window.innerWidth * 0.5 || r.height <= 0) continue;
        if (r.top >= area.top + area.height / 2) bottomCovered = Math.max(bottomCovered, area.top + area.height - r.top);
      }
      const free = area.height - covered - bottomCovered;
      // Field plus the hint or error text under it, unless that is taller than the free area.
      const wrapper = el.parentElement;
      const box = wrapper && wrapper.getBoundingClientRect().height <= free * 0.9 ? wrapper : el;
      const rect = box.getBoundingClientRect();
      const target = area.top + covered + free / 2;
      const delta = rect.top + rect.height / 2 - target;
      if (Math.abs(delta) < 2) return;
      window.scrollBy({ top: delta, behavior: smooth && !reduced.matches ? "smooth" : "auto" });
    };

    const onFocus = () => { window.clearTimeout(timer); timer = window.setTimeout(() => centre(true), 120); };
    const onResize = () => { window.clearTimeout(timer); timer = window.setTimeout(() => centre(false), 60); };

    document.addEventListener("focusin", onFocus);
    vv?.addEventListener("resize", onResize);
    window.addEventListener("resize", onResize);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("focusin", onFocus);
      vv?.removeEventListener("resize", onResize);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  return null;
}
