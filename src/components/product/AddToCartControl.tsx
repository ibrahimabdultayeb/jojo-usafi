"use client";

import { useCallback, useRef, useState, type MouseEvent } from "react";

import { PendingContent } from "@/components/ui/Loader";
import { Spinner } from "@/components/ui/Spinner";
import { Icon } from "@/components/ui/Icon";
import { cartQuantityLimit } from "@/lib/cart-lines";
import { useCart } from "@/lib/cart";
import { fullProductNameWith } from "@/lib/catalogue/format";
import { useBrand } from "@/lib/catalogue/CatalogueContext";
import type { Product } from "@/lib/catalogue/types";
import { fill } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";


/** Event-owned feedback: no effects/subscriptions and no background-cart announcements. */
function useControlFeedback(name: string, template: string, quantity: number) {
  const [announcement, setAnnouncement] = useState({ text: "", revision: 0 });
  const restore = useRef(false);
  const focusControl = useCallback((element: HTMLButtonElement | null) => {
    if (element && restore.current) {
      restore.current = false;
      element.focus({ preventScroll: true });
    }
  }, []);
  function change(event: MouseEvent<HTMLButtonElement>, next: number, update: () => void) {
    restore.current = (quantity === 0 || next === 0) && document.activeElement === event.currentTarget;
    update();
    setAnnouncement(current => ({ text: fill(template, { name, count: next }), revision: current.revision + 1 }));
  }
  return { focusControl, change, status: <span className="sr-only left-0 top-0" role="status" aria-live="polite" aria-atomic="true"><span key={announcement.revision}>{announcement.text}</span></span> };
}

/**
 * Compact control used on product cards: a single round "+" that expands into a
 * quantity stepper once the item is in the cart. Both states are 44px tall so
 * the card never shifts height and the target stays thumb-sized.
 */
export function AddToCartControl({ product }: { product: Product }) {
  const { quantityOf, add, setQuantity, hydrated } = useCart();
  const { t } = useLocale();
  const quantity = hydrated ? quantityOf(product.sku) : 0;
  const brand = useBrand(product.brandId);
  const name = fullProductNameWith(product, brand);
  const feedback = useControlFeedback(name, t.product.quantityStatus, quantity);

  if (!product.inStock) {
    return (
      <button type="button" disabled className="w-full cursor-not-allowed rounded-full bg-slate-200 font-bold text-slate-900 min-h-11 px-2 text-sm">
        {t.product.outOfStock}
      </button>
    );
  }

  const control = quantity === 0 ? (
      <button ref={feedback.focusControl}
        type="button"
        onClick={event => feedback.change(event, Math.min(quantity + 1, cartQuantityLimit(product)), () => add(product.sku))}
        disabled={!hydrated || quantity >= cartQuantityLimit(product)} aria-busy={!hydrated}
        aria-label={fill(t.product.addAria, { name })}
        className="instant-action ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white shadow-sm transition-colors hover:bg-brand-600"
      >
        {!hydrated ? <Spinner /> : <Icon name="plus" className="h-4 w-4" />}
      </button>
  ) : (
    <div className="ml-auto flex h-11 w-[7.5rem] shrink-0 items-center overflow-hidden rounded-full border border-brand-200 bg-brand-100">
      <button ref={feedback.focusControl}
        type="button"
        onClick={event => feedback.change(event, quantity - 1, () => setQuantity(product.sku, quantity - 1))}
        aria-label={fill(t.product.reduceAria, { name })}
        className="instant-action flex h-full w-11 items-center justify-center text-brand-700 transition-colors hover:bg-brand-200 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Icon name={quantity === 1 ? "trash" : "minus"} className="h-3.5 w-3.5" />
      </button>
      <span className="flex-1 text-center text-sm font-black text-brand-900">
        {quantity}
      </span>
      <button
        type="button"
        onClick={event => feedback.change(event, Math.min(quantity + 1, cartQuantityLimit(product)), () => add(product.sku))}
        disabled={!hydrated || quantity >= cartQuantityLimit(product)} aria-busy={!hydrated}
        aria-label={fill(t.product.increaseAria, { name })}
        className="instant-action flex h-full w-11 items-center justify-center text-brand-700 transition-colors hover:bg-brand-200 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Icon name="plus" className="h-3.5 w-3.5" />
      </button>
    </div>
  );
  return <>{control}{feedback.status}</>;
}

