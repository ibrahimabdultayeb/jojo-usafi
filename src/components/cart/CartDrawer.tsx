"use client";

import { usePanelHistory } from "@/lib/a11y/panel-history";
import "./cart-drawer.css";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/catalogue/types";

import Link from "@/components/ui/LoadingLink";
import { useMobileNavigation } from "@/components/layout/useMobileNavigation";
import { QuickProduct } from "@/components/layout/QuickProduct";
import { SlideOver } from "@/components/ui/SlideOver";
import { Icon } from "@/components/ui/Icon";
import { ProductPhoto } from "@/components/product/ProductPhoto";
import { useCart } from "@/lib/cart";
import { fullProductNameWith, productName } from "@/lib/catalogue/format";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import { formatPrice } from "@/lib/format";
import { fill } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { cartQuantityLimit } from "@/lib/cart-lines";

/** Floating layer: `z-60` — a modal surface, above the header and the dock. */
export function CartDrawer() {
  const { isOpen, openCart, closeCart: close, items, count, subtotal, add, setQuantity, remove } = useCart();
  const { t, path } = useLocale();
  const { brandsById, products } = useCatalogue();
  const mobile = useMobileNavigation();
  const families = new Set(items.map(item => item.product.familyId));
  const suggestions: Product[] = [];
  // SlideOver keeps the cart mounted through its exit. Keep the same rows
  // throughout so closing never empties or shifts the visible list.
  if (mobile && items.length && items.length <= 2) {
    for (const product of products) {
      if (!product.bestSeller || !cartQuantityLimit(product) || families.has(product.familyId) ||
        !items.some(item => item.product.categoryId === product.categoryId)) continue;
      suggestions.push(product);
      families.add(product.familyId);
      if (suggestions.length === 2) break;
    }
  }
  const [announcement, setAnnouncement] = useState({ text: "", revision: 0 });
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const query = matchMedia("(2px <= width < 640px) and (height <= 700px), (640px <= width < 1024px) and (height <= 500px)");
    const update = () => setCompact(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const list = useRef<HTMLUListElement>(null);
  const [overflow, setOverflow] = useState<"none" | "more" | "end">("none");
  useEffect(() => {
    const el = list.current;
    if (!mobile || !isOpen || !el) return;
    function measure() {
      if (!el) return;
      const remaining = el.scrollHeight - el.clientHeight;
      setOverflow(remaining <= 1 ? "none" : remaining - el.scrollTop > 1 ? "more" : "end");
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const row of el.children) observer.observe(row);
    el.addEventListener("scroll", measure);
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [mobile, isOpen, items.length, suggestions.length]);

  usePanelHistory("cart", isOpen, open => open ? openCart() : closeCart());
  function closeCart() {
    setAnnouncement(current => ({ text: "", revision: current.revision + 1 }));
    close();
  }
  function change(product: Product, next: number, update: () => void) {
    update();
    setAnnouncement(current => ({
      text: fill(t.product.quantityStatus, { name: fullProductNameWith(product, brandsById.get(product.brandId)), count: next }),
      revision: current.revision + 1,
    }));
  }

  const collapsible = compact && items.length === 2 && suggestions.length > 0;
  const suggestionRows = suggestions.map(product => <QuickProduct key={product.sku} product={product}
    visit={closeCart} added={() => setAnnouncement(current => ({
      text: fill(t.product.quantityStatus, { name: productName(product), count: 1 }),
      revision: current.revision + 1,
    }))} />);

  return (
    <SlideOver open={isOpen} onClose={closeCart} label={t.cart.title} closeLabel={t.cart.closeCart}>
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true"><span key={announcement.revision}>{announcement.text}</span></span>
        <div data-drawer-item className="cart-drawer-header flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-4 sm:px-5">
          <h2 className="font-display text-lg font-bold text-slate-900">
            {t.cart.title} {count > 0 && <span className="text-slate-600">({count})</span>}
          </h2>
          <button
            type="button"
            onClick={closeCart}
            aria-label={t.cart.closeCart}
            className="drawer-close rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 flex min-h-11 items-center gap-2 font-bold text-slate-900 hover:text-brand-700 focus-visible:text-brand-700"
          >
            {t.header.closeDrawer}
            <Icon name="close" className="size-6" />
          </button>
        </div>

        {items.length === 0 ? (
          <div data-drawer-item className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Icon name="cart" className="h-8 w-8" />
            </span>
            <div>
              <p className="font-display text-lg font-bold text-slate-900">{t.cart.emptyTitle}</p>
              <p className="mt-1 text-sm font-medium text-slate-500">{t.cart.emptyBody}</p>
            </div>
            <Link
              href={path("/shop")}
              onClick={closeCart}
              className="storefront-action mt-2 flex min-h-12 items-center rounded-full bg-slate-900 px-6 font-display text-sm font-bold text-white transition-colors hover:bg-brand-600"
            >
              {t.cart.startShopping}
            </Link>
          </div>
        ) : (
          <div className="cart-drawer-items min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5 max-lg:flex max-lg:flex-col">
            <ul ref={list} className="divide-y divide-slate-100 max-lg:min-h-0 max-lg:flex-1 max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:pb-3">
              {items.map(({ product, quantity, lineTotal }) => {
                const name = productName(product);
                return (
                  <li key={product.sku} data-drawer-item className="relative grid grid-cols-[4rem_minmax(0,1fr)] gap-3 py-4">
                    <Link
                      href={path(`/product/${product.slug}`)}
                      onClick={closeCart}
                      className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-slate-100 bg-white"
                    >
                      <ProductPhoto
                        product={product}
                        alt={fill(t.product.photoAlt, { name, size: product.packSize })}
                        size="thumb"
                      />
                    </Link>

                    <div className="relative flex min-w-0 flex-col pr-10 max-lg:pr-12">
                      <p className="text-[10px] font-black tracking-widest text-brand-700 uppercase">
                        {brandsById.get(product.brandId)?.name}
                      </p>
                      <Link
                        href={path(`/product/${product.slug}`)}
                        onClick={closeCart}
                        className="inline-flex min-h-11 items-center break-words font-display text-sm font-bold text-slate-900 hover:text-brand-700"
                      >
                        {name}
                      </Link>
                      <p className="text-xs font-semibold text-slate-500">{product.packSize}</p>

                    </div>
                    <div className="col-span-2 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-12 shrink-0 items-center overflow-hidden rounded-full border border-slate-200 bg-slate-50">
                          <button
                            type="button"
                            onClick={() => change(product, quantity - 1, () => setQuantity(product.sku, quantity - 1))}
                            aria-label={fill(t.product.reduceAria, { name })}
                            className="instant-action flex h-full w-11 items-center justify-center text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Icon name={quantity === 1 ? "trash" : "minus"} className="h-3.5 w-3.5" />
                          </button>
                          <span key={quantity} className="cart-count-feedback w-8 text-center text-sm font-black text-slate-900">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => change(product, Math.min(quantity + 1, cartQuantityLimit(product)), () => add(product.sku))}
                            disabled={quantity >= cartQuantityLimit(product)}
                            aria-label={fill(t.product.increaseAria, { name })}
                            className="instant-action flex h-full w-11 items-center justify-center text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Icon name="plus" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <span className="text-base font-black whitespace-nowrap text-slate-900">
                        {formatPrice(lineTotal)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => change(product, 0, () => remove(product.sku))}
                      aria-label={fill(t.product.removeAria, { name })}
                      className="instant-action absolute right-0 top-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-600 max-lg:bg-slate-100 max-lg:text-slate-800 max-lg:ring-1 max-lg:ring-slate-300 max-lg:hover:bg-slate-200 max-lg:hover:text-slate-900"
                    >
                      <Icon name="close" className="h-4 w-4 max-lg:size-5" />
                    </button>
                  </li>
                );
              })}
              {suggestions.length > 0 && <li data-drawer-item className="lg:hidden">
                {collapsible ? (
                  <details onToggle={event => {
                    const el = list.current;
                    if (el && event.currentTarget.open) el.scrollTop = el.scrollHeight;
                  }}>
                    <summary tabIndex={0} className="min-h-11 cursor-pointer py-2.5 font-display text-base font-bold text-brand-700">
                      {t.mobileNav.also} ({suggestions.length})
                    </summary>
                    {suggestionRows}
                  </details>
                ) : (
                  <>
                    <h3 className="mb-1 font-display text-base font-bold">{t.mobileNav.also}</h3>
                    {suggestionRows}
                  </>
                )}
              </li>}
            </ul>
            {/* Reserve the cue before expanding so scrolling uses the final list height. */}
            {mobile && (collapsible || overflow !== "none") && (
              <span aria-hidden className="flex h-5 shrink-0 items-center justify-center gap-2 text-brand-700 lg:hidden">
                {overflow === "more" && <>
                  <span className="h-px w-10 bg-brand-300" />
                  <Icon name="chevronDown" className="size-5" />
                  <span className="h-px w-10 bg-brand-300" />
                </>}
              </span>
            )}
          </div>
        )}

        {items.length > 0 && (
          <div data-drawer-item className="cart-drawer-summary shrink-0 space-y-3 border-t border-slate-100 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5">
            <div className="flex items-baseline justify-between">
              <span className="font-display text-base font-bold text-slate-900">
                {t.cart.subtotal}
              </span>
              <span className="font-display text-xl font-black text-slate-900">
                {formatPrice(subtotal)}
              </span>
            </div>
            <p className="flex items-start gap-2 rounded-2xl bg-slate-50 p-3 text-xs leading-relaxed font-semibold text-slate-500">
              <Icon name="truck" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              <span className="delivery-full">{t.cart.deliveryNote}</span>
              <span className="delivery-short hidden text-slate-700">{t.cart.deliveryShort}</span>
            </p>
            <Link
              href={path("/checkout")}
              onClick={closeCart}
              className="storefront-action flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-6 font-display text-base font-bold text-white shadow-lg transition-colors hover:bg-brand-600"
            >
              {t.cart.checkout}
              <Icon name="arrowRight" className="h-5 w-5" />
            </Link>
            <Link
              href={path("/cart")}
              onClick={closeCart}
              className="flex min-h-12 w-full items-center justify-center rounded-full text-sm font-bold text-slate-600 transition-colors hover:text-slate-900"
            >
              {t.cart.viewFullCart}
            </Link>
            <p className="text-center text-[11px] font-semibold text-slate-600">
              {fill(t.cart.payOnDelivery, { area: t.serviceArea })}
            </p>
          </div>
        )}
    </SlideOver>
  );
}
