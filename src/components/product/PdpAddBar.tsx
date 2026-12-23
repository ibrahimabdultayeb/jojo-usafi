"use client";

import { createContext, useContext, useEffect, useState, type MouseEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useBottomBarSlot } from "@/components/layout/bottom-bar";
import { formatAmount } from "@/lib/format";
import { fill } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { site } from "@/lib/site";
import { peekVariantSwitch } from "./variant-switch";

/** Remembered across the page remount that a size switch causes, so the bar does not blink. */
let lastShown = false;

const BAR_HEIGHT = 72;

/** The short name the bar shows ("Multix Lemon Fresh"), given by the product page. */
const BarName = createContext("");
export function PdpBarName({ name, children }: { name: string; children: ReactNode }) {
  return <BarName.Provider value={name}>{children}</BarName.Provider>;
}

/**
 * Phone-only sticky Add bar for the product page (portrait phones and short landscape).
 * It appears only once the in-page Add row has scrolled away ABOVE the screen - never
 * while that row is still below - and claims the shared bottom slot ("pdp-add") only
 * while it is on screen, so the navigation dock steps aside and comes back when it goes.
 * Left: this product's name and size, then ITS price (never the basket total) and, once
 * added, "✓ N In Cart". Right: a 48 px Jojo-blue pill that cross-fades between
 * "Add To Cart" and "View Cart". Sold out: disabled.
 */
export function PdpAddBar({ target, price, packSize, quantity, soldOut, hydrated, disabled, onAdd, onView }: {
  target: RefObject<HTMLElement | null>;
  price: number;
  packSize: string;
  /** Units of this product already in the cart. */
  quantity: number;
  /** Units about to be added (the stepper). The bar still shows the unit price. */
  count: number;
  inCart: boolean;
  soldOut: boolean;
  hydrated: boolean;
  disabled: boolean;
  onAdd: (event: MouseEvent<HTMLButtonElement>) => void;
  onView: () => void;
}) {
  const { t } = useLocale();
  const name = useContext(BarName);
  const [phone, setPhone] = useState(false);
  const [rowAbove, setRowAbove] = useState(() => (peekVariantSwitch() ? lastShown : false));
  const [mounted, setMounted] = useState(false);
  const inCart = quantity > 0;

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
    // "Scrolled away" = wholly above the header line. Below the screen does not count.
    const observer = new IntersectionObserver(([entry]) => {
      const top = entry.rootBounds?.top ?? 64;
      setRowAbove(!entry.isIntersecting && entry.boundingClientRect.bottom <= top + 1);
    }, { threshold: 0, rootMargin: "-64px 0px 0px 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, [target, phone]);

  const show = phone && rowAbove;
  useEffect(() => { lastShown = show; }, [show]);
  // One bar at a time: the dock steps aside as this slides in; on the way out this keeps the
  // slot until it has slid away (240ms, none under reduced motion), then the dock returns.
  const [leaving, setLeaving] = useState(false);
  const [wasShown, setWasShown] = useState(show);
  if (wasShown !== show) { setWasShown(show); if (!show) setLeaving(true); }
  useEffect(() => {
    if (!leaving) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-showroom-reduced");
    const timer = setTimeout(() => setLeaving(false), reduced ? 0 : 240);
    return () => clearTimeout(timer);
  }, [leaving]);
  useBottomBarSlot("pdp-add", show || (phone && leaving), BAR_HEIGHT);

  if (!mounted) return null;

  const fade = "absolute inset-0 flex items-center justify-center px-3 transition-opacity duration-200 ease-out motion-reduce:transition-none";
  const note = soldOut ? t.product.soldOut : inCart ? `✓ ${fill(t.mobileNav.inCart, { count: quantity })}` : "";

  return createPortal(
    <div
      data-pdp-bar
      data-visible={show}
      aria-hidden={!show}
      inert={!show}
      // Slides up from the bottom edge as in the approved mockup (240ms); instant under reduced motion.
      // Once slid away it is also invisible, so nothing waits just below the screen.
      className={`pdp-bar fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_18px_rgb(10_27_61/0.08)] transition-[transform,visibility] duration-[240ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none sm:hidden ${show ? "visible translate-y-0" : "invisible translate-y-[110%]"}`}
    >
      <div className="shell flex items-center gap-3" style={{ height: BAR_HEIGHT }}>
        {/* Names are never cut: on narrow phones the name may take a second line, and the
            in-cart note steps aside (the button already says View Cart). */}
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-sm leading-[1.2] font-semibold text-slate-900">{[name, packSize].filter(Boolean).join(" · ")}</p>
          <p className="pdp-bar-price mt-1 flex items-baseline gap-2 whitespace-nowrap">
            <span className="font-display text-base font-extrabold text-[#0a1b3d]">
              <span className="mr-0.5 font-sans text-xs font-semibold text-[#52637f]">{site.currency}</span>{formatAmount(price)}
            </span>
            {note && <span data-kind={soldOut ? "out" : "cart"} className={`text-xs font-semibold ${soldOut ? "" : "max-[389.98px]:hidden"}`}>{note}</span>}
          </p>
        </div>
        <button
          type="button"
          disabled={soldOut ? true : disabled || !hydrated}
          onClick={event => (inCart ? onView() : onAdd(event))}
          className="instant-action relative h-12 w-[9.5rem] shrink-0 overflow-hidden rounded-full bg-[#1e5fd0] text-base font-semibold whitespace-nowrap text-white transition-[background-color,scale]! duration-[380ms]! ease-[cubic-bezier(0.32,0.72,0,1)]! active:bg-[#184fb0] disabled:bg-[#e6ebf2] disabled:text-[#5d6c85] motion-reduce:transition-none! max-[359.98px]:w-[8.5rem]"
        >
          {soldOut ? (
            <span className={`${fade} opacity-100`}>{t.product.soldOut}</span>
          ) : (
            <>
              <span aria-hidden={inCart} className={`${fade} ${inCart ? "opacity-0" : "opacity-100"}`}>{t.product.addToCart}</span>
              <span aria-hidden={!inCart} className={`${fade} ${inCart ? "opacity-100" : "opacity-0"}`}>{t.product.viewCart}</span>
            </>
          )}
        </button>
      </div>
    </div>,
    document.body,
  );
}
