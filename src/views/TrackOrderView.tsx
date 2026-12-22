"use client";

import { KeepFieldVisible } from "@/components/checkout/KeepFieldVisible";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { AnimatedList } from "@/components/ui/AnimatedList";


import Link from "@/components/ui/LoadingLink";
import { useActionState, useEffect, useRef, useState } from "react";
import { PendingContent } from "@/components/ui/Loader";
import { useFormStatus } from "react-dom";
import { Icon, type IconName } from "@/components/ui/Icon";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { useLocale } from "@/lib/i18n/client";
import { useWhatsAppLink } from "@/lib/ContactContext";
import { formatPrice } from "@/lib/format";
import { fill } from "@/lib/i18n";
import { trackOrderAction } from "@/lib/commerce/actions";
import { LAST_ORDER_KEY, RECEIPT_KEY, trackFromTab } from "@/lib/commerce/checkout-receipt";
import { emptyTrackState } from "@/lib/commerce/state";
import { withUnavailableFallback } from "@/lib/commerce/track-lookup";
import type { OrderState } from "@/lib/domain/orders";

/**
 * Real order lookup.
 *
 * The order number AND the phone that placed it are both required, and a
 * mismatch is answered exactly like a wrong number — otherwise knowing that
 * JU-000128 exists would be enough to read it, and every order in the shop
 * could be read by counting upward. The projection the server returns carries
 * nothing internal: no staff notes, no actor identities, no payment reference.
 */

/**
 * No connection (audit S6a): in the browser a failed lookup becomes the "could not look
 * that up just now" answer instead of throwing to the error page, so the form and what was
 * typed stay. The server render keeps the server action itself, so the form still posts
 * normally if it is submitted before the page's JavaScript has loaded.
 */
const lookUpOrder = typeof window === "undefined" ? trackOrderAction : withUnavailableFallback(trackOrderAction);

