"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Segment } from "@/components/admin/kit/Segment";
import { ADMIN_DURATION_MS, ADMIN_EASE } from "@/components/admin/motion/tokens";
import type { ProductTab } from "@/lib/admin/journey";
import css from "./journey.module.css";

const curve = (points: readonly number[]) => `cubic-bezier(${points.join(",")})`;
const EASE = { out: curve(ADMIN_EASE.out), in: curve(ADMIN_EASE.in), inOut: curve(ADMIN_EASE.inOut) };
type Snapshot = { height: number; opacity: Record<string, number> };

/**
 * The Products card's two views (analytics S16): the existing rankings and Opportunities,
 * switched with the admin's rubber segment. The hidden view leaves the page flow, so the card
 * is always as tall as the open view; the tab control, the heading and the card's top edge
 * never move.
 *
 * Switching glides the card's height (the admin's base duration and in-out easing) together
 * with a crossfade, interleaved so that no frame shows content cut off by the moving edge or
 * drawn over the card below: while the edge moves, only the view that fits inside it is
 * visible. Growing, the short view fades as the card grows, then the tall one fades in.
 * Shrinking, the tall view fades first, then the card shrinks as the short one fades in.
 * With reduced motion it is one quick crossfade, and the height changes at its midpoint,
 * while nothing is visible. These run as script animations, like the admin's list fades,
 * because the site-wide reduced-motion rule turns CSS transitions off.
 *
 * The open tab is kept in the address (`?products=opportunities`) without a reload, so a
 * refresh or a shared link opens the same tab, and it survives filter and range changes.
 */
export function ProductTabs({ label, labels, count, initial = "rankings", rankings, opportunities }: {
  label: string;
  labels: Record<ProductTab, string>;
  /** Flagged products, shown on the Opportunities choice; omitted when the report failed. */
  count?: number;
  /** The tab named in the address when the page was rendered. */
  initial?: ProductTab;
  rankings: ReactNode;
  opportunities: ReactNode;
}) {
  const [tab, setTab] = useState<ProductTab>(initial);
  const panes = useRef<HTMLDivElement>(null);
  const shown = useRef(tab);
  const before = useRef<Snapshot | null>(null);
  const running = useRef<Animation[]>([]);
  const search = useSearchParams();

  /** Note where things stand (mid-animation too) before React swaps the views. */
  function choose(next: ProductTab) {
    const root = panes.current;
    if (root) {
      before.current = { height: root.getBoundingClientRect().height, opacity: Object.fromEntries(
        [...root.querySelectorAll<HTMLElement>("[data-pane]")].map(p => [p.dataset.pane!, Number(getComputedStyle(p).opacity)])) };
    }
    setTab(next);
  }

  useLayoutEffect(() => {
    const root = panes.current;
    if (!root || shown.current === tab) return;
    shown.current = tab;
    running.current.forEach(animation => animation.cancel());
    const from = before.current?.height ?? root.getBoundingClientRect().height;
    const to = root.getBoundingClientRect().height;
    const incoming = root.querySelector<HTMLElement>(`[data-pane="${tab}"]`);
    const outgoing = root.querySelector<HTMLElement>(`[data-pane]:not([data-pane="${tab}"])`);
    if (!incoming || !outgoing || !root.animate) return;
    // Start each fade where it stands, so changing your mind mid-switch never blinks. A view
    // that would not fit inside the card yet always starts from invisible.
    const startOut = before.current?.opacity[outgoing.dataset.pane!] ?? 1;
    const startIn = to <= from + 0.5 ? before.current?.opacity[incoming.dataset.pane!] ?? 0 : 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const quick = ADMIN_DURATION_MS.quick, base = ADMIN_DURATION_MS.base;
    // The leaving view fades out, then its hidden style (opacity 0, inert) takes over.
    const fadeOut = (duration: number, easing: string) => outgoing.animate(
      [{ opacity: startOut }, { opacity: 0 }], { duration, easing });
    const fadeIn = (delay: number, duration: number, easing: string) =>
      incoming.animate([{ opacity: startIn }, { opacity: 1 }], { delay, duration, easing, fill: "backwards" });
    const glide = (delay: number, duration: number, keyframes: Keyframe[], easing = EASE.inOut) =>
      root.animate(keyframes, { delay, duration, easing, fill: "backwards" });
    const height = (h: number) => ({ height: h + "px" });

    let set: Animation[];
    if (reduced) {
      // One quick crossfade; the height holds, then changes at the midpoint while nothing shows.
      const half = quick / 2;
      set = [fadeOut(half, "linear"), glide(0, half, [height(from), height(from)], "linear"), fadeIn(half, half, "linear")];
    } else if (Math.abs(to - from) < 1) {
      set = [fadeOut(base, EASE.out), fadeIn(0, base, EASE.out)];
    } else if (to > from) {
      // Growing: the short view fits as the card grows; the tall one appears once there is room.
      set = [glide(0, base, [height(from), height(to)]), fadeOut(base, EASE.in), fadeIn(base, quick, EASE.out)];
    } else {
      // Shrinking: the tall view leaves first (if it still shows); the short one fits as the card shrinks.
      const wait = startOut > 0.01 ? quick : 0;
      set = [fadeOut(wait || 1, EASE.in), glide(wait, base, [height(from), height(to)]), fadeIn(wait, base, EASE.out)];
    }
    // Only invisible content can ever fall outside the moving edge; keep it from adding scroll.
    root.style.overflow = "clip";
    running.current = set;
    Promise.allSettled(set.map(animation => animation.finished)).then(() => {
      if (running.current === set) root.style.overflow = "";
    });
    return () => set.forEach(animation => animation.cancel());
  }, [tab]);

  // Keep ?products= in step with the open tab, without a reload; after a filter or range
  // change re-renders the page, put it back if the new address dropped it.
  useEffect(() => {
    const url = new URL(window.location.href);
    const want = tab === "opportunities" ? tab : null;
    if (url.searchParams.get("products") === want) return;
    if (want) url.searchParams.set("products", want); else url.searchParams.delete("products");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }, [tab, search]);

  const pane = (value: ProductTab, children: ReactNode) =>
    <div className={css.pane} data-active={tab === value} data-pane={value} inert={tab !== value}>{children}</div>;
  return <div className={css.tabs}>
    <Segment label={label} size="sm" value={tab} onChange={choose}
      items={[{ value: "rankings", label: labels.rankings }, { value: "opportunities", label: labels.opportunities, count }]}/>
    <div ref={panes} className={css.panes}>
      {pane("rankings", rankings)}
      {pane("opportunities", opportunities)}
    </div>
  </div>;
}
