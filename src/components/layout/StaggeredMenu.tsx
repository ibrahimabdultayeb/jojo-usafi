"use client";

import { categoryLabel } from "@/lib/catalogue/category-labels";
import { gsap } from "gsap";
import { useLayoutEffect, useRef } from "react";
import { useShowroomMotion } from "./ShowroomMotion";
import { orderCategories } from "@/lib/catalogue/category-order";
import { hasKitchenCollection } from "@/lib/catalogue/collections";
import { showroomCopy } from "@/components/home/showroom-copy";
import Link from "@/components/ui/LoadingLink";
import { SlideOver } from "@/components/ui/SlideOver";
import { Icon } from "@/components/ui/Icon";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Logo } from "@/components/layout/Logo";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import { useLocale } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n";
import { useWhatsAppLink } from "@/lib/ContactContext";


interface StaggeredMenuProps {
  categoryOrder: readonly string[] | null;
  open: boolean;
  onClose: () => void;
}

/** Floating layer: `z-60` — a modal surface, above the header and the dock. */
export function StaggeredMenu({ open, onClose, categoryOrder }: StaggeredMenuProps) {
  const { locale, t, path } = useLocale();
  const helpHref = useWhatsAppLink(t.support.orderHelpMessage);

  const { categories, brands, products } = useCatalogue();
  const links = categories
    .filter(c => c.slug !== "vehicle-care" || products.some(p => p.categoryId === c.id))
    .map(c => ({ key: c.slug, label: categoryLabel(c, locale), query: "category=" + c.slug }));
  if (hasKitchenCollection({ products, brands })) {
    links.push({ key: "kitchen", label: showroomCopy(locale).categories[1][0], query: "need=kitchen" });
  }

  // React Bits StaggeredMenu, scoped to SlideOver so the native dialog owns dismissal.
  const panel = useRef<HTMLDivElement>(null);
  const { reduced, systemReduced } = useShowroomMotion();
  useLayoutEffect(() => {
    if (!open || reduced || systemReduced || !panel.current) return;
    const context = gsap.context(() => {
      gsap.timeline({ defaults: { ease: "power4.out" } })
        .from(".sm-layer", { xPercent: 100, duration: 0.32, stagger: 0.055 })
        .from(".sm-panel", { xPercent: 100, duration: 0.38 }, 0.11)
        .from(".sm-panel-itemLabel", { yPercent: 140, rotate: 10, duration: 0.38, stagger: 0.045 }, 0.17)
        .from(".sm-categories", { y: 16, opacity: 0, duration: 0.25 }, 0.32);
    }, panel);
    return () => context.revert();
  }, [open, reduced, systemReduced]);

  const nav = [
    { label: t.nav.home, href: "/" },
    { label: t.nav.shop, href: "/shop" },
    { label: t.nav.track, href: "/track-order" },
    { label: t.nav.contact, href: "/contact" },
  ];

  return (
    <SlideOver open={open} onClose={onClose} label={t.header.menuTitle} closeLabel={t.header.closeMenu} narrow>
      <div ref={panel} className="relative flex h-full flex-col overflow-hidden bg-slate-900">
        <div aria-hidden className="sm-layer absolute inset-0 bg-brand-600" />
        <div aria-hidden className="sm-layer absolute inset-0 bg-[#78c030]" />
        <div className="sm-panel relative flex h-full flex-col bg-white">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-100 px-4 sm:h-16">
          <Logo compact />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.header.closeMenu}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition-colors hover:bg-slate-200"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto overscroll-contain px-4 py-5" aria-label={t.a11y.mainNav}>
          <ul className="space-y-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={path(item.href)}
                  onClick={onClose}
                  className="flex min-h-14 items-center justify-between rounded-2xl px-4 font-display text-lg font-bold text-slate-900 transition-colors hover:bg-slate-50"
                >
                  <span className="overflow-hidden"><span className="sm-panel-itemLabel block">{item.label}</span></span>
                  <Icon name="chevronRight" className="h-5 w-5 text-slate-300" />
                </Link>
              </li>
            ))}
          </ul>

          <p className="mt-7 mb-3 px-4 text-[11px] font-black tracking-widest text-slate-400 uppercase">
            {t.header.shopByCategory}
          </p>
          <ul className="sm-categories space-y-1">
            {orderCategories(links, link => link.key, categoryOrder).map(item => (
              <li key={item.key}>
                <Link href={path("/shop") + "?" + item.query} onClick={onClose}
                  className="flex min-h-12 items-center gap-3 rounded-xl px-4 font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-700">
                  <span aria-hidden className="size-2 rounded-full bg-[#78c030]" />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-7 flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3">
            <span className="text-[11px] font-black tracking-widest text-slate-400 uppercase">
              {t.language.current}
            </span>
            <LanguageSwitcher className="inline-flex bg-white" />
          </div>
        </nav>

        <div className="shrink-0 border-t border-slate-100 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {helpHref && <a
            href={helpHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-14 items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 font-display text-base font-bold text-white transition-colors hover:brightness-95"
          >
            <WhatsAppIcon className="h-5 w-5" />
            {t.header.chatWithSupport}
          </a>}
          <p className="mt-3 text-center text-xs font-medium text-slate-500">
            {fill(t.footer.delivering, { area: t.serviceArea })}
          </p>
        </div>
        </div>
      </div>
    </SlideOver>
  );
}
