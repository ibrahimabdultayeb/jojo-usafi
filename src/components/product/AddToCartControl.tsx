"use client";

import "./mobile-card.css";
import { createPortal } from "react-dom";
import { useEffect, useCallback, useId, useRef, useState, type MouseEvent, type RefObject } from "react";
import { PdpAddBar } from "./PdpAddBar";


import { PendingContent } from "@/components/ui/Loader";
import { Spinner } from "@/components/ui/Spinner";
import { Icon } from "@/components/ui/Icon";
import { cartQuantityLimit } from "@/lib/cart-lines";
import { useCart } from "@/lib/cart";
import { fullProductNameWith } from "@/lib/catalogue/format";
import { useBrand } from "@/lib/catalogue/CatalogueContext";
import type { Product } from "@/lib/catalogue/types";
import { fill, type Dictionary } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";


/** The most the product-page picker offers at once; the cart itself allows up to 99 (and never more than is in stock). */
const PAGE_QUANTITY_CAP = 20;

/** Event-owned feedback: no effects/subscriptions and no background-cart announcements. */
function useControlFeedback(name: string, template: string, quantity: number) {
  const [announcement, setAnnouncement] = useState({ name, text: "", revision: 0 });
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
    setAnnouncement(current => ({ name, text: fill(template, { name, count: next }), revision: current.revision + 1 }));
  }
  return { focusControl, change, status: <span className="sr-only left-0 top-0" role="status" aria-live="polite" aria-atomic="true"><span key={announcement.revision}>{announcement.name === name && announcement.text}</span></span> };
}

/** Both shelf layouts add through CartProvider, which owns clamping and analytics.
 * Keep the event-owned announcement here. Each layout owns its visual feedback. */
export function useCardCart(product: Product, name: string, template: string) {
  const { quantityOf, add, setQuantity, openCart, hydrated } = useCart();
  const quantity = hydrated ? quantityOf(product.sku) : 0;
  const limit = cartQuantityLimit(product);
  const feedback = useControlFeedback(name, template, quantity);
  const atLimit = quantity >= limit;
  function addOne(event: MouseEvent<HTMLButtonElement>) {
    if (!hydrated || atLimit) return;
    feedback.change(event, quantity + 1, () => add(product.sku));
  }
  return { quantity, limit, atLimit, hydrated, feedback, addOne, setQuantity, openCart };
}

/**
 * Compact control used on product cards: a single round "+" that expands into a
 * quantity stepper once the item is in the cart. Both states are 44px tall so
 * the card never shifts height and the target stays thumb-sized.
 */
export function AddToCartControl({ product }: { product: Product }) {
  const { t } = useLocale();
  const brand = useBrand(product.brandId);
  const name = fullProductNameWith(product, brand);
  const cart = useCardCart(product, name, t.product.quantityStatus);
  const { limit, feedback, addOne, openCart } = cart;

  const [toast, setToast] = useState(false);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(false), 1600);
    return () => clearTimeout(timer);
  }, [toast]);

  function firstAdd(event: MouseEvent<HTMLButtonElement>) {
    addOne(event);
    if (!matchMedia("(max-width: 1023.98px)").matches) return;
    try {
      if (sessionStorage.getItem("jojo.card-added")) return;
      sessionStorage.setItem("jojo.card-added", "1");
      setToast(true);
    } catch { /* The quantity pill still confirms the addition. */ }
  }

  if (!product.inStock) {
    return (
      <button type="button" disabled className="w-full cursor-not-allowed rounded-full bg-slate-200 font-bold text-slate-900 min-h-11 px-2 text-sm">
        {t.product.outOfStock}
      </button>
    );
  }

  const control = <CardStepper product={product} name={name} t={t} cart={cart} firstAdd={firstAdd} />;
  return <>
    {limit > 0 && limit < PAGE_QUANTITY_CAP && (
      <span className="hidden max-lg:block max-lg:order-first max-lg:w-full text-sm font-bold text-amber-800">
        {fill(t.product.onlyLeft, { count: limit })}
      </span>
    )}
    {control}
    {toast && createPortal(
      <button type="button" className="shop-float left-4 min-h-11 max-w-[calc(100%-5rem)] rounded-full bg-slate-900 px-4 text-sm font-bold text-white shadow-lg lg:hidden"
        onClick={() => { setToast(false); openCart(); }}>
        {t.shop.added} · <span className="underline">{t.shop.view}</span>
      </button>, document.body)}

    {feedback.status}
  </>;
}

