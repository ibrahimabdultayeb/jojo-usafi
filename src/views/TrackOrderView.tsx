"use client";

import { KeepFieldVisible } from "@/components/checkout/KeepFieldVisible";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { MobileDisclosure } from "@/components/ui/MobileDisclosure";
import { AlertIcon, Price } from "@/components/support/SupportParts";

import Link from "@/components/ui/LoadingLink";
import { useActionState, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { PendingContent } from "@/components/ui/Loader";
import { useFormStatus } from "react-dom";
import { Icon, type IconName } from "@/components/ui/Icon";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { useLocale } from "@/lib/i18n/client";
import { useWhatsAppLink } from "@/lib/ContactContext";
import { fill } from "@/lib/i18n";
import { trackOrderAction } from "@/lib/commerce/actions";
import { LAST_ORDER_KEY, RECEIPT_KEY, trackFromTab } from "@/lib/commerce/checkout-receipt";
import { emptyTrackState, orderItemName } from "@/lib/commerce/state";
import { withUnavailableFallback } from "@/lib/commerce/track-lookup";
import { trackStages, type StageMark } from "@/lib/commerce/track-stages";
import { firstTrackField, trackFieldErrors, type TrackErrors } from "@/lib/commerce/track-fields";
import type { OrderState } from "@/lib/domain/orders";
import "./support-pages.css";

/**
 * Real order lookup.
 *
 * The order number AND the phone that placed it are both required, and a
 * mismatch is answered exactly like a wrong number — otherwise knowing that
 * JU-000128 exists would be enough to read it, and every order in the shop
 * could be read by counting upward. The projection the server returns carries
 * nothing internal: no staff notes, no actor identities, no payment reference.
 *
 * Below 1024 px the page follows the approved mobile redesign (23 Dec 2026,
 * docs/design/mobile-redesign/): a short left-aligned title, the form on the page
 * (no box), the result as a stage timeline built only from the order's real state
 * (`track-stages.ts`, no times), and "What The Stages Mean" folded away. Styles:
 * `support-pages.css`. Laptops keep the layout drawn by the Tailwind classes.
 */

/**
 * No connection (audit S6a): in the browser a failed lookup becomes the "could not look
 * that up just now" answer instead of throwing to the error page, so the form and what was
 * typed stay. The server render keeps the server action itself, so the form still posts
 * normally if it is submitted before the page's JavaScript has loaded.
 */
const lookUpOrder = typeof window === "undefined" ? trackOrderAction : withUnavailableFallback(trackOrderAction);

/** Focus a field and bring it to the middle of the screen (clear of the header and bottom bar). */
function focusField(id: string) {
  requestAnimationFrame(() => {
    const input = document.getElementById(id);
    input?.focus({ preventScroll: true });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    input?.scrollIntoView({ block: "center", behavior: reduced ? "instant" : "smooth" });
  });
}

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
  // Phones and tablets (redesign): a found order REPLACES the form, as in the mockup, until
  // "Track Another Order". The form stays mounted, so what was typed is kept. Remembering the
  // result it was reopened for means the next lookup's result hides the form again.
  const [reopenedFor, setReopenedFor] = useState<typeof state | null>(null);
  const formOpen = !order || reopenedFor === state;
  // Field messages, as the report form and checkout: the page's own checks on submit (the server's
  // rules, `track-fields.ts`), shown under each field in the page's language with focus on the first,
  // instead of the browser's pop-up in the browser's language. A server "invalid phone" answer also
  // lands under the phone field, until the phone is edited.
  const [fieldErrors, setFieldErrors] = useState<TrackErrors>({});
  const [phoneEditedAfter, setPhoneEditedAfter] = useState<typeof state | null>(null);
  const invalidPhoneText = t.track.invalidPhone;
  const serverPhone = phoneInvalid && phoneEditedAfter !== state;
  const orderMessage = fieldErrors.orderNumber ? t.issue.orderRequired : null;
  const phoneMessage = fieldErrors.phone === "required" ? t.issue.phoneRequired
    : fieldErrors.phone === "phone" || serverPhone ? invalidPhoneText : null;
  function check(event: FormEvent<HTMLFormElement>) {
    const errors = trackFieldErrors({ orderNumber, phone });
    setFieldErrors(errors);
    const first = firstTrackField(errors);
    if (!first) return; // the lookup goes ahead as before
    event.preventDefault(); // React then does not run the form's action
    focusField(first === "orderNumber" ? "order-number" : "phone");
  }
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
    // The server's "not a Tanzanian number" is shown under the phone field: go there.
    else if (state.error === invalidPhoneText) focusField("phone");
    // Phones: a failed lookup must not sit hidden behind the dock.
    else if (state.error && window.matchMedia("(max-width: 1023.98px)").matches) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      errorRef.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "instant" : "smooth" });
    }
  }, [state, invalidPhoneText]);
  function trackAnother() {
    setReopenedFor(state);
    // After the form is back on screen: straight to the first field, with its text selected.
    requestAnimationFrame(() => {
      const field = document.getElementById("order-number") as HTMLInputElement | null;
      field?.focus();
      field?.select();
    });
  }

  const timeline: { icon: IconName; label: string; note: string }[] = [
    { icon: "check", label: t.track.stage1, note: t.track.stage1Note },
    { icon: "package", label: t.track.stage2, note: t.track.stage2Note },
    { icon: "truck", label: t.track.stage3, note: t.track.stage3Note },
    { icon: "wallet", label: t.track.stage4, note: t.track.stage4Note },
  ];
  const markWord: Record<StageMark, string> = {
    done: t.track.stageDone,
    now: t.track.stageNow,
    next: t.track.stageNext,
    problem: t.orderStatus.delivery_failed,
  };
  const stages = order ? trackStages(order.state) : null;
  const statusLabel = order ? t.orderStatus[order.state as OrderState] ?? order.state : "";
  const statusBad = order?.state === "cancelled" || order?.state === "delivery_failed";
  const help = helpHref ?? path("/contact");
  // "Order {order}" / "Agizo {order}": the words around the number, so phones can show the number alone.
  const [resultBefore = "", resultAfter = ""] = t.track.resultTitle.split("{order}");

  const field =
    "sp-input h-14 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-base font-semibold placeholder:text-slate-600 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100 user-invalid:border-red-500 user-invalid:bg-red-50 aria-invalid:border-red-600 aria-invalid:ring-1 aria-invalid:ring-red-600";
  // Under its field, as checkout ("mt-1.5 text-sm font-bold text-red-700") and the report form.
  const fieldMessage = (id: string, text: string | null) => text
    ? <p id={id} className="sp-msg mt-1.5 text-sm font-bold text-red-700"><AlertIcon className="lg:hidden" />{text}</p>
    : null;

  return (
    <div className="sp-page shell py-8 md:py-14">
      <KeepFieldVisible />
      {/* Phones and tablets: no breadcrumb (redesign). */}
      <div className="max-lg:hidden">
        <Breadcrumbs label={t.a11y.breadcrumb} links={[{ href: path("/"), label: t.shop.breadcrumbHome }]} current={t.track.title} />
      </div>
      <div className="sp-col mx-auto max-w-2xl">
        <header className="sp-head text-center">
          {/* Phones: the title already says this, so the badge only pushed the fields below the dock. */}
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-2 text-[11px] max-lg:hidden font-bold tracking-widest text-brand-700 uppercase">
            <Icon name="package" className="h-3.5 w-3.5" />
            {t.track.eyebrow}
          </span>
          <h1 className="sp-title mt-4 font-display text-3xl font-bold tracking-tight text-slate-900 md:text-5xl">
            {t.track.title}
          </h1>
          <p className="sp-sub mt-3 text-sm font-medium text-slate-500 md:text-base">{t.track.subtitle}</p>
        </header>

        {saved && !order && (
          <div className="sp-saved lg:hidden">
            <button type="button" disabled={checking}
              onClick={() => { setOrderNumber(saved.order); setPhone(saved.phone); setAutoCheck(true); }}
              className="sp-btn sp-btn-second sp-btn-block">
              {fill(t.track.checkSaved, { order: saved.order })}
            </button>
            <div className="sp-saved-row">
              <p>{t.track.savedHint}</p>
              <button type="button" onClick={forgetSaved} className="sp-btn sp-btn-third">{t.track.forgetSaved}</button>
            </div>
          </div>
        )}

        <form
          ref={formRef}
          action={formAction}
          noValidate
          onSubmit={check}
          className={`sp-form mt-8 space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-7 ${formOpen ? "" : "sp-off"}`}
        >
          <input type="hidden" name="locale" value={locale} />
          <div className="sp-field">
            <label htmlFor="order-number" className="sp-label mb-1.5 block text-sm font-bold text-slate-900">
              {t.track.orderNumber}
            </label>
            <input
              id="order-number"
              name="orderNumber"
              value={orderNumber}
              maxLength={40} disabled={checking}
              onChange={(event) => {
                setOrderNumber(event.target.value);
                if (fieldErrors.orderNumber) setFieldErrors(current => ({ ...current, orderNumber: undefined }));
              }}
              required
              inputMode="text"
              autoComplete="off"
              placeholder={t.track.orderNumberPlaceholder}
              aria-invalid={orderMessage ? true : undefined}
              aria-describedby={orderMessage ? "track-order-error track-order-help" : "track-order-help"}
              className={field}
            />
            {fieldMessage("track-order-error", orderMessage)}
            <p id="track-order-help" className="sp-help mt-1.5 text-sm font-medium text-slate-600 lg:hidden">
              {t.track.orderNumberHelp}
            </p>
          </div>

          <div className="sp-field">
            <label htmlFor="phone" className="sp-label mb-1.5 block text-sm font-bold text-slate-900">
              {t.track.phone}
            </label>
            <input
              id="phone"
              aria-invalid={phoneMessage ? true : undefined}
              aria-describedby={phoneMessage ? "track-phone-error track-phone-help" : "track-phone-help"}
              name="phone"
              value={phone}
              maxLength={32} disabled={checking}
              onChange={(event) => {
                setPhone(event.target.value);
                setPhoneEditedAfter(state);
                if (fieldErrors.phone) setFieldErrors(current => ({ ...current, phone: undefined }));
              }}
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder={t.track.phonePlaceholder}
              className={field}
            />
            {fieldMessage("track-phone-error", phoneMessage)}
            <p id="track-phone-help" className="sp-help mt-1.5 text-xs max-lg:text-sm font-medium text-slate-600">{t.track.phoneHelp}</p>
          </div>

          <TrackButton label={t.track.submit} checking={t.track.checking} />

          {/* Not found and offline (the lookup's own answers). A bad phone is shown under its field. */}
          {!checking && state.error && !phoneInvalid && (
            <div
              ref={errorRef}
              className="sp-alert fade-in scroll-mb-[calc(var(--bottom-bar-h,0px)+env(safe-area-inset-bottom)+16px)] rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-900"
            >
              <p id="track-error" role="alert" className="sp-msg"><AlertIcon className="lg:hidden" />{state.error}</p>
              {/* Phones: a clear way to try again, back at the field that needs checking. "Need Help?"
                  is the page's own link just below, so it is not repeated here. */}
              <div className="sp-alert-actions mt-3 lg:hidden">
                {state.error === t.track.unavailable ? (
                  <button type="button" onClick={() => formRef.current?.requestSubmit()} className="sp-btn sp-btn-second">
                    {t.track.retryAgain}
                  </button>
                ) : (
                  <button type="button" onClick={() => {
                    const target = document.getElementById("order-number") as HTMLInputElement | null;
                    target?.focus();
                    target?.select();
                  }} className="sp-btn sp-btn-second">
                    {t.track.retryEdit}
                  </button>
                )}
              </div>
            </div>
          )}
        </form>

        {order && stages && (
          <section
            data-qa-anchor="track-result" ref={resultRef} tabIndex={-1}
            aria-labelledby="track-result-title"
            className={`sp-card sp-enter fade-in mt-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-7 ${formOpen ? "sp-off" : ""}`}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              {/* Phones and tablets show just the number, as the mockup; "Order" stays for screen readers. */}
              <h2 id="track-result-title" className="sp-h2 font-display text-xl font-bold text-slate-900">
                <span className="max-lg:sr-only">{resultBefore}</span>{order.order_number}<span className="max-lg:sr-only">{resultAfter}</span>
              </h2>
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-black tracking-wide text-brand-700 uppercase max-lg:hidden">
                {statusLabel}
              </span>
            </div>

            {/* Phones and tablets: the status, then the stage timeline (real state only, no times). */}
            <p className="sp-status lg:hidden" data-tone={statusBad ? "bad" : undefined}>{t.track.status}: <b>{statusLabel}</b></p>
            {stages.cancelled ? (
              <p className="sp-note lg:hidden">{t.track.cancelledNote}</p>
            ) : (
              <ol className="sp-tl lg:hidden">
                {timeline.map((stage, i) => {
                  const mark = stages.marks[i];
                  return (
                    <li key={stage.label} data-mark={mark} aria-current={mark === "now" || mark === "problem" ? "step" : undefined}>
                      <span className="sp-dot" aria-hidden="true">
                        {mark === "done" && <Icon name="check" />}
                        {mark === "problem" && <AlertIcon />}
                      </span>
                      <div>
                        <span className="sp-tl-label">{stage.label}<span className="sr-only">, {markWord[mark]}</span></span>
                        <span className="sp-tl-note">{mark === "problem" ? t.orderStatus.delivery_failed : stage.note}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="sp-order">
              <h3 className="sp-h3 lg:hidden">{t.track.itemsTitle}</h3>
              <AnimatedList as="ul" className="sp-lines mt-5 space-y-2.5 border-b border-slate-100 pb-4">
                {order.items.map((item) => (
                  <li key={item.sku} className="flex justify-between gap-3 text-sm">
                    <span className="sp-line-name min-w-0 wrap-anywhere font-semibold text-slate-600">
                      <span className="text-slate-900">{item.quantity}×</span> {orderItemName(item.product_name, item)}{" "}
                      <span className="sp-pack text-slate-600">{item.pack_size}</span>
                    </span>
                    <span className="shrink-0 font-black whitespace-nowrap text-slate-900">
                      <Price amount={item.line_total_tzs} />
                    </span>
                  </li>
                ))}
              </AnimatedList>

              <dl className="sp-sum mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between gap-3 text-base">
                  <dt className="font-bold text-slate-900">{t.track.totalLabel}</dt>
                  <dd className="font-black text-slate-900"><Price amount={order.total_tzs} large /></dd>
                </div>
                <div className="sp-where">
                  <dt className="text-xs max-lg:text-sm font-bold text-slate-600">{t.track.deliveryLabel}</dt>
                  <dd className="font-bold text-slate-900">
                    {order.delivery_zone_name}
                    <span className="block font-semibold text-slate-600">
                      {order.delivery_address}
                    </span>
                  </dd>
                </div>
              </dl>
            </div>

            <button type="button" onClick={trackAnother} className="sp-btn sp-btn-third mt-2 lg:hidden">{t.track.another}</button>
          </section>
        )}

        {/* Phones and tablets: folded away in a white card. Laptops: the heading and the four cards, as before. */}
        <MobileDisclosure title={t.track.stagesTitle} className="sp-card sp-card-folds mt-10">
          <h2 className="font-display text-lg font-bold text-slate-900 max-lg:hidden md:text-xl">
            {t.track.stagesTitle}
          </h2>
          <AnimatedList as="ol" className="sp-tl mt-4 space-y-3">
            {timeline.map((stage, i) => (
              <li
                key={stage.label}
                className="flex items-start gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <span className="sp-dot lg:hidden" aria-hidden="true" />
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 max-lg:hidden">
                  <Icon name={stage.icon} className="h-5 w-5" />
                </span>
                <div>
                  <p className="sp-tl-label font-display text-sm font-bold text-slate-900 md:text-base">
                    <span className="mr-2 text-slate-500 max-lg:hidden">{i + 1}</span>
                    {stage.label}
                  </p>
                  <p className="sp-tl-note mt-0.5 text-sm font-medium text-slate-500">{stage.note}</p>
                </div>
              </li>
            ))}
          </AnimatedList>
        </MobileDisclosure>

        {/* Phones and tablets: one quiet way to ask for help (WhatsApp when set up, otherwise Contact). */}
        <HelpLink href={help} external={!!helpHref} className="sp-btn sp-btn-third mt-2 lg:hidden">
          <Icon name="message" />{t.track.needHelp}
        </HelpLink>

        {/* Laptops: the WhatsApp help box, as before. */}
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

        <p className="mt-6 text-center text-sm font-semibold text-slate-500 max-lg:hidden">
          <Link href={path("/shop")} className="text-brand-700 hover:text-brand-800">
            {t.track.backToShopping}
          </Link>
        </p>
      </div>
    </div>
  );
}

/** Help: WhatsApp when the shop set it up (a new tab), otherwise the Contact page. */
function HelpLink({ href, external, className, children }: { href: string; external: boolean; className: string; children: ReactNode }) {
  return external
    ? <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
    : <Link href={href} className={className}>{children}</Link>;
}

function TrackButton({ label, checking }: { label: string; checking: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="sp-btn sp-btn-block storefront-action flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-6 font-display text-base font-bold text-white shadow-lg transition-colors hover:bg-brand-600 disabled:opacity-60"
    >
      <PendingContent pending={pending}>{label}<Icon name="arrowRight" className="h-5 w-5 max-lg:hidden" /></PendingContent>
      <span className="sr-only" role="status">{pending ? checking : ""}</span>
    </button>
  );
}
