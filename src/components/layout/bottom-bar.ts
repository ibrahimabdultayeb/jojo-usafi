"use client";

import { useLayoutEffect } from "react";

/**
 * Phone bottom-bar contract (below 1024 px only). Exactly ONE bar owns the
 * bottom edge at a time — see docs/qa/MOB-UX-R1-REVIEW/REPORT.md, "Sticky bars".
 *
 * - The navigation dock is the default owner on browsing pages.
 * - A page-specific bar (the product-page Add bar, the checkout total bar)
 *   claims the slot with `useBottomBarSlot(...)` while it is visible; the dock
 *   hides itself whenever `html[data-bottom-bar]` names another bar.
 * - Whoever owns the slot publishes its height (px, without the safe-area
 *   inset) in the `--bottom-bar-h` custom property on <html>, so page content
 *   can reserve space: `padding-bottom: calc(var(--bottom-bar-h, 0px) + env(safe-area-inset-bottom))`.
 *
 * - A hidden dock releases its claim. Page bars take precedence even if the
 *   dock requests the slot later. CSS switches owners in one paint, without
 *   an outgoing surface lingering over the incoming one.
 * - While a menu, search sheet, zoom or drawer covers the page, the root
 *   sets data-bottom-bar-covered. The underlying owner and reserve stay
 *   stable until dismissal, but its controls are hidden and inaccessible.
 *
 * Z-order (unchanged contract): 10 announcement · 40 header · 50 floating
 * actions / dock / bottom bars · 60 drawers, menu and sheets · 70 skip link.
 */
export type BottomBarName = "dock" | "pdp-add" | "checkout-total";

export const BOTTOM_BAR_ATTR = "data-bottom-bar";
export const BOTTOM_BAR_HEIGHT_VAR = "--bottom-bar-h";

/** The bar that currently owns the phone bottom edge, or null when none does. */
export function currentBottomBar(root: HTMLElement = document.documentElement): BottomBarName | null {
  const value = root.getAttribute(BOTTOM_BAR_ATTR);
  return value === "dock" || value === "pdp-add" || value === "checkout-total" ? value : null;
}

type Claim = { name: BottomBarName; heightPx: number };
const claims = new WeakMap<HTMLElement, Claim[]>();

/** Release by identity so unmounted bars cannot be restored by later releases. */
export function claimBottomBar(name: BottomBarName, heightPx: number, root: HTMLElement = document.documentElement) {
  const active = claims.get(root) ?? [];
  claims.set(root, active);
  const claim = { name, heightPx };
  function publish() {
    const owner = active.at(-1);
    if (owner) {
      root.setAttribute(BOTTOM_BAR_ATTR, owner.name);
      root.style.setProperty(BOTTOM_BAR_HEIGHT_VAR, owner.heightPx + "px");
    } else {
      root.removeAttribute(BOTTOM_BAR_ATTR);
      root.style.removeProperty(BOTTOM_BAR_HEIGHT_VAR);
      claims.delete(root);
    }
  }
  if (name === "dock") active.unshift(claim);
  else active.push(claim);
  publish();
  return () => {
    const index = active.indexOf(claim);
    if (index < 0) return;
    active.splice(index, 1);
    publish();
  };
}

/** React helper: hold the bottom-bar slot while `active` (e.g. while the bar is visible). */
export function useBottomBarSlot(name: BottomBarName, active: boolean, heightPx: number) {
  useLayoutEffect(() => {
    if (!active) return;
    return claimBottomBar(name, heightPx);
  }, [name, active, heightPx]);
}
