"use client";

import { useProductVisit } from "@/lib/analytics/StorefrontEvents";

import "./mobile-card.css";
import styles from "./CardStepper.module.css";
import { useCallback, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type RefObject } from "react";
import { takePendingAdds } from "./early-add";
import { PdpAddBar } from "./PdpAddBar";


import { PendingContent } from "@/components/ui/Loader";
import { Spinner } from "@/components/ui/Spinner";
import { Icon } from "@/components/ui/Icon";
import { cartQuantityLimit } from "@/lib/cart-lines";
import { useCartControls } from "@/lib/cart";
import { fullProductNameWith } from "@/lib/catalogue/format";
import { useBrand } from "@/lib/catalogue/CatalogueContext";
import type { Product } from "@/lib/catalogue/types";
import { fill, type Dictionary } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";


/** The most the product-page picker offers at once; the cart itself allows up to 99 (and never more than is in stock). */
const PAGE_QUANTITY_CAP = 20;
const subscribeToMount = () => () => {};
const mounted = () => true;
const serverMount = () => false;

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
  function change(event: Pick<MouseEvent<HTMLButtonElement>, "currentTarget">, next: number, update: () => void, atLimit = false) {
    restore.current = (quantity === 0 || next === 0 || atLimit) && document.activeElement === event.currentTarget;
    update();
    setAnnouncement(current => ({ name, text: fill(template, { name, count: next }), revision: current.revision + 1 }));
  }
  return { focusControl, change, status: <span className="sr-only left-0 top-0" role="status" aria-live="polite" aria-atomic="true"><span key={announcement.revision}>{announcement.name === name && announcement.text}</span></span> };
}

function usePendingAdd(hydrated: boolean, apply: (button: HTMLButtonElement, amount: number) => void) {
  const button = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!hydrated || !button.current) return;
    const amount = takePendingAdds(button.current);
    if (amount) apply(button.current, amount);
  }, [hydrated, apply]);
  return button;
}

/** Cards share one cart action and one live region. The product page keeps its own picker. */
export function AddToCartControl({ product }: { product: Product }) {
  const { t } = useLocale();
  const brand = useBrand(product.brandId);
  const name = fullProductNameWith(product, brand);
  const limit = cartQuantityLimit(product);

  if (!limit) {
    return (
      <button type="button" disabled className="w-full cursor-not-allowed rounded-full bg-slate-200 font-bold text-slate-900 min-h-11 px-2 text-sm">
        {t.product.outOfStock}
      </button>
    );
  }

  return <>
    {limit < PAGE_QUANTITY_CAP && (
      <span className="hidden max-lg:block max-lg:order-first max-lg:w-full text-sm font-bold text-amber-800">
        {fill(t.product.onlyLeft, { count: limit })}
      </span>
    )}
    <CardStepper product={product} name={name} t={t} />
  </>;
}

/** The same full-width bar stays mounted. Only its contents move.
 * The two touch targets never cross, even during a quick reversal. */
