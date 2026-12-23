"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "@/components/ui/LoadingLink";
import { Icon } from "@/components/ui/Icon";
import { useCart } from "@/lib/cart";
import { useLocale } from "@/lib/i18n/client";
import { stripLocale } from "@/lib/i18n/config";
import { claimBottomBar } from "./bottom-bar";

export function MobileDock({ onMenu }: { onMenu: (button: HTMLButtonElement) => void }) {
  const opener = useRef<HTMLButtonElement | null>(null);
  const { count, openCart } = useCart();
  const { t, path } = useLocale();
  const here = stripLocale(usePathname());
  const eligible = !here.startsWith("/checkout");

  useEffect(() => {
    const root = document.documentElement;
    const phone = matchMedia("(width < 600px)");
    let release: (() => void) | undefined;
    const mobile = matchMedia("(max-width: 1023.98px)");
    let frame = 0;
    let restoring = false;
    // Native dialog focus restoration runs while the dock is still hidden.
    // Wait for both the cover and the on-screen keyboard to disappear.
    function returnFocus() {
      const button = opener.current;
      if (!button || root.hasAttribute("data-bottom-bar-covered")) return;
      if (visualViewport && innerHeight - visualViewport.height > 120) return;
      if (!button.isConnected || !button.getClientRects().length) return;
      restoring = false;
      opener.current = null;
      button.focus({ preventScroll: true });
    }
    function syncCover() {
      const covered = mobile.matches && !!document.querySelector(
        'dialog[open], [role="dialog"][aria-modal="true"], .showroom-header-search[data-open]'
      );
      const wasCovered = root.hasAttribute("data-bottom-bar-covered");
      root.toggleAttribute("data-bottom-bar-covered", covered);
      if (wasCovered && !covered && opener.current) {
        restoring = true;
        sync();
      }
    }
    function sync() {
      const typing = document.activeElement?.matches("input, textarea, [contenteditable=true]");
      const keyboard = visualViewport && innerHeight - visualViewport.height > 120;
      if (eligible && phone.matches && !typing && !keyboard) {
        release ??= claimBottomBar("dock", 60);
        if (restoring) {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(returnFocus);
        }
      } else {
        release?.();
        release = undefined;
      }
    }
    const observer = new MutationObserver(syncCover);
    function observe() {
      observer.disconnect();
      if (mobile.matches) observer.observe(document.body, {
        subtree: true, childList: true, attributes: true, attributeFilter: ["open", "data-open"],
      });
      syncCover();
      sync();
    }
    observe();
    mobile.addEventListener("change", observe);
    phone.addEventListener("change", sync);
    document.addEventListener("focusin", sync);
    document.addEventListener("focusout", sync);
    visualViewport?.addEventListener("resize", sync);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      opener.current = null;
      mobile.removeEventListener("change", observe);
      phone.removeEventListener("change", sync);
      document.removeEventListener("focusin", sync);
      document.removeEventListener("focusout", sync);
      visualViewport?.removeEventListener("resize", sync);
      root.removeAttribute("data-bottom-bar-covered");
      release?.();
    };
  }, [eligible, here]);

  if (!eligible) return null;
  return (
    <nav data-qa="mobile-dock" aria-label={t.a11y.mainNav} className="fixed inset-x-0 bottom-0 z-50 hidden bg-white shadow-[0_-4px_20px_rgb(15_23_42/0.09)]">
      <Link href={path("/")} aria-current={here === "/" ? "page" : undefined}>
        <Icon name="house" className="size-5" />{t.nav.home}
      </Link>
      <Link href={path("/shop")} aria-current={here === "/shop" || here.startsWith("/product/") ? "page" : undefined}>
        <Icon name="store" className="size-5" />{t.mobileNav.shop}
      </Link>
      <button type="button" data-qa-anchor="cart" aria-haspopup="dialog"
        onClick={event => { opener.current = event.currentTarget; openCart(); }}>
        <Icon name="cart" className="size-5" />{t.mobileNav.cart}
        {count > 0 && <span className="cart-count-feedback" key={count}>{count}</span>}
      </button>
      <Link href={path("/contact")} aria-current={here === "/contact" ? "page" : undefined}>
        <Icon name="message" className="size-5" />{t.mobileNav.help}
      </Link>
      <button type="button" data-qa-anchor="menu" aria-haspopup="dialog"
        onClick={event => { opener.current = event.currentTarget; onMenu(event.currentTarget); }}>
        <Icon name="menu" className="size-5" />{t.header.menuTitle}
      </button>
    </nav>
  );
}
