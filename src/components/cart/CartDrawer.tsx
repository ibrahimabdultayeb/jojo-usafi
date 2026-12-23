"use client";

import { usePanelHistory } from "@/lib/a11y/panel-history";
import "./cart-drawer.css";
import { useState } from "react";
import type { Product } from "@/lib/catalogue/types";

import Link from "@/components/ui/LoadingLink";
import { useMobileNavigation } from "@/components/layout/useMobileNavigation";
import { NavPrice } from "@/components/layout/NavPrice";
import { SlideOver } from "@/components/ui/SlideOver";
import { Icon } from "@/components/ui/Icon";
import { ProductPhoto } from "@/components/product/ProductPhoto";
import { ShelfProgress } from "@/components/ui/ShelfProgress";
import { useCart } from "@/lib/cart";
import { fullProductNameWith, productName } from "@/lib/catalogue/format";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import { formatPrice } from "@/lib/format";
import { fill } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { cartQuantityLimit } from "@/lib/cart-lines";

/** Floating layer: `z-60` — a modal surface, above the header and the dock. */
export function CartDrawer() {
  const { isOpen, openCart, closeCart: close, items, count, subtotal, hydrated, status, retry, add, setQuantity, remove } = useCart();
  const { t, path } = useLocale();
  const { brandsById } = useCatalogue();
  const mobile = useMobileNavigation();
  const [announcement, setAnnouncement] = useState({ text: "", revision: 0 });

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

  return (
    <SlideOver open={isOpen} onClose={closeCart} label={t.cart.title} closeLabel={t.cart.closeCart}>
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true"><span key={announcement.revision}>{announcement.text}</span></span>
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

        {!hydrated ? (
          <div data-drawer-item className="flex flex-1 flex-col justify-center">
            <ShelfProgress status={status} retry={retry} label={t.cart.loading} />
          </div>
        ) : items.length === 0 ? (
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
          <div className="cart-drawer-items min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5">
            <ul className="divide-y divide-slate-100">
              {items.map(({ product, quantity, lineTotal }) => {
                const brand = brandsById.get(product.brandId);
                const name = mobile ? fullProductNameWith(product, brand) : productName(product);
                return (
                  <li key={product.sku} data-drawer-item className="relative grid grid-cols-[4rem_minmax(0,1fr)] gap-3 py-4">
                    {mobile ? (
                      <Link href={path("/product/" + product.slug)} onClick={closeCart} className="cart-pack">
                        <span className="cart-photo"><ProductPhoto product={product} alt="" size="thumb" /></span>
                        <span>
                          <strong>{brand?.name} {productName(product)}</strong>
                          <span className="block">{product.packSize} · <NavPrice amount={product.price} /> {t.cart.each}</span>
                        </span>
                      </Link>
                    ) : <>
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

                      <div className="relative flex min-w-0 flex-col pr-10">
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
                    </>}
                    <div className="cart-adjust col-span-2 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-12 shrink-0 items-center overflow-hidden rounded-full border border-slate-200 bg-slate-50">
                          <button
                            type="button"
                            onClick={() => change(product, quantity - 1, () => setQuantity(product.sku, quantity - 1))}
                            aria-label={fill(mobile && quantity === 1 ? t.product.removeAria : t.product.reduceAria, { name })}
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
                        {mobile ? <NavPrice amount={lineTotal} /> : formatPrice(lineTotal)}
                      </span>
                    </div>

                    {!mobile && <button
                      type="button"
                      onClick={() => change(product, 0, () => remove(product.sku))}
                      aria-label={fill(t.product.removeAria, { name })}
                      className="instant-action absolute right-0 top-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-600"
                    >
                      <Icon name="close" className="h-4 w-4" />
                    </button>}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {hydrated && items.length > 0 && (mobile ? (
          <div data-drawer-item className="cart-drawer-summary">
            <div className="flex justify-between gap-2">
              <span>{t.cart.subtotal}</span>
              <NavPrice amount={subtotal} />
            </div>
            <p>{t.cart.deliveryNote}</p>
            <Link href={path("/checkout")} onClick={closeCart} className="shop-btn">
              {t.cart.checkout}
              <Icon name="arrowRight" className="size-5" />
            </Link>
            <Link href={path("/cart")} onClick={closeCart} className="shop-btn shop-btn-third">{t.cart.viewFullCart}</Link>
          </div>
        ) : (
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
        ))}
    </SlideOver>
  );
}
