"use client";

// Adapted from React Bits MagicBento (see THIRD_PARTY_NOTICES.md).
import type { ReactNode, PointerEvent } from "react";
import { AdminIcon, type AdminIconName } from "@/components/admin/kit/AdminIcon";

const falloff = [1, 0.973, 0.837, 0.593, 0.317, 0.104, 0.009];
// The glow is the theme's tint token (Jojo blue on the light admin), faded along the falloff.
const stops = falloff.map((weight, i) => `color-mix(in srgb, var(--admin-glow-tint) ${Math.round(weight * 100)}%, transparent) ${i * 15}%`).join(", ");

function spotlight({ currentTarget: card, clientX, clientY }: PointerEvent<HTMLElement>) {
  if (!window.matchMedia("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)").matches) return;
  const rect = card.getBoundingClientRect();
  card.style.setProperty("--mb-x", `${clientX - rect.left}px`);
  card.style.setProperty("--mb-y", `${clientY - rect.top}px`);
}

export function MagicBento({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

export function Tile({ title, icon, children, full }: {
  title: string; icon: AdminIconName; children: ReactNode; full?: boolean;
}) {
  return <section onPointerMove={spotlight}
    className={`admin-card group relative p-5 admin-tile ${full ? "col-span-full" : ""}`}>
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden rounded-[inherit] motion-safe:group-hover:block"
      style={{ background: `radial-gradient(300px circle at var(--mb-x,-999px) var(--mb-y,-999px), ${stops}, transparent)` }} />
    <h2 className="mb-4 flex items-center gap-3 text-sm font-semibold">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-700 [&>svg]:size-5"><AdminIcon name={icon} /></span>
      {title}
    </h2>
    {children}
  </section>;
}
