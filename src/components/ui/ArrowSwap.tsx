"use client";

import { bindTileArrow } from "./category-arrow";
import styles from "./ArrowSwap.module.css";

// Listen on the existing control. The decorative arrow must never change its hit area.
function bindArrow(arrow: HTMLSpanElement | null) {
  const control = arrow?.closest<HTMLElement>("a, button");
  if (!arrow || !control) return;

  const controller = new AbortController();
  const options = { signal: controller.signal };
  let intent: number | undefined;
  let inside = false;
  let touch = false;

  const play = () => {
    window.clearTimeout(intent);
    if (arrow.hasAttribute("data-playing") || !arrow.getClientRects().length ||
        document.documentElement.hasAttribute("data-showroom-reduced") ||
        matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    arrow.setAttribute("data-playing", "");
  };
  const finish = () => arrow.removeAttribute("data-playing");
  arrow.addEventListener("animationend", finish, options);
  arrow.addEventListener("animationcancel", finish, options);

  const leave = () => {
    inside = false;
    window.clearTimeout(intent);
  };
  control.addEventListener("pointermove", event => {
    if (event.pointerType === "touch" || event.buttons) return;
    const { left, top, right, bottom } = arrow.getBoundingClientRect();
    const { clientX: x, clientY: y } = event;
    if (x < left - 9 || x > right + 9 || y < top - 9 || y > bottom + 9) return leave();
    if (inside) return;
    // Re-entry during a run consumes this visit without queuing another run.
    inside = true;
    if (!arrow.hasAttribute("data-playing")) intent = window.setTimeout(play, 80);
  }, options);
  control.addEventListener("pointerleave", leave, options);
  control.addEventListener("focus", () => {
    if (control.matches(":focus-visible")) play();
  }, options);

  // Only a completed tap dispatches a click. Let navigation proceed immediately.
  control.addEventListener("pointerdown", event => { touch = event.pointerType === "touch"; }, options);
  control.addEventListener("pointercancel", () => { touch = false; leave(); }, options);
  control.addEventListener("click", () => {
    if (touch) play();
    touch = false;
  }, options);

  return () => {
    controller.abort();
    window.clearTimeout(intent);
  };
}

export function ArrowSwap({ size = 18, className = "", horizontal = false, trigger = "nearby" }: {
  trigger?: "nearby" | "tile" | "fixed";
  size?: number;
  className?: string;
  horizontal?: boolean;
}) {
  const bind = trigger === "fixed" ? undefined : trigger === "tile" ? bindTileArrow : bindArrow;
  const path = horizontal ? "M3 12H21M14 5L21 12L14 19" : "M5 19 19 5M6 5h13v13";
  return (
    <span ref={bind} aria-hidden="true" className={`${styles.arrow} ${className}`} data-arrow-swap>
      <svg focusable="false" width={size} height={size} viewBox="0 0 24 24"
        data-horizontal={horizontal || undefined} fill="none" stroke="currentColor"
        strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
        <path transform={horizontal ? "translate(-24 0)" : "translate(-24 24)"} d={path} />
      </svg>
    </span>
  );
}
