"use client";

import { AnimatedList } from "@/components/ui/AnimatedList";
import Link from "@/components/ui/LoadingLink";
import { Badge } from "@/components/admin/ui";
import { AdminIcon, type AdminIconName } from "@/components/admin/kit/AdminIcon";
import "@/components/admin/settings/settings-motion.css";
import { useAdminCopy } from "@/components/admin/AdminLocale";

export type MoreTile = { href: string; label: string; hint: string; icon: AdminIconName; soon?: boolean };

export function MoreTiles({ items, hidden }: { items: MoreTile[]; hidden: boolean }) {
  const soonLabel = useAdminCopy().admin.more.comingSoon;
  return (
    <AnimatedList as="ul" className={`admin-card mb-5 divide-y divide-slate-100 ${hidden ? "hidden" : ""}`}>
      {items.map((item) => (
        <li key={item.href}><Link
          href={item.href}
          className="g2-tile flex min-h-16 items-center gap-3 p-4 transition-colors hover:bg-slate-50"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <AdminIcon name={item.icon} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-slate-900">{item.label}</span>
              {item.soon && <Badge tone="neutral">{soonLabel}</Badge>}
            </span>
            <span className="block text-xs font-normal text-slate-500">{item.hint}</span>
          </span>
          <AdminIcon name="chevronRight" className="shrink-0 text-slate-300" size={16} />
        </Link></li>
      ))}
    </AnimatedList>
  );
}
