"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "@/components/ui/LoadingLink";
import { Icon } from "@/components/ui/Icon";
import { useCart } from "@/lib/cart";
import { useLocale } from "@/lib/i18n/client";
import { stripLocale } from "@/lib/i18n/config";
import { useWhatsAppLink } from "@/lib/ContactContext";
import { BOTTOM_BAR_ATTR, claimBottomBar, currentBottomBar } from "./bottom-bar";

export function MobileDock({ onSearch }: { onSearch: (button: HTMLButtonElement) => void }) {
  const { count, openCart } = useCart();
  const { t, path } = useLocale();
  const help = useWhatsAppLink(t.support.message);
  const here = stripLocale(usePathname());
  const eligible = here !== "/cart" && !here.startsWith("/checkout");

  useEffect(() => {
    const root = document.documentElement;
    const phone = matchMedia("(max-width: 767.98px)");
    let release: (() => void) | undefined;
    // A page bar can mount first, or restore a previous dock after a route change.
    function sync() {
      const owner = currentBottomBar();
      if (owner && owner !== "dock") return;
      if (eligible && phone.matches) {
        if (!owner) release = claimBottomBar("dock", 56);
      } else if (owner === "dock") {
        (release ?? claimBottomBar("dock", 56))();
        release = undefined;
      }
    }
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: [BOTTOM_BAR_ATTR] });
    phone.addEventListener("change", sync);
    sync();

    let last = scrollY;
    function scroll() {
      const y = Math.max(0, scrollY);
      if (Math.abs(y - last) < 6 && y > 56) return;
      root.toggleAttribute("data-dock-away", phone.matches && y > 56 && y > last);
      last = y;
    }
    function keyboard() {
      root.toggleAttribute("data-dock-keyboard", !!visualViewport && innerHeight - visualViewport.height > 120);
    }
    keyboard();
    visualViewport?.addEventListener("resize", keyboard);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      observer.disconnect();
      phone.removeEventListener("change", sync);
      visualViewport?.removeEventListener("resize", keyboard);
      window.removeEventListener("scroll", scroll);
      root.removeAttribute("data-dock-away");
      root.removeAttribute("data-dock-keyboard");
      release?.();
    };
  }, [eligible, here]);

  if (!eligible) return null;
  return (
    <nav data-qa="mobile-dock" aria-label={t.a11y.mainNav} className="fixed inset-x-0 bottom-0 z-50 hidden bg-white shadow-[0_-4px_20px_rgb(15_23_42/0.09)]">
      <Link href={path("/")} aria-current={here === "/" ? "page" : undefined}>
        <Icon name="house" className="size-6" />{t.nav.home}
      </Link>
      <Link href={path("/shop")} aria-current={here === "/shop" || here.startsWith("/product/") ? "page" : undefined}>
        <Icon name="store" className="size-6" />{t.mobileNav.shop}
      </Link>
      <button type="button" onClick={event => onSearch(event.currentTarget)} aria-haspopup="dialog">
        <Icon name="search" className="size-6" />{t.mobileNav.search}
      </button>
      <button type="button" onClick={openCart} aria-haspopup="dialog">
        <Icon name="cart" className="size-6" />{t.mobileNav.cart}
        {count > 0 && <span className="absolute top-0 left-[55%] min-w-5 rounded-full bg-brand-700 px-1 text-white">{count}</span>}
      </button>
      <a href={help ?? path("/contact")} aria-current={!help && here === "/contact" ? "page" : undefined}>
        <Icon name="message" className="size-6" />{t.mobileNav.help}
      </a>
    </nav>
  );
}