/** Full-width variant for the product detail page. */
export function AddToCartButton({ product }: { product: Product }) {
  const { quantityOf, add, setQuantity, openCart, hydrated } = useCart();
  const { t } = useLocale();
  const quantity = hydrated ? quantityOf(product.sku) : 0;
  const [requested, setRequested] = useState(1);
  const limit = cartQuantityLimit(product);
  const count = Math.min(requested, limit);
  const brand = useBrand(product.brandId);
  const name = fullProductNameWith(product, brand);
  const feedback = useControlFeedback(name, t.product.quantityStatus, quantity);

  if (!product.inStock) {
    return (
      <button type="button" disabled className="w-full cursor-not-allowed rounded-full bg-slate-200 font-bold text-slate-900 min-h-14 px-6 text-base">
        {t.product.outOfStock}
      </button>
    );
  }

  const control = quantity === 0 ? (
    <div className="flex flex-wrap items-center gap-3">
      <select
        aria-label={t.product.quantity}
        className="min-h-14 rounded-2xl border border-slate-400 bg-white px-4 font-bold text-slate-900"
        value={count}
        disabled={!hydrated || !limit}
        onChange={event => setRequested(Number(event.target.value))}
      >
        {Array.from({ length: limit }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select>
      <button ref={feedback.focusControl}
        type="button"
        onClick={event => feedback.change(event, count, () => {
          add(product.sku, count);
          setRequested(1);
        })}
        disabled={!hydrated || quantity >= cartQuantityLimit(product)} aria-busy={!hydrated}
        className="instant-action flex min-h-14 flex-1 items-center justify-center gap-2 rounded-full bg-slate-900 px-6 font-display text-base font-bold text-white shadow-lg transition-colors hover:bg-brand-600"
      >
        <PendingContent pending={!hydrated}><Icon name="cart" className="h-5 w-5" />{t.product.addToCart}</PendingContent>
      </button>
    </div>
  ) : (
    <div className="flex w-full flex-wrap items-center gap-3">
      <div className="flex h-14 min-w-36 flex-1 items-center overflow-hidden rounded-full border border-brand-200 bg-brand-100">
        <button ref={feedback.focusControl}
          type="button"
          onClick={event => feedback.change(event, quantity - 1, () => setQuantity(product.sku, quantity - 1))}
          aria-label={fill(t.product.reduceAria, { name })}
          className="instant-action flex h-full w-14 items-center justify-center text-brand-700 transition-colors hover:bg-brand-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Icon name={quantity === 1 ? "trash" : "minus"} className="h-4 w-4" />
        </button>
        <span
          className="flex-1 text-center font-display text-lg font-black text-brand-900"
        >
          {quantity}
        </span>
        <button
          type="button"
          onClick={event => feedback.change(event, Math.min(quantity + 1, cartQuantityLimit(product)), () => add(product.sku))}
        disabled={!hydrated || quantity >= cartQuantityLimit(product)} aria-busy={!hydrated}
          aria-label={fill(t.product.increaseAria, { name })}
          className="instant-action flex h-full w-14 items-center justify-center text-brand-700 transition-colors hover:bg-brand-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {!hydrated ? <Spinner /> : <Icon name="plus" className="h-4 w-4" />}
        </button>
      </div>
      <button
        type="button"
        onClick={openCart}
        className="instant-action flex h-14 shrink-0 items-center justify-center gap-2 rounded-full bg-slate-900 px-6 font-display text-base font-bold text-white transition-colors hover:bg-brand-600"
      >
        {t.product.viewCart}
      </button>
    </div>
  );
  return <>{control}{feedback.status}</>;
}
