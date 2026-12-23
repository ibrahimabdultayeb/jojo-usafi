"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { useLocale } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n";
import { usePanelHistory } from "@/lib/a11y/panel-history";
import { useMobileNavigation } from "@/components/layout/useMobileNavigation";
import { loadDrawerReveal } from "@/components/ui/drawer-intent";
import { SlideOver } from "@/components/ui/SlideOver";
import { Icon } from "@/components/ui/Icon";
import { SectionLoader } from "@/components/ui/Loader";
import "./cart-drawer.css";

type Contents = typeof import("./CartContents").default;
let cached: Contents | undefined;
let loading: Promise<Contents> | undefined;
function loadContents() {
  return loading ??= import("./CartContents").then(module => cached = module.default).catch(error => {
    loading = undefined;
    throw error;
  });
}

export function CartDrawer() {
  const { isOpen, openCart, closeCart, count, hydrated, items } = useCart();
  const { t, path } = useLocale();
  const mobile = useMobileNavigation();
  const [Contents, setContents] = useState<Contents | undefined>(() => cached);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    setFailed(false);
    void loadContents().then(component => setContents(() => component), () => setFailed(true));
  }, []);
  usePanelHistory("cart", isOpen, open => open ? openCart() : closeCart());

  // Once a restored list extends past the stagger limit, prepare both modules
  // together. Mount its rows with the dialog, before the panel starts moving.
  // Slow or failed downloads still use the normal shell and retry path.
  const largeCart = hydrated && items.length > 6;
  useEffect(() => {
    if (!largeCart || Contents || isOpen || failed) return;
    void loadDrawerReveal().catch(() => {});
    load();
  }, [largeCart, Contents, isOpen, failed, load]);

  useEffect(() => {
    function intent(event: Event) {
      if (!(event.target instanceof Element)) return;
      const opener = event.target.closest('[data-qa-anchor="menu"], [data-qa-anchor="cart"]');
      if (!opener) return;
      void loadDrawerReveal().catch(() => {});
      if (opener.getAttribute("data-qa-anchor") === "cart" && !Contents) load();
    }
    if (Contents) return;
    document.addEventListener("pointerdown", intent, true);
    document.addEventListener("pointerover", intent, true);
    document.addEventListener("focusin", intent);
    return () => {
      document.removeEventListener("pointerdown", intent, true);
      document.removeEventListener("pointerover", intent, true);
      document.removeEventListener("focusin", intent);
    };
  }, [Contents, load]);

  useLayoutEffect(() => { if (isOpen && !Contents) load(); }, [isOpen, Contents, load]);

  return <SlideOver open={isOpen} onClose={closeCart} label={t.cart.title} closeLabel={t.cart.closeCart}>
        <div data-drawer-item className="cart-drawer-header flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-4 sm:px-5">
          <h2 className="font-display text-lg font-bold text-slate-900">
            {t.cart.title} {count > 0 && <span className="text-slate-600">
              {mobile ? fill(count === 1 ? t.cart.itemsOne : t.cart.itemsMany, { count }) : `(${count})`}
            </span>}
          </h2>
          <button
            type="button"
            onClick={closeCart}
            aria-label={t.cart.closeCart}
            className="drawer-close rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 flex min-h-11 items-center gap-2 font-bold text-slate-900 hover:text-brand-700 focus-visible:text-brand-700"
          >
            {!mobile && t.header.closeDrawer}
            <Icon name="close" className="size-6" />
          </button>
        </div>

    {Contents ? <Contents closeCart={closeCart} mobile={mobile} /> : failed ? (
      <div className="p-5" role="alert">
        <p>{t.recovery.body}</p>
        <button className="shop-btn" onClick={load}>{t.recovery.retry}</button>
        <Link href={path("/cart")} onClick={closeCart}>{t.cart.viewFullCart}</Link>
      </div>
    ) : <div data-loading-cart><SectionLoader label={t.common.loading} /></div>}
  </SlideOver>;
}
