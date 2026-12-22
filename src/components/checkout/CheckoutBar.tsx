"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useBottomBarSlot } from "@/components/layout/bottom-bar";
import { Spinner } from "@/components/ui/Spinner";
import Link from "@/components/ui/LoadingLink";

/** True while the on-screen keyboard is probably open (a text field is focused and the screen is much shorter). */
export function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let tallest = window.innerHeight;
    let lastWidth = window.innerWidth;
    const check = () => {
      if (window.innerWidth !== lastWidth) { lastWidth = window.innerWidth; tallest = window.innerHeight; }
      tallest = Math.max(tallest, window.innerHeight);
      const el = document.activeElement as HTMLElement | null;
      const typing = !!el && el.matches("input:not([type=checkbox]):not([type=radio]):not([type=hidden]), textarea, select");
      const height = window.visualViewport?.height ?? window.innerHeight;
      setOpen(typing && height < tallest * 0.78);
    };
    check();
    const vv = window.visualViewport;
    window.addEventListener("resize", check);
    vv?.addEventListener("resize", check);
    document.addEventListener("focusin", check);
    document.addEventListener("focusout", () => setTimeout(check, 50));
    return () => {
      window.removeEventListener("resize", check);
      vv?.removeEventListener("resize", check);
      document.removeEventListener("focusin", check);
    };
  }, []);
  return open;
}

/**
 * Phones and tablets only. The bar that owns the bottom edge on Checkout:
 * total on the left, one big button on the right. It hides while the keyboard is open.
 */
export function CheckoutBar({
  visible, totalLabel, total, note, label, disabled, busy, onPress, href, hrefLabel,
}: {
  visible: boolean;
  totalLabel: string;
  total: string;
  /** A short line under the figure, e.g. "+ Delivery" while the fee is not known. */
  note?: string;
  label: string;
  disabled?: boolean;
  busy?: boolean;
  onPress?: () => void;
  /** When set, the button is a link (cart page) instead of a button. */
  href?: string;
  hrefLabel?: React.ReactNode;
}) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    setHost(document.getElementById("checkout-bar-root"));
  }, []);
  const keyboard = useKeyboardOpen();
  const show = visible && !keyboard;
  useBottomBarSlot("checkout-total", show, 68);
  if (!show || !host) return null;
  const buttonClass = "flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-brand-600 px-4 text-center font-display text-base leading-tight font-bold text-white shadow-md transition-colors disabled:cursor-not-allowed disabled:opacity-40 max-[360px]:text-sm";
  return createPortal(
    <div
      data-checkout-bar
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 shadow-[0_-8px_24px_rgb(15_23_42/0.08)] backdrop-blur lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="shell flex h-[68px] items-center gap-3">
        <div className="shrink-0 leading-tight">
          <p className="text-sm font-bold text-slate-600">{totalLabel}</p>
          <p className="font-display text-lg font-black whitespace-nowrap text-slate-900">{total}</p>
          {note && <p className="text-xs font-bold whitespace-nowrap text-brand-700">{note}</p>}
        </div>
        {href ? (
          <Link href={href} className={buttonClass}>{hrefLabel ?? label}</Link>
        ) : (
          <button type="button" form="checkout-form" disabled={disabled} onClick={onPress} aria-busy={busy} className={buttonClass}>
            {busy && <Spinner />}
            {label}
          </button>
        )}
      </div>
    </div>,
    host,
  );
}