export function CardStepper({ product, name, t, className, noteId, onAdd }: {
  product: Product;
  name: string;
  t: Pick<Dictionary, "product" | "mobileNav">;
  className?: string;
  noteId?: string;
  onAdd?: () => void;
}) {
  const { quantityOf, add, setQuantity, hydrated: cartReady } = useCartControls(product);
  // A lower card can hydrate after the root has already restored the cart.
  // Match that card's server snapshot until React finishes attaching it.
  const attached = useSyncExternalStore(subscribeToMount, mounted, serverMount);
  const hydrated = attached && cartReady;
  const { sku } = product;
  const quantity = hydrated ? quantityOf(sku) : 0;
  const limit = cartQuantityLimit(product);
  const open = quantity > 0;
  const atLimit = quantity >= limit;
  const feedback = useControlFeedback(name, t.product.quantityStatus, quantity);
  // Hydration, size changes and other instances of this SKU update silently.
  const [motion, setMotion] = useState<{ sku: string; open: boolean } | null>(null);
  if (motion && (motion.sku !== sku || motion.open !== open)) setMotion(null);

  const pendingAdd = usePendingAdd(hydrated, (button, amount) => {
    if (atLimit) return;
    const next = Math.min(limit, quantity + amount);
    if (!open) setMotion({ sku, open: true });
    feedback.change({ currentTarget: button }, next, () => {
      add(sku, next - quantity);
      onAdd?.();
    }, next === limit);
  });

  function change(event: MouseEvent<HTMLButtonElement>, delta: -1 | 1) {
    if (!hydrated || (delta > 0 ? atLimit : !open)) return;
    const next = quantity + delta;
    if (open !== (next > 0)) setMotion({ sku, open: next > 0 });
    feedback.change(event, next, () => {
      if (delta > 0) {
        add(sku);
        onAdd?.();
      } else {
        setQuantity(sku, next);
      }
    }, delta > 0 && next === limit);
  }

  return (
    <div className={`${styles.slot} ${className ?? ""}`}>
      <div
        className={styles.pill}
        data-open={open}
        data-motion={motion ? "" : undefined}
      >
        <div className={styles.contents} inert={!open}>
          {(open || motion) && <>
            <button type="button" ref={open ? element => feedback.focusControl(element) : undefined}
              onClick={event => change(event, -1)}
              aria-label={fill(quantity === 1 ? t.product.removeAria : t.product.reduceAria, { name })}>
              <Icon name={quantity <= 1 ? "trash" : "minus"} className="size-4" />
            </button>
            <span className={styles.count}>
              <span aria-hidden="true">{quantity || 1}</span>
              <span className="sr-only">{fill(t.mobileNav.inCart, { count: quantity })}</span>
            </span>
          </>}
        </div>
        <button type="button" ref={element => {
          pendingAdd.current = element;
          if (!open) feedback.focusControl(element);
        }} data-pending-add={hydrated ? undefined : sku}
          className={styles.plus} onClick={event => change(event, 1)}
          aria-describedby={noteId}
          disabled={atLimit} aria-busy={!hydrated}
          aria-label={fill(open ? t.product.increaseAria : t.product.addAria, { name })}>
          <span className={styles.plusIcon}>{!hydrated ? <Spinner /> : <Icon name="plus" className="size-5" />}</span>
        </button>
      </div>
      {feedback.status}
    </div>
  );
}

/** Full-width variant for the product detail page. */
export function AddToCartButton({ product }: { product: Product }) {
  useProductVisit(product);
  const { quantityOf, add, setQuantity, openCart, hydrated } = useCartControls(product);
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
  const pendingAdd = usePendingAdd(hydrated, (button, amount) => {
    const next = Math.min(limit, quantity + amount);
    if (next > quantity) feedback.change({ currentTarget: button }, next, () => add(product.sku, next - quantity));
  });
  const rowRef = useRef<HTMLElement | null>(null);

  if (!product.inStock) {
    return (
      <>
        <button ref={rowRef as RefObject<HTMLButtonElement>} type="button" disabled className="main-action sold-out w-full cursor-not-allowed rounded-full bg-slate-200 font-bold text-slate-900 min-h-14 px-6 text-base">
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
            value={!hydrated || inCart ? "" : draft ?? String(count)}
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
      <button id={addId} ref={pendingAdd} data-pending-add={hydrated ? undefined : product.sku}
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
        disabled={!inCart && quantity >= limit} aria-busy={!hydrated}
        className={`instant-action main-action relative h-14 shrink-0 overflow-hidden rounded-full bg-slate-900 font-display text-base font-bold whitespace-nowrap text-white shadow-lg transition-[width,background-color,scale]! duration-[380ms]! ease-[cubic-bezier(0.32,0.72,0,1)]! motion-reduce:transition-none! hover:bg-brand-600`}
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
