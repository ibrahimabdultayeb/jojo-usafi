"use client";

// Adapted from React Bits MagicBento (see THIRD_PARTY_NOTICES.md).
import type { ReactNode, PointerEvent } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";

const falloff = [1, 0.973, 0.837, 0.593, 0.317, 0.104, 0.009];
const stops = falloff.map((weight, i) => `rgb(106 174 255 / ${weight * 0.12}) ${i * 15}%`).join(", ");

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
  title: string; icon: IconName; children: ReactNode; full?: boolean;
}) {
  return <section onPointerMove={spotlight}
    className={`admin-card group relative p-5 focus-within:border-blue-400 hover:border-blue-400/70 ${full ? "col-span-full" : ""}`}>
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden rounded-[inherit] motion-safe:group-hover:block"
      style={{ background: `radial-gradient(300px circle at var(--mb-x,-999px) var(--mb-y,-999px), ${stops}, transparent)` }} />
    <h2 className="mb-4 flex items-center gap-3 text-base font-bold">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-blue-400/15 text-blue-300 [&>svg]:size-5"><Icon name={icon}/></span>
      {title}
    </h2>
    {children}
  </section>;
}
