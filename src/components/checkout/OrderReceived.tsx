"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { AnimatedList } from "@/components/ui/AnimatedList";
import Link from "@/components/ui/LoadingLink";
import { Icon } from "@/components/ui/Icon";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { formatPrice } from "@/lib/format";
import { fill } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { useWhatsAppLink } from "@/lib/ContactContext";
import { orderItemName } from "@/lib/commerce/state";
import type { Receipt } from "@/lib/commerce/checkout-receipt";

/** Preserve the formatted value, including the space used for copying amounts. One markup at
 * every width: phones and tablets style it in purchase.css, laptops in shop-tokens.css. */
export function OrderPrice({ value }: { value: string }) {
  if (!value.startsWith("TZS ")) return value;
  return <span className="purchase-price"><span>TZS</span>{value.slice(3)}</span>;
}

/**
 * The order already exists before this screen renders.
 *
 * That is the whole point of the sequence: the row, its lines, its reservation
 * and its history are in PostgreSQL, and only then does the shopper see a
 * number. WhatsApp is offered underneath as support — a way to ask a question
 * about an order that is already placed, never the way to place one.
 */
export function OrderReceived({ order, name, phone }: Receipt) {
  const { t, path } = useLocale();
  const helpHref = useWhatsAppLink(fill(t.confirmation.whatsappMessage, { order: order.orderNumber }));

  const [beforePhone, afterPhone] = t.confirmation.subtitle.split("{phone}");
  const [copied, setCopied] = useState(false);
  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* copying can be blocked; the number is still on screen */ }
  }
  const shareHref = "https://wa.me/?text=" + encodeURIComponent(fill(t.confirmation.shareMessage, { order: order.orderNumber }));
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    // The short receipt replaces a long form. Reset before the footer can paint.
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [order.orderNumber]);

  const payingBy =
    order.paymentPreference === "digital_on_delivery"
      ? t.checkout.paymentDigital
      : t.checkout.paymentCash;

  return (
    <div className="shell purchase-page receipt-page py-10 md:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="receipt-confirm rounded-3xl border border-brand-200 bg-brand-50 p-6 text-center md:p-8">
          <span className="receipt-check mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 max-lg:h-20 max-lg:w-20">
            <Icon name="check" className="h-7 w-7 text-white max-lg:h-10 max-lg:w-10" />
          </span>

          <h1 ref={heading} tabIndex={-1} className="mt-4 font-display text-2xl font-bold tracking-tight text-slate-900 focus:outline-none focus:[box-shadow:none] md:text-4xl">
            {t.confirmation.title}
          </h1>
          <p className="mt-2 wrap-anywhere text-base font-semibold text-slate-900">
            <span className="max-lg:hidden">{fill(t.confirmation.subtitle, { name, phone })}</span>
            <span className="lg:hidden">{fill(beforePhone, { name })}<strong className="font-semibold">{phone}</strong>{afterPhone}</span>
          </p>

          <div className="receipt-number">
            <div className="min-w-0">
              <p className="mt-4 text-sm font-bold text-slate-600">
                {t.confirmation.orderNumberLabel}
              </p>
              <p data-qa-anchor="order-number" className="font-display text-3xl font-black tracking-tight text-slate-900 md:text-4xl">
                {order.orderNumber}
              </p>
            </div>
            <button type="button" onClick={copyNumber} aria-live="polite"
              className="shop-btn shop-btn-second">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="8" y="8" width="13" height="13" rx="2" />
                <path d="M5 16H3V3H16V5" />
              </svg>
              <span>{copied ? t.confirmation.copied : t.confirmation.copy}</span>
            </button>
          </div>
          <p className="mt-2 text-xs max-lg:text-sm font-semibold text-slate-600">{t.confirmation.keepSafe}</p>
        </div>

        <section className="purchase-panel receipt-summary mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-display text-lg font-bold text-slate-900">
            {t.confirmation.items}
          </h2>

          <AnimatedList as="ul" className="purchase-items mt-4 space-y-2.5 border-b border-slate-100 pb-4">
            {order.items.map((item) => (
              <li key={item.sku} className="flex justify-between gap-3 text-sm">
                <span className="min-w-0 wrap-anywhere font-semibold text-slate-600">
                  <span className="max-lg:hidden text-slate-900">{item.quantity}×</span> {orderItemName(item.name, item)}{" "}
                  <span className="purchase-size text-slate-600">{item.packSize}<span className="lg:hidden"> × {item.quantity}</span></span>
                </span>
                <span className="shrink-0 font-black whitespace-nowrap text-slate-900">
                  <OrderPrice value={formatPrice(item.lineTotal)} />
                </span>
              </li>
            ))}
          </AnimatedList>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-3 font-semibold text-slate-600">
              <dt>{t.confirmation.subtotal}</dt>
              <dd className="font-black text-slate-900"><OrderPrice value={formatPrice(order.subtotalTzs)} /></dd>
            </div>
            <div className="flex justify-between gap-3 font-semibold text-slate-600">
              <dt>{t.confirmation.delivery}</dt>
              <dd className="font-black text-slate-900">
                {order.deliveryFeeTzs === 0
                  ? t.checkout.free
                  : <OrderPrice value={formatPrice(order.deliveryFeeTzs)} />}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-slate-100 pt-2.5 text-base">
              <dt className="font-bold text-slate-900">{t.confirmation.total}</dt>
              <dd className="font-black text-slate-900"><OrderPrice value={formatPrice(order.totalTzs)} /></dd>
            </div>
          </dl>

          <dl className="receipt-delivery mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
            <div>
              <Icon name="mapPin" className="size-5 lg:hidden" />
              <dt className="text-xs max-lg:text-sm font-bold text-slate-600">
                {t.confirmation.deliveringTo}
              </dt>
              <dd className="font-bold text-slate-900">
                {order.zoneName}
                <span className="block font-semibold text-slate-600">{order.address}</span>
              </dd>
            </div>
            <div>
              <Icon name="wallet" className="size-5 lg:hidden" />
              <dt className="text-xs max-lg:text-sm font-bold text-slate-600">{t.confirmation.paying}</dt>
              <dd className="font-bold text-slate-900">{payingBy}</dd>
            </div>
          </dl>
        </section>

        <section className="max-lg:hidden mt-6 rounded-3xl border border-slate-200 bg-slate-50 p-5">
          <h2 className="font-display text-lg font-bold text-slate-900">{t.returns.title}</h2>
          <p className="mt-2 text-sm font-medium text-slate-600">{t.returns.damaged}</p>
          <p className="mt-2 text-sm font-medium text-slate-600">{t.returns.opened}</p>
          <p className="mt-2 text-sm font-medium text-slate-600">{t.returns.confirm} {t.returns.refundWay}</p>
          <p className="mt-2 text-sm font-medium text-slate-600"><Link href={path("/contact") + "#report"} className="underline max-lg:inline-block max-lg:py-2.5">{t.returns.contact}</Link></p>
        </section>

        <div className="receipt-actions mt-6 lg:flex lg:flex-col lg:gap-3">
          <Link
            href={path("/track-order") + "?order=" + encodeURIComponent(order.orderNumber)}
            className="main-action flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-6 text-base font-bold text-white transition hover:bg-slate-800"
          >
            <span className="lg:hidden">{t.confirmation.trackThis}</span>
            <span className="max-lg:hidden">{t.confirmation.trackMyOrder}</span>
            <Icon name="arrowRight" className="h-5 w-5 max-lg:hidden" />
          </Link>

          {helpHref && <a
            href={shareHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-slate-200 bg-white px-6 text-base font-bold text-slate-800 lg:hidden"
          >
            <WhatsAppIcon className="h-5 w-5" />
            {t.confirmation.shareWhatsapp}
          </a>}

          {helpHref && <a
            href={helpHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full border border-slate-300 px-6 text-base font-bold text-slate-700 transition hover:bg-slate-100"
          >
            <WhatsAppIcon className="h-5 w-5" />
            {t.confirmation.whatsappUs}
          </a>}

          <Link
            href={path("/shop")}
            className="flex min-h-12 w-full items-center justify-center text-sm font-bold text-brand-700 hover:text-brand-800"
          >
            {t.confirmation.keepShopping}
          </Link>
          <Link href={path("/contact") + "#returns"} className="flex items-center justify-center lg:hidden">
            {t.returns.title}
          </Link>
        </div>
      </div>
    </div>
  );
}
