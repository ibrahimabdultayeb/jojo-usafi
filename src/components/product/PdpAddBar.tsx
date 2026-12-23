"use client";

import { InlineLoader } from "@/components/ui/Loader";

import { useEffect, useState, type CSSProperties, type MouseEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useBottomBarSlot } from "@/components/layout/bottom-bar";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { fill } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { peekVariantSwitch } from "./variant-switch";

/** Remembered across the page remount that a size switch causes, so the bar does not blink. */
let lastShown = false;

const BAR_HEIGHT = 64;

/**
 * Phone-only sticky Add bar for the product page (portrait phones and short landscape). It claims the
 * shared bottom slot ("pdp-add") ONLY while it is on screen, i.e. while the inline
 * Add row has scrolled out of view, so the navigation dock steps aside and comes back
 * when the bar goes away. Price/total on the left, a 48 px pill on the right that
 * glides between "Add To Cart" and "View Cart · N item". Sold out: disabled.
 */
export function PdpAddBar({ target, price, packSize, quantity, count, inCart, soldOut, hydrated, disabled, onAdd, onView }: {
  target: RefObject<HTMLElement | null>;
  price: number;
  packSize: string;
  /** Units of this product already in the cart. */
  quantity: number;
  /** Units about to be added (the stepper). */
  count: number;
  inCart: boolean;
  soldOut: boolean;
  hydrated: boolean;
  disabled: boolean;
  onAdd: (event: MouseEvent<HTMLButtonElement>) => void;
  onView: () => void;
}) {
  const { t } = useLocale();
  const { count: cartCount, subtotal, hydrated: totalsReady } = useCart();
  const [phone, setPhone] = useState(false);
  const [rowInView, setRowInView] = useState(() => (peekVariantSwitch() ? !lastShown : true));
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const media = window.matchMedia("(max-width: 639.98px), (max-width: 1023.98px) and (max-height: 500px) and (orientation: landscape)");
    const update = () => setPhone(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = target.current;
    if (!el || !phone) return;
    // Off-screen also means "hidden under the header or under this bar".
    const observer = new IntersectionObserver(([entry]) => setRowInView(entry.intersectionRatio >= 0.99), { threshold: 0.99, rootMargin: "-72px 0px -76px 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, [target, phone]);

  const show = phone && !rowInView;
  useEffect(() => { lastShown = show; }, [show]);
  useBottomBarSlot("pdp-add", show, BAR_HEIGHT);

  if (!mounted) return null;

  const items = fill(cartCount === 1 ? t.cart.itemsOne : t.cart.itemsMany, { count: cartCount });
  const line1 = inCart ? formatPrice(subtotal) : formatPrice(price * (soldOut ? 1 : count));
  const line2 = inCart ? items : count > 1 && !soldOut ? `${packSize} × ${count}` : packSize;
  const glide = "transition-[width,background-color,scale]! duration-[380ms]! ease-[cubic-bezier(0.32,0.72,0,1)]! motion-reduce:transition-none!";
  const fade = "absolute inset-0 flex items-center justify-center px-3 transition-opacity duration-200 ease-out motion-reduce:transition-none";

  return createPortal(
    <div
      data-pdp-bar
      data-visible={show}
      aria-hidden={!show}
      inert={!show}
      className={`fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgb(15_23_42/0.10)] sm:hidden ${show ? "translate-y-0" : "translate-y-full"}`}
    >
      <div className="shell flex items-center gap-3" style={{ height: BAR_HEIGHT }}>
        <div className="min-w-0 flex-1 leading-tight" aria-live="polite">
          {/* 16px under 360px: "TZS 1,730,000" then fits beside the 9.5rem button at 320. */}
          <p className="truncate font-display text-lg font-black text-slate-950 max-[359.98px]:text-base">{inCart && !totalsReady ? <InlineLoader /> : line1}</p>
          <p className="truncate text-sm font-bold text-slate-600">{line2}</p>
        </div>
        <button
          type="button"
          disabled={soldOut ? true : disabled || !hydrated}
          onClick={event => (inCart ? onView() : onAdd(event))}
          // Under 390px the in-cart button keeps the Add width and says only "View Cart": the
          // count is already on line 2, and the total (TZS, up to seven digits) needs the room.
          style={{ "--pdp-bar-btn": soldOut ? "9.5rem" : inCart ? "12rem" : "9.5rem" } as CSSProperties}
          className={`instant-action relative h-12 w-(--pdp-bar-btn) max-[389.98px]:w-[9.5rem] shrink-0 overflow-hidden rounded-full font-display text-base font-bold whitespace-nowrap shadow-md ${glide} ${soldOut ? "bg-slate-200 text-slate-900" : "bg-slate-900 text-white hover:bg-brand-600"}`}
        >
          {soldOut ? (
            <span className={`${fade} opacity-100`}>{t.product.outOfStock}</span>
          ) : (
            <>
              <span aria-hidden={inCart} className={`${fade} ${inCart ? "opacity-0" : "opacity-100"}`}>{t.product.addToCart}</span>
              <span aria-hidden={!inCart} className={`${fade} text-sm ${inCart ? "opacity-100" : "opacity-0"}`}>
                <span className="max-[389.98px]:hidden">{fill(t.cart.viewCartWithCount, { items })}</span>
                <span className="min-[390px]:hidden">{t.product.viewCart}</span>
              </span>
            </>
          )}
        </button>
      </div>
    </div>,
    document.body,
  );
}
