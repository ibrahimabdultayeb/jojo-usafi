"use client";

import { useEffect } from "react";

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

/** Claim the bottom edge for `name` (height in px, without safe area). Returns a release function. */
export function claimBottomBar(name: BottomBarName, heightPx: number, root: HTMLElement = document.documentElement) {
  const previousName = root.getAttribute(BOTTOM_BAR_ATTR);
  const previousHeight = root.style.getPropertyValue(BOTTOM_BAR_HEIGHT_VAR);
  root.setAttribute(BOTTOM_BAR_ATTR, name);
  root.style.setProperty(BOTTOM_BAR_HEIGHT_VAR, `${heightPx}px`);
  return () => {
    // Only undo our own claim; a later claim by another bar wins.
    if (root.getAttribute(BOTTOM_BAR_ATTR) !== name) return;
    if (previousName && previousName !== name) {
      root.setAttribute(BOTTOM_BAR_ATTR, previousName);
      if (previousHeight) root.style.setProperty(BOTTOM_BAR_HEIGHT_VAR, previousHeight);
      else root.style.removeProperty(BOTTOM_BAR_HEIGHT_VAR);
    } else {
      root.removeAttribute(BOTTOM_BAR_ATTR);
      root.style.removeProperty(BOTTOM_BAR_HEIGHT_VAR);
    }
  };
}

/** React helper: hold the bottom-bar slot while `active` (e.g. while the bar is visible). */
export function useBottomBarSlot(name: BottomBarName, active: boolean, heightPx: number) {
  useEffect(() => {
    if (!active) return;
    return claimBottomBar(name, heightPx);
  }, [name, active, heightPx]);
}
