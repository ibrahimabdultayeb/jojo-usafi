"use client";

import { categoryLabel } from "@/lib/catalogue/category-labels";
import { AnimatedList } from "@/components/ui/AnimatedList";


import Link from "@/components/ui/LoadingLink";
import { SlideOver } from "@/components/ui/SlideOver";
import { Icon } from "@/components/ui/Icon";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Logo } from "@/components/layout/Logo";
import { useCategories } from "@/lib/catalogue/CatalogueContext";
import { useLocale } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n";
import { useWhatsAppLink } from "@/lib/ContactContext";
import { toneSet } from "@/lib/tones";

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
}

/** Floating layer: `z-60` — a modal surface, above the header and the dock. */
export function MobileMenu({ open, onClose }: MobileMenuProps) {
  const { locale, t, path } = useLocale();
  const helpHref = useWhatsAppLink(t.support.orderHelpMessage);

  const categories = useCategories();

  const nav = [
    { label: t.nav.home, href: "/" },
    { label: t.nav.shop, href: "/shop" },
    { label: t.nav.track, href: "/track-order" },
    { label: t.nav.contact, href: "/contact" },
  ];

  return (
    <SlideOver open={open} onClose={onClose} label={t.header.menuTitle} closeLabel={t.header.closeMenu} narrow>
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
          <AnimatedList as="ul" className="space-y-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={path(item.href)}
                  onClick={onClose}
                  className="flex min-h-14 items-center justify-between rounded-2xl px-4 font-display text-lg font-bold text-slate-900 transition-colors hover:bg-slate-50"
                >
                  {item.label}
                  <Icon name="chevronRight" className="h-5 w-5 text-slate-300" />
                </Link>
              </li>
            ))}
          </AnimatedList>

          <p className="mt-7 mb-3 px-4 text-[11px] font-black tracking-widest text-slate-400 uppercase">
            {t.header.shopByCategory}
          </p>
          <AnimatedList as="ul" className="space-y-1">
            {categories.map((category) => {
              const tone = toneSet(category.tone);
              return (
                <li key={category.id}>
                  <Link
                    href={`${path("/shop")}?category=${category.slug}`}
                    onClick={onClose}
                    className="flex min-h-14 items-center gap-3 rounded-2xl px-4 font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone.tile}`}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.8}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-5 w-5"
                        aria-hidden
                      >
                        <path d={category.icon} />
                      </svg>
                    </span>
                    {categoryLabel(category, locale)}
                  </Link>
                </li>
              );
            })}
          </AnimatedList>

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
    </SlideOver>
  );
}
