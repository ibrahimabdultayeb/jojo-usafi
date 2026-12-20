"use client";

import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import Link from "@/components/ui/LoadingLink";
import { Badge } from "@/components/admin/ui";
import { AdminIcon, type AdminIconName } from "@/components/admin/kit/AdminIcon";
import { ADMIN_DURATION_MS, ADMIN_EASE, ADMIN_SHIFT_PX, ADMIN_STAGGER_MS } from "@/components/admin/motion/tokens";
import "@/components/admin/settings/settings-motion.css";
import { useAdminCopy } from "@/components/admin/AdminLocale";

export type MoreTile = { href: string; label: string; hint: string; icon: AdminIconName; soon?: boolean };

const SEEN = "jojo.admin.more.entered";
const CAP = 6;
const noop = () => () => {};

/**
 * The More hub's list. Same markup as before (an admin card of links); the tiles
 * rise in with a short, capped stagger the first time the hub is opened in a
 * session, then never again — staff open it many times a day.
 *
 * Skipped on the hydration of a full page load: those tiles are already on
 * screen, and animating them from transparent would make them blink.
 */
export function MoreTiles({ items, hidden }: { items: MoreTile[]; hidden: boolean }) {
  const soonLabel = useAdminCopy().admin.more.comingSoon;
  const list = useRef<HTMLDivElement>(null);
  // true only while hydrating server HTML; false when React renders this on the client.
  const hydrating = useSyncExternalStore(noop, () => false, () => true);
  const fromServer = useRef(hydrating);

  useLayoutEffect(() => {
    const root = list.current;
    if (!root || fromServer.current || !root.animate) return;
    try {
      if (sessionStorage.getItem(SEEN) === "1") return;
      sessionStorage.setItem(SEEN, "1");
    } catch { /* Storage blocked: animate this once anyway. */ }
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ease = `cubic-bezier(${ADMIN_EASE.out.join(",")})`;
    const running = Array.from(root.children).map((tile, index) => tile.animate(
      reduce ? [{ opacity: 0 }, { opacity: 1 }]
        : [{ opacity: 0, transform: `translateY(${ADMIN_SHIFT_PX}px)` }, { opacity: 1, transform: "none" }],
      { duration: reduce ? ADMIN_DURATION_MS.quick : ADMIN_DURATION_MS.base,
        delay: reduce ? 0 : Math.min(index, CAP) * ADMIN_STAGGER_MS, easing: ease, fill: "backwards" }));
    return () => running.forEach(animation => animation.cancel());
  }, []);

  // Card's markup, with a ref for the entrance: `admin-card` + the original classes.
  return (
    <div ref={list} className={`admin-card mb-5 divide-y divide-slate-100 ${hidden ? "hidden" : ""}`}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="g2-tile flex min-h-16 items-center gap-3 p-4 transition-colors hover:bg-slate-50"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <AdminIcon name={item.icon} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-slate-900">{item.label}</span>
              {item.soon && <Badge tone="neutral">{soonLabel}</Badge>}
            </span>
            <span className="block text-xs font-medium text-slate-500">{item.hint}</span>
          </span>
          <AdminIcon name="chevronRight" className="shrink-0 text-slate-300" size={16} />
        </Link>
      ))}
    </div>
  );
}
