"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { CheckoutStep } from "@/lib/commerce/checkout-draft";

/** The site header remains mounted when the narrow checkout header takes its place. */
export function visibleHeader() {
  const slim = document.querySelector<HTMLElement>(".checkout-header");
  return slim?.offsetHeight ? slim : document.querySelector("header");
}

/**
 * Phones and tablets only: when a form field gets focus (the on-screen keyboard
 * opens) or the visible area changes while it is focused, scroll the field, with
 * its hint or error text, to the middle of what the person can actually see.
 * It never runs while the person scrolls by hand: only on focus and resize.
 * Renders nothing; laptops (and mouse devices) are not affected.
 */
export function KeepFieldVisible({ checkoutStep }: {
  checkoutStep?: { step: CheckoutStep; open: (step: CheckoutStep) => void };
}) {
  const checkout = useRef(checkoutStep);
  useLayoutEffect(() => { checkout.current = checkoutStep; }, [checkoutStep]);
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
      const header = visibleHeader();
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

    const layout = window.matchMedia("(min-width: 1024px)");
    let wide = layout.matches;
    let turning = false;
    let lastScroll = -Infinity;
    let focused: HTMLElement | null = null;

    function respectScroll() {
      lastScroll = performance.now();
      window.clearTimeout(timer);
      turning = false;
    }

    function alignStep() {
      turning = false;
      const step = checkout.current?.step;
      if (!step || document.documentElement.hasAttribute("data-bottom-bar-covered")) return;
      const section = document.getElementById("step-" + step);
      if (!section) return;
      const active = focused && section.contains(focused) && focused.getClientRects().length ? focused : null;
      const target = active?.closest("label") ?? active ?? section;
      const header = visibleHeader()?.getBoundingClientRect();
      const bar = document.querySelector("[data-checkout-bar]")?.getBoundingClientRect();
      const top = Math.max(header?.bottom ?? 0, vv?.offsetTop ?? 0) + 12;
      const bottom = Math.min(bar?.height ? bar.top : innerHeight, (vv?.offsetTop ?? 0) + (vv?.height ?? innerHeight)) - 12;
      // A separate label can otherwise end up just behind the sticky header.
      const label = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement ||
        active instanceof HTMLSelectElement ? active.labels?.[0] : null;
      const rect = target.getBoundingClientRect();
      const labelTop = label?.getBoundingClientRect().top;
      const start = labelTop !== undefined && labelTop < rect.top && rect.bottom - labelTop <= bottom - top
        ? labelTop : rect.top;
      // A tall section only needs its heading and first controls in view.
      if (start >= top && rect.top + (active ? rect.height : Math.min(220, rect.height)) <= bottom) return;
      window.scrollBy({ top: start - top, behavior: "instant" });
    }

    const onFocus = () => {
      focused = document.activeElement instanceof HTMLElement && document.activeElement.closest("#checkout-form [data-step]")
        ? document.activeElement : null;
      if (turning) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => centre(true), 120);
    };
    const onBlur = () => {
      // A width change can hide the focused field before resize is delivered.
      if (!turning && layout.matches === wide) focused = null;
    };
    const onResize = () => {
      window.clearTimeout(timer);
      if (checkout.current) {
        const changed = layout.matches !== wide;
        wide = layout.matches;
        if (performance.now() - lastScroll < 300) return;
        if (changed) {
          turning = true;
          if (!wide) {
            const section = Number(focused?.closest("[data-step]")?.getAttribute("data-step"));
            if (section === 1 || section === 2 || section === 3) checkout.current.open(section);
          }
        }
        if (turning) {
          timer = window.setTimeout(alignStep, 80);
          return;
        }
      }
      timer = window.setTimeout(() => centre(false), 60);
    };
    const keys = (event: KeyboardEvent) => {
      if (["PageUp", "PageDown", "ArrowUp", "ArrowDown", "Home", "End", " "].includes(event.key)) respectScroll();
    };
    const watchScroll = !!checkout.current;
    if (watchScroll) {
      document.addEventListener("focusout", onBlur);
      window.addEventListener("touchmove", respectScroll, { passive: true });
      window.addEventListener("wheel", respectScroll, { passive: true });
      window.addEventListener("keydown", keys);
    }
    document.addEventListener("focusin", onFocus);
    vv?.addEventListener("resize", onResize);
    window.addEventListener("resize", onResize);
    return () => {
      window.clearTimeout(timer);
      if (watchScroll) {
        document.removeEventListener("focusout", onBlur);
        window.removeEventListener("touchmove", respectScroll);
        window.removeEventListener("wheel", respectScroll);
        window.removeEventListener("keydown", keys);
      }
      document.removeEventListener("focusin", onFocus);
      vv?.removeEventListener("resize", onResize);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  return null;
}
