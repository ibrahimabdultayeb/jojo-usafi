"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowSwap } from "@/components/ui/ArrowSwap";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { categoryLabel } from "@/lib/catalogue/category-labels";
import { orderCategories } from "@/lib/catalogue/category-order";
import { hasKitchenCollection } from "@/lib/catalogue/collections";
import { showroomCopy } from "@/components/home/showroom-copy";
import Link from "@/components/ui/LoadingLink";
import { SlideOver } from "@/components/ui/SlideOver";
import { Icon } from "@/components/ui/Icon";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { Logo } from "./Logo";
import type { SiteLogo } from "@/lib/site-logo";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import { useLocale } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n";
import { localeName } from "@/lib/i18n/config";
import { NavCategories } from "./NavCategories";
import { useWhatsAppLink } from "@/lib/ContactContext";


interface StaggeredMenuProps {
  mobile: boolean;
  onSearch: () => void;
  onLanguage: () => void;
  categoryOrder: readonly string[] | null;
  logo?: SiteLogo | null;
  restoreLanguage?: boolean;
  open: boolean;
  onClose: () => void;
}

/** Floating layer: `z-60` — a modal surface, above the header and the dock. */
export function StaggeredMenu({ mobile, onSearch, onLanguage, open, onClose, categoryOrder, logo, restoreLanguage }: StaggeredMenuProps) {
  const { locale, t, path } = useLocale();
  // Phones/tablets: fade the bottom edge while more of the menu sits below it,
  // so short landscape screens show the category list continues.
  const scroller = useRef<HTMLElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const nav = scroller.current;
    if (!mobile || !open || !nav) return;
    const measure = () => setMore(nav.scrollHeight - nav.clientHeight - nav.scrollTop > 2);
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    for (const child of Array.from(nav.children)) observer.observe(child);
    nav.addEventListener("scroll", measure, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      nav.removeEventListener("scroll", measure);
    };
  }, [mobile, open]);
  const helpHref = useWhatsAppLink(t.support.orderHelpMessage);

  const { categories, brands, products } = useCatalogue();
  const links = categories
    .filter(c => c.slug !== "vehicle-care" || products.some(p => p.categoryId === c.id))
    .map(c => ({ key: c.slug, label: categoryLabel(c, locale), query: "category=" + c.slug }));
  if (hasKitchenCollection({ products, brands })) {
    links.push({ key: "kitchen", label: showroomCopy(locale).categories[1][0], query: "need=kitchen" });
  }

  const nav = [
    { label: t.nav.home, href: "/" },
    { label: t.nav.shop, href: "/shop" },
    { label: t.nav.track, href: "/track-order" },
    { label: t.nav.contact, href: "/contact" },
  ];

  return (
    <SlideOver restoreLanguage={restoreLanguage} open={open} onClose={onClose} label={t.header.menuTitle} closeLabel={t.header.closeMenu}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-6 pt-3 sm:px-8">
        <Logo compact logo={logo} onClick={onClose} />
        <button
          type="button"
          onClick={onClose}
          aria-label={t.header.closeMenu}
          className="drawer-close flex min-h-11 items-center gap-2 font-bold text-slate-900 hover:text-brand-700 focus-visible:text-brand-700"
        >
          {!mobile && t.header.closeDrawer}
          <Icon name="close" className="size-6" />
        </button>
      </div>

      <nav ref={scroller} data-more={(mobile && more) || undefined}
        style={mobile ? { scrollPaddingBottom: 40 } : undefined}
        className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-6 py-5 sm:px-8 data-more:[mask-image:linear-gradient(to_bottom,#000_calc(100%-32px),transparent)]" aria-label={t.a11y.mainNav}>
        {mobile ? <>
          <button data-drawer-item type="button" className="nav-search-trigger" aria-haspopup="dialog"
            onClick={() => { onClose(); onSearch(); }}>
            <Icon name="search" className="size-5" /><span>{t.header.searchPlaceholder}</span>
          </button>
          <NavCategories close={onClose} links={orderCategories(links, link => link.key, categoryOrder)
            .map(item => ({ ...item, href: path("/shop") + "?" + item.query }))} />
          <div className="nav-destinations">
            <Link data-drawer-item href={path("/shop")} onClick={onClose}>
              <Icon name="store" />{t.footer.allProducts}<Icon name="chevronRight" />
            </Link>
            <Link data-drawer-item href={path("/track-order")} onClick={onClose}>
              <Icon name="truck" />{t.nav.track}<Icon name="chevronRight" />
            </Link>
            <Link data-drawer-item href={path("/contact")} onClick={onClose}>
              <Icon name="message" />{t.footer.contactUs}<Icon name="chevronRight" />
            </Link>
            <button data-drawer-item data-choose-language type="button" aria-haspopup="dialog"
              onClick={() => { onClose(); onLanguage(); }}>
              <Icon name="globe" />{t.language.current}
              <span lang={locale}>{localeName[locale]}</span><Icon name="chevronRight" />
            </button>
          </div>
          <p data-drawer-item className="nav-note">{t.announcements[1]}</p>
        </> : <>
          <ul className="space-y-1">
            {nav.map((item, index) => (
              <li key={item.href}>
                <Link
                  href={path(item.href)}
                  onClick={onClose}
                  className="drawer-link flex min-h-12 items-center overflow-hidden font-display text-[clamp(1.65rem,9.6vw,2.75rem)] leading-[1.15] font-extrabold tracking-[-0.04em] [word-spacing:0.2em] text-slate-950 uppercase"
                >
                  <span data-drawer-item className="flex items-start gap-2">
                    {item.label}
                    <span aria-hidden className="mt-1 text-sm font-semibold tracking-normal text-brand-600">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-5 rounded-2xl bg-[#edf4ff] px-3 py-3 sm:px-4">
            <p data-drawer-item className="mb-1 px-1 text-[11px] font-black tracking-widest text-brand-700 uppercase">
              {t.header.shopByCategory}
            </p>
            <AnimatedList as="ul" stationary navigation fade="self" className="grid max-h-[36dvh] grid-cols-2 gap-x-1 sm:gap-x-3 overflow-x-hidden overflow-y-auto py-1">
              {orderCategories(links, link => link.key, categoryOrder).map(item => (
                <li key={item.key} className="min-w-0 [overflow-wrap:anywhere]">
                  <Link href={path("/shop") + "?" + item.query} onClick={onClose}
                    className="group rounded-lg px-1 focus-visible:-outline-offset-2 flex min-h-11 items-center gap-2 text-sm font-bold text-slate-800">
                    <ArrowSwap size={16} className="text-[#2b5fae]" />
                    <span className="underline-offset-4 group-hover:underline group-focus-visible:underline">{item.label}</span>
                  </Link>
                </li>
              ))}
            </AnimatedList>
          </div>

          <div data-drawer-item className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#234f94] px-4 py-3">
            <span className="text-[11px] font-black tracking-widest text-white uppercase">
              {t.language.current}
            </span>
            <LanguageSwitcher fromMenu className="inline-flex" />
          </div>
        </>}
      </nav>

      {!mobile && <div className="shrink-0 border-t border-slate-100 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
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
      </div>}
    </SlideOver>
  );
}