export function TrackOrderView() {
  const { t, path, locale } = useLocale();
  const helpHref = useWhatsAppLink(t.support.trackHelpMessage);
  const [state, formAction, checking] = useActionState(lookUpOrder, emptyTrackState);
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const order = checking ? null : state.order;
  const phoneInvalid = !checking && state.error === t.track.invalidPhone;
  const resultRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  // Keep lookup details in this tab only, including on larger screens.
  const [saved, setSaved] = useState<{ order: string; phone: string } | null>(null);
  const [autoCheck, setAutoCheck] = useState(false);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search).get("order")?.toUpperCase().slice(0, 40) ?? "";
    if (query) setOrderNumber(query);
    // Retire the old automatic device-wide cache. The checkout opt-in is separate.
    try { window.localStorage.removeItem(LAST_ORDER_KEY); } catch { /* storage may be blocked */ }
    try {
      const lookup = trackFromTab(window.sessionStorage, query);
      if (!lookup) return;
      setSaved({ order: lookup.order, phone: lookup.phone });
      if (lookup.autoCheck) {
        setPhone(lookup.phone);
        setAutoCheck(true);
      }
    } catch { /* Manual lookup still works. */ }
  }, []);
  useEffect(() => {
    if (!state.order) return;
    try {
      const next = { order: state.order.order_number, phone };
      window.sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(next));
      setSaved(next);
    } catch { /* storage may be blocked */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.order]);
  useEffect(() => {
    if (autoCheck && orderNumber && phone) { setAutoCheck(false); formRef.current?.requestSubmit(); }
  }, [autoCheck, orderNumber, phone]);
  function forgetSaved() {
    try {
      window.sessionStorage.removeItem(LAST_ORDER_KEY);
      window.sessionStorage.removeItem(RECEIPT_KEY);
    } catch { /* ignore */ }
    setSaved(null);
  }
  useEffect(() => {
    if (state.order) resultRef.current?.focus();
    // Phones: a failed lookup must not sit hidden behind the dock.
    else if (state.error && window.matchMedia("(max-width: 1023.98px)").matches) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      errorRef.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "instant" : "smooth" });
    }
  }, [state]);

  const timeline: { icon: IconName; label: string; note: string }[] = [
    { icon: "check", label: t.track.stage1, note: t.track.stage1Note },
    { icon: "package", label: t.track.stage2, note: t.track.stage2Note },
    { icon: "truck", label: t.track.stage3, note: t.track.stage3Note },
    { icon: "wallet", label: t.track.stage4, note: t.track.stage4Note },
  ];

  const field =
    "h-14 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-base font-semibold placeholder:text-slate-600 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100 user-invalid:border-red-500 user-invalid:bg-red-50";

  return (
    <div className="shell py-8 md:py-14">
      <KeepFieldVisible />
      <Breadcrumbs label={t.a11y.breadcrumb} links={[{ href: path("/"), label: t.shop.breadcrumbHome }]} current={t.track.title} />
      <div className="mx-auto max-w-2xl">
        <header className="text-center">
          {/* Phones: the title already says this, so the badge only pushed the fields below the dock. */}
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-2 text-[11px] max-lg:hidden font-bold tracking-widest text-brand-700 uppercase">
            <Icon name="package" className="h-3.5 w-3.5" />
            {t.track.eyebrow}
          </span>
          <h1 className="mt-4 max-lg:mt-0 font-display text-3xl font-bold tracking-tight text-slate-900 md:text-5xl">
            {t.track.title}
          </h1>
          <p className="mt-3 text-sm font-medium text-slate-500 md:text-base">{t.track.subtitle}</p>
        </header>

        {saved && !order && (
          <div className="mt-6 rounded-3xl border border-brand-200 bg-brand-50 p-4 lg:hidden">
            <button type="button" disabled={checking}
              onClick={() => { setOrderNumber(saved.order); setPhone(saved.phone); setAutoCheck(true); }}
              className="flex min-h-14 w-full items-center justify-center rounded-full bg-slate-900 px-6 font-display text-base font-bold text-white disabled:opacity-60">
              {fill(t.track.checkSaved, { order: saved.order })}
            </button>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-700">{t.track.savedHint}</p>
              <button type="button" onClick={forgetSaved} className="min-h-11 shrink-0 px-2 text-base font-bold text-brand-700 underline">{t.track.forgetSaved}</button>
            </div>
          </div>
        )}

        <form
          ref={formRef}
          action={formAction}
          className="mt-8 max-lg:mt-5 space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-7"
        >
          <input type="hidden" name="locale" value={locale} />
          <div>
            <label htmlFor="order-number" className="mb-1.5 block text-sm font-bold text-slate-900">
              {t.track.orderNumber}
            </label>
            <input
              id="order-number"
              name="orderNumber"
              value={orderNumber}
              maxLength={40} disabled={checking}
              onChange={(event) => setOrderNumber(event.target.value)}
              required
              inputMode="text"
              autoComplete="off"
              placeholder={t.track.orderNumberPlaceholder}
              aria-describedby="track-order-help"
              className={field}
            />
            <p id="track-order-help" className="mt-1.5 text-sm font-medium text-slate-600 lg:hidden">
              {t.track.orderNumberHelp}{" "}
              <HelpLink href={helpHref ?? path("/contact")} external={!!helpHref} label={t.track.needHelp} />
            </p>
          </div>

          <div>
            <label htmlFor="phone" className="mb-1.5 block text-sm font-bold text-slate-900">
              {t.track.phone}
            </label>
            <input
              id="phone"
              aria-invalid={phoneInvalid || undefined}
              aria-describedby={phoneInvalid ? "track-phone-help track-error" : "track-phone-help"}
              name="phone"
              value={phone}
              maxLength={32} disabled={checking}
              onChange={(event) => setPhone(event.target.value)}
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder={t.track.phonePlaceholder}
              className={field}
            />
            <p id="track-phone-help" className="mt-1.5 text-xs max-lg:text-sm font-medium text-slate-600">{t.track.phoneHelp}</p>
          </div>

          <TrackButton label={t.track.submit} checking={t.track.checking} />

          {!checking && state.error && (
            <div
              ref={errorRef}
              className="fade-in scroll-mb-[calc(var(--bottom-bar-h,0px)+env(safe-area-inset-bottom)+16px)] rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-900"
            >
              <p id="track-error" role="alert">{state.error}</p>
              {/* Phones: a clear way to try again, back at the field that needs checking. */}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 lg:hidden">
                {state.error === t.track.unavailable ? (
                  <button type="button" onClick={() => formRef.current?.requestSubmit()}
                    className="inline-flex min-h-11 items-center rounded-full bg-red-900 px-5 text-base font-bold text-white">
                    {t.track.retryAgain}
                  </button>
                ) : (
                  <button type="button" onClick={() => {
                    const target = document.getElementById(phoneInvalid ? "phone" : "order-number") as HTMLInputElement | null;
                    target?.focus();
                    target?.select();
                  }}
                    className="inline-flex min-h-11 items-center rounded-full bg-red-900 px-5 text-base font-bold text-white">
                    {t.track.retryEdit}
                  </button>
                )}
                <HelpLink href={helpHref ?? path("/contact")} external={!!helpHref} label={t.track.needHelp} tone="error" />
              </div>
            </div>
          )}
        </form>

        {order && (
          <section
            data-qa-anchor="track-result" ref={resultRef} tabIndex={-1}
            className="fade-in mt-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-7"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-slate-900">
                {fill(t.track.resultTitle, { order: order.order_number })}
              </h2>
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-black tracking-wide text-brand-700 uppercase">
                {t.orderStatus[order.state as OrderState]}
              </span>
            </div>

            <AnimatedList as="ul" className="mt-5 space-y-2.5 border-b border-slate-100 pb-4">
              {order.items.map((item) => (
                <li key={item.sku} className="flex justify-between gap-3 text-sm">
                  <span className="min-w-0 font-semibold text-slate-600">
                    <span className="text-slate-900">{item.quantity}×</span> {item.product_name}{" "}
                    <span className="text-slate-600">{item.pack_size}</span>
                  </span>
                  <span className="shrink-0 font-black whitespace-nowrap text-slate-900">
                    {formatPrice(item.line_total_tzs)}
                  </span>
                </li>
              ))}
            </AnimatedList>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-3 text-base">
                <dt className="font-bold text-slate-900">{t.track.totalLabel}</dt>
                <dd className="font-black text-slate-900">{formatPrice(order.total_tzs)}</dd>
              </div>
              <div>
                <dt className="text-xs max-lg:text-sm font-bold text-slate-600">{t.track.deliveryLabel}</dt>
                <dd className="font-bold text-slate-900">
                  {order.delivery_zone_name}
                  <span className="block font-semibold text-slate-600">
                    {order.delivery_address}
                  </span>
                </dd>
              </div>
            </dl>
          </section>
        )}

        {/* Phones: the help route comes before the stage explanations. Laptops keep the original order. */}
        <div className="max-lg:flex max-lg:flex-col">
        <section className="mt-10">
          <h2 className="font-display text-lg font-bold text-slate-900 md:text-xl">
            {t.track.stagesTitle}
          </h2>
          <AnimatedList as="ol" className="mt-4 space-y-3">
            {timeline.map((stage, i) => (
              <li
                key={stage.label}
                className="flex items-start gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                  <Icon name={stage.icon} className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-sm font-bold text-slate-900 md:text-base">
                    <span className="mr-2 text-slate-500">{i + 1}</span>
                    {stage.label}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-slate-500">{stage.note}</p>
                </div>
              </li>
            ))}
          </AnimatedList>
        </section>

        {/* Phones get this help beside the order-number hint instead. */}
        {helpHref && <div className="mt-8 flex flex-col gap-3 rounded-3xl bg-slate-50 p-5 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left max-lg:hidden">

          <p className="text-sm font-semibold text-slate-600">{t.track.helpText}</p>
          <a
            href={helpHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-sm font-bold text-white transition-[filter] hover:brightness-95"
          >
            <WhatsAppIcon className="h-5 w-5" />
            {t.track.helpCta}
          </a>
        </div>}
        </div>

        <p className="mt-6 text-center text-sm font-semibold text-slate-500">
          <Link href={path("/shop")} className="text-brand-700 hover:text-brand-800 max-lg:inline-flex max-lg:min-h-11 max-lg:items-center">
            {t.track.backToShopping}
          </Link>
        </p>
      </div>
    </div>
  );
}

/** Phones: help next to the hint or error — WhatsApp when the shop set it up, otherwise the Contact page. */
function HelpLink({ href, external, label, tone = "hint" }: { href: string; external: boolean; label: string; tone?: "hint" | "error" }) {
  // In the hint it stays inline text (the padding widens the tap area to ~44 px without
  // stretching the line); in the error box it is a 44 px row item beside the retry button.
  const className = tone === "error"
    ? "inline-flex min-h-11 items-center text-base font-bold text-red-900 underline underline-offset-2"
    : "py-3 font-bold text-brand-700 underline underline-offset-2";
  return external
    ? <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{label}</a>
    : <Link href={href} className={className}>{label}</Link>;
}

function TrackButton({ label, checking }: { label: string; checking: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="storefront-action flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-6 font-display text-base font-bold text-white shadow-lg transition-colors hover:bg-brand-600 disabled:opacity-60"
    >
      <PendingContent pending={pending}>{label}<Icon name="arrowRight" className="h-5 w-5" /></PendingContent>
      <span className="sr-only" role="status">{pending ? checking : ""}</span>
    </button>
  );
}