export function CardStepper({ product, name, t, cart, firstAdd, className, noteId }: {
  product: Product;
  name: string;
  t: Dictionary;
  cart: ReturnType<typeof useCardCart>;
  firstAdd?: (event: MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  noteId?: string;
}) {
  const { quantity, atLimit, hydrated, feedback, addOne, setQuantity } = cart;
  /*
   * One pill that never unmounts: the round "+" grows sideways into [ - qty + ]
   * with a springy width curve and shrinks back at zero. The hidden half is
   * `inert` so it cannot be tabbed to or read out. Under reduced motion the site
   * rule (and motion-reduce) makes the change instant.
   */
  const open = quantity > 0;
  return (
    <div
      data-open={open}
      className={className ?? `ml-auto relative h-11 max-lg:max-w-full max-lg:border-0 shrink-0 overflow-hidden rounded-full border motion-safe:transition-[width,background-color,border-color] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.34,1.45,0.64,1)] ${
        open ? "w-[7.5rem] border-brand-200 bg-brand-100" : "w-11 border-slate-900 bg-slate-900 shadow-sm"
      }`}
    >
      <button ref={open ? undefined : feedback.focusControl}
        type="button"
        inert={open}
        onClick={firstAdd ?? addOne}
        aria-describedby={noteId}
        disabled={!hydrated || atLimit} aria-busy={!hydrated}
        aria-label={fill(t.product.addAria, { name })}
        className={`instant-action absolute inset-y-0 left-0 flex w-11 items-center justify-center text-white transition-[opacity,background-color]! duration-200! hover:bg-brand-600 motion-reduce:transition-none! ${open ? "pointer-events-none opacity-0" : "opacity-100"}`}
      >
        {!hydrated ? <Spinner /> : <Icon name="plus" className="h-4 w-4" />}
      </button>
      <div
        inert={!open}
        className={`absolute inset-0 flex items-center transition-opacity duration-200 motion-reduce:transition-none ${open ? "opacity-100 delay-100" : "pointer-events-none opacity-0"}`}
      >
        <button ref={open ? feedback.focusControl : undefined}
          type="button"
          onClick={event => feedback.change(event, quantity - 1, () => setQuantity(product.sku, quantity - 1))}
          aria-label={fill(quantity === 1 ? t.product.removeAria : t.product.reduceAria, { name })}
          className="instant-action flex h-full w-11 shrink-0 items-center justify-center text-brand-700 transition-colors hover:bg-brand-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Icon name={quantity === 1 ? "trash" : "minus"} className="h-3.5 w-3.5" />
        </button>
        <span className="flex-1 text-center text-sm font-black text-brand-900">
          <span aria-hidden="true">{quantity}</span>
          <span className="sr-only">{fill(t.mobileNav.inCart, { count: quantity })}</span>
        </span>
        <button
          type="button"
          onClick={addOne}
          disabled={!hydrated || atLimit} aria-busy={!hydrated}
          aria-label={fill(t.product.increaseAria, { name })}
          className="instant-action flex h-full w-11 shrink-0 items-center justify-center text-brand-700 transition-colors hover:bg-brand-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Icon name="plus" className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

/** Full-width variant for the product detail page. */
export function AddToCartButton({ product }: { product: Product }) {
  const { quantityOf, add, setQuantity, openCart, hydrated } = useCart();
  const { t } = useLocale();
  const quantity = hydrated ? quantityOf(product.sku) : 0;
  const [requested, setRequested] = useState(1);
  const limit = cartQuantityLimit(product);
  const maxQty = Math.min(limit, PAGE_QUANTITY_CAP);
  const count = Math.max(1, Math.min(requested, maxQty));
  // What the customer is typing; null when the box simply shows the committed number.
  const [draft, setDraft] = useState<string | null>(null);
  /** Clamp a typed number into 1..max; empty or invalid text goes back to the last good value. */
  function commitDraft() {
    if (draft === null) return;
    const typed = parseInt(draft, 10);
    if (Number.isFinite(typed)) setRequested(Math.max(1, Math.min(maxQty, typed)));
    setDraft(null);
  }
  const stockLimited = limit > 0 && limit < PAGE_QUANTITY_CAP;
  const stockNoteId = useId();
  const brand = useBrand(product.brandId);
  const name = fullProductNameWith(product, brand);
  const feedback = useControlFeedback(name, t.product.quantityStatus, quantity);
  const rowRef = useRef<HTMLElement | null>(null);

  if (!product.inStock) {
    return (
      <>
        <button ref={rowRef as RefObject<HTMLButtonElement>} type="button" disabled className="w-full cursor-not-allowed rounded-full bg-slate-200 font-bold text-slate-900 min-h-14 px-6 text-base">
          {t.product.outOfStock}
        </button>
        <PdpAddBar target={rowRef} price={product.price} packSize={product.packSize} quantity={0} count={1} inCart={false} soldOut hydrated={hydrated} disabled onAdd={() => {}} onView={openCart} />
      </>
    );
  }

  /*
   * One persistent row, never swapped for another: the stepper and the black button share
   * the width between them (their widths always add up to 100% minus the gap) and both
   * widths glide together. Labels and icons cross-fade inside fixed-height, nowrap,
   * clipped boxes, so nothing squashes, wraps or moves the content below. Reduced
   * motion (system or the site toggle) = instant.
   */
  const inCart = quantity > 0;
  const addId = `${stockNoteId}-add`;
  const glide = "duration-[380ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none";
  const fade = "absolute inset-0 flex items-center justify-center transition-opacity duration-200 ease-out motion-reduce:transition-none";
  const trashShown = inCart && quantity === 1;
  const control = (
    <div ref={rowRef as RefObject<HTMLDivElement>} data-in-cart={inCart} className="pdp-add-row flex w-full flex-nowrap items-center gap-3">
      <div
        style={{ width: inCart ? "calc(100% - var(--pdp-btn, 8rem) - 0.75rem)" : "var(--pdp-stp, 9rem)" }}
        className={`flex h-14 shrink-0 items-center overflow-hidden rounded-full border border-brand-200 bg-brand-100 transition-[width] ${glide} focus-within:ring-2 focus-within:ring-brand-600`}
      >
        <button type="button"
          aria-label={inCart ? fill(t.product.reduceAria, { name }) : t.product.qtyDecrease}
          disabled={!hydrated || (!inCart && count <= 1)}
          onClick={event => {
            if (!inCart) { setRequested(count - 1); setDraft(null); return; }
            const removing = quantity === 1;
            feedback.change(event, quantity - 1, () => setQuantity(product.sku, quantity - 1));
            if (removing) window.setTimeout(() => document.getElementById(addId)?.focus({ preventScroll: true }), 0);
          }}
          className="relative h-full w-14 shrink-0 max-lg:w-12 text-brand-700 transition-colors hover:bg-brand-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span aria-hidden className={`${fade} ${trashShown ? "opacity-0" : "opacity-100"}`}><Icon name="minus" className="h-4 w-4" /></span>
          <span aria-hidden className={`${fade} ${trashShown ? "opacity-100" : "opacity-0"}`}><Icon name="trash" className="h-4 w-4" /></span>
        </button>
        <div className="relative h-full min-w-0 flex-1">
          <input
            type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off"
            aria-label={t.product.quantity}
            aria-describedby={stockLimited ? stockNoteId : undefined}
            inert={inCart}
            disabled={!hydrated || !maxQty}
            value={draft ?? String(count)}
            onChange={event => setDraft(event.target.value.replace(/\D/g, "").slice(0, 3))}
            onFocus={event => event.target.select()}
            onBlur={commitDraft}
            onKeyDown={event => {
              if (event.key === "Enter") { event.preventDefault(); commitDraft(); }
              if (event.key === "ArrowUp") { event.preventDefault(); setRequested(Math.min(maxQty, count + 1)); setDraft(null); }
              if (event.key === "ArrowDown") { event.preventDefault(); setRequested(Math.max(1, count - 1)); setDraft(null); }
            }}
            className={`absolute inset-0 h-full w-full min-w-0 bg-transparent text-center font-display text-lg font-black text-brand-900 outline-none transition-opacity duration-200 motion-reduce:transition-none ${inCart ? "opacity-0" : "opacity-100"}`}
          />
          <span aria-hidden className={`${fade} font-display text-lg font-black text-brand-900 tabular-nums ${inCart ? "opacity-100" : "opacity-0"}`}>{quantity || ""}</span>
        </div>
        <button type="button"
          aria-label={inCart ? fill(t.product.increaseAria, { name }) : t.product.qtyIncrease}
          disabled={!hydrated || (inCart ? quantity >= limit : count >= maxQty)}
          aria-busy={!hydrated}
          onClick={event => {
            if (!inCart) { setRequested(count + 1); setDraft(null); return; }
            feedback.change(event, Math.min(quantity + 1, limit), () => add(product.sku));
          }}
          className="flex h-full w-14 shrink-0 items-center justify-center text-brand-700 transition-colors hover:bg-brand-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Icon name="plus" className="h-4 w-4" />
        </button>
      </div>
      <button id={addId}
        type="button"
        style={{ width: inCart ? "var(--pdp-btn, 8rem)" : "calc(100% - var(--pdp-stp, 9rem) - 0.75rem)" }}
        onClick={event => {
          if (inCart) { openCart(); return; }
          // A number still being typed counts: commit it before adding.
          const typed = draft === null ? NaN : parseInt(draft, 10);
          const amount = Number.isFinite(typed) ? Math.max(1, Math.min(maxQty, typed)) : count;
          setDraft(null);
          feedback.change(event, amount, () => {
            add(product.sku, amount);
            setRequested(1);
          });
        }}
        disabled={!hydrated || (!inCart && quantity >= limit)} aria-busy={!hydrated}
        className={`instant-action relative h-14 shrink-0 overflow-hidden rounded-full bg-slate-900 font-display text-base font-bold whitespace-nowrap text-white shadow-lg transition-[width,background-color,scale]! duration-[380ms]! ease-[cubic-bezier(0.32,0.72,0,1)]! motion-reduce:transition-none! hover:bg-brand-600`}
      >
        <span aria-hidden={inCart} className={`${fade} gap-2 px-3 pdp-label ${inCart ? "opacity-0" : "opacity-100"}`}>
          <PendingContent pending={!hydrated}><Icon name="cart" className="h-5 w-5 shrink-0 max-lg:hidden" />{t.product.addToCart}</PendingContent>
        </span>
        <span aria-hidden={!inCart} className={`${fade} px-3 pdp-label ${inCart ? "opacity-100" : "opacity-0"}`}>{t.product.viewCart}</span>
      </button>
    </div>
  );
  const note = stockLimited && (
    <p id={stockNoteId} className="mt-2 text-sm font-bold text-amber-800">
      {fill(t.product.onlyLeft, { count: limit })}
    </p>
  );
  function addFromBar(event: MouseEvent<HTMLButtonElement>) {
    const typed = draft === null ? NaN : parseInt(draft, 10);
    const amount = Number.isFinite(typed) ? Math.max(1, Math.min(maxQty, typed)) : count;
    setDraft(null);
    feedback.change(event, amount, () => {
      add(product.sku, amount);
      setRequested(1);
    });
  }
  return <>
    {control}{note}{feedback.status}
    <PdpAddBar target={rowRef} price={product.price} packSize={product.packSize} quantity={quantity} count={count} inCart={inCart} soldOut={false} hydrated={hydrated} disabled={!inCart && quantity >= limit} onAdd={addFromBar} onView={openCart} />
  </>;
}
