"use client";

import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { ProductPhoto } from "@/components/product/ProductPhoto";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import { ArrowSwap } from "@/components/ui/ArrowSwap";
import { KeepFieldVisible } from "@/components/checkout/KeepFieldVisible";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { TimeWheel } from "@/components/ui/TimeWheel";
import { notesWithTimeLimit, splitDeliveryTime, withDeliveryTime } from "@/lib/commerce/delivery-time";
import { AnimatedList } from "@/components/ui/AnimatedList";
import Link from "@/components/ui/LoadingLink";
import { useEffect, useMemo, useRef, useState } from "react";
import GlideSelect from "@/components/ui/GlideSelect";
import { Spinner } from "@/components/ui/Spinner";
import { PendingContent } from "@/components/ui/Loader";
import { CartNotice } from "@/components/cart/CartNotice";
import { Icon } from "@/components/ui/Icon";
import { track } from "@/lib/analytics/tracker";
import { useCart } from "@/lib/cart";
import { productName } from "@/lib/catalogue/format";
import { formatPrice } from "@/lib/format";
import { fill } from "@/lib/i18n";
import { localePath } from "@/lib/i18n/config";
import { useLocale } from "@/lib/i18n/client";
import { placeOrderAction, quoteAction } from "@/lib/commerce/actions";
import { attemptOutcome, saveAttempt, loadAttempt, probeStorage, prepareAttempt, readIntent, dispatchAttempt, clearAttempt, type CheckoutAttempt } from "@/lib/commerce/attempt-client";
import { checkoutAttemptFeedback } from "@/lib/commerce/attempt-presentation";
import { readReceipt, saveReceipt, type Receipt } from "@/lib/commerce/checkout-receipt";
import { allowedStep, DRAFT_KEY, historyStep, readDraft, type CheckoutStep } from "@/lib/commerce/checkout-draft";
import { checkoutFields, contactFields, deliveryFields, validateFields, type CheckoutField, type FieldErrors } from "@/lib/commerce/checkout-fields";
import { emptyCheckoutState } from "@/lib/commerce/state";
import type { CartLine, CheckoutZone, Quote } from "@/lib/commerce/checkout";
import { useShowroomMotion } from "@/components/layout/ShowroomMotion";
import { deliveryCheckIssue } from "@/lib/commerce/delivery-check";
import { OrderRecovery } from "@/components/checkout/OrderRecovery";
import { canRecover, rememberSubmission, submittedTotal, SUBMITTED_KEY } from "@/lib/commerce/checkout-recovery";
import { OrderPrice, OrderReceived } from "@/components/checkout/OrderReceived";
import { CheckoutBar } from "@/components/checkout/CheckoutBar";
import { TimeChips } from "@/components/checkout/TimeChips";

const REMEMBER_KEY = "jojo-usafi.checkout-details.v1";

/**
 * Guest checkout. No account, four required fields, one button.
 *
 * THE MONEY ON THIS SCREEN IS NOT THIS SCREEN'S OPINION. The cart knows SKUs
 * and quantities; every figure shown here comes back from `quoteAction`, which
 * prices the basket inside PostgreSQL. If a price moved while the basket sat
 * open, the shopper sees today's price before they commit, not after.
 *
 * The same is true of stock: the quote reports what is actually available, and
 * a line that cannot be filled says so by name and by number rather than as a
 * generic failure.
 */

interface CheckoutViewProps {
  zones: CheckoutZone[];
}

export function CheckoutView({ zones }: CheckoutViewProps) {
  const { items, count, subtotal, hydrated, clear } = useCart();
  const { t, path, locale } = useLocale();
  const { brandsById } = useCatalogue();

  const { reduced } = useShowroomMotion();
  const errorRef = useRef<HTMLDivElement>(null);
  const [submittedAmount, setSubmittedAmount] = useState<number | null>(null);

  const [zoneSlug, setZoneSlug] = useState("");
  const [time, setTime] = useState("");
  const [details, setDetails] = useState({ fullName: "", phone: "", email: "", address: "", instructions: "" });
  const [paymentPreference, setPaymentPreference] = useState("cash_on_delivery");
  // Phones: three steps, opt-in "remember my details" (local to this phone).
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [done, setDone] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [focusField, setFocusField] = useState<CheckoutField | null>(null);
  const [remember, setRemember] = useState(false);
  const [prefilled, setPrefilled] = useState(false);
  const [quoteAttempt, setQuoteAttempt] = useState(0);
  const [state, setState] = useState(emptyCheckoutState);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const inFlight = useRef(false);
  const [attempt, setAttempt] = useState<CheckoutAttempt | null>(null);
  const [storageReady, setStorageReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [newOrderChosen, setNewOrderChosen] = useState(false);
  useEffect(() => {
    try {
      probeStorage(window.sessionStorage);
      const saved = loadAttempt(window.sessionStorage);
      setAttempt(saved);
      if (!saved && location.hash === "#received") {
        const completed = readReceipt(window.sessionStorage);
        if (completed) {
          setReceipt(completed);
          setStorageReady(true);
          return;
        }
      }
      const draft = readDraft(window.sessionStorage);
      // A copied step URL without this tab's draft starts a fresh checkout.
      if (!draft && !saved && historyStep(location.hash) !== 1) {
        history.replaceState({ ...history.state, checkoutStep: 1 }, "", location.pathname + location.search);
      }
      // A language change replaces the current document. Older entries still
      // point to the former language. Keep Back/Forward in the chosen language.
      if (draft && history.state?.checkoutStep && draft.locale !== locale && !saved) {
        location.replace(localePath(draft.locale, "/checkout") + location.search + location.hash);
        return;
      }
      // A pending order always wins over a draft. Only a confirmed rejection can be edited.
      if (saved && (saved.status !== "correctable" || !draft)) {
        setSubmittedAmount(submittedTotal(window.sessionStorage, saved));
        const { fullName, phone, email, address, instructions } = saved.intent;
        const restored = splitDeliveryTime(instructions);
        setTime(restored.time);
        setDetails({ fullName, phone, email, address, instructions: restored.notes });
        setZoneSlug(saved.intent.zoneSlug);
        setPaymentPreference(saved.intent.paymentPreference);
        setDone([true, true, false]);
        setStep(saved.status === "correctable" ? 1 : 3);
      } else if (draft) {
        setDetails(draft.details);
        setTime(draft.time);
        setRemember(draft.remember);
        try { setPrefilled(draft.remember && !!localStorage.getItem(REMEMBER_KEY)); } catch { /* optional */ }
        const available = zones.some(zone => zone.slug === draft.zoneSlug);
        if (draft.zoneSlug && !available) {
          draft.zoneSlug = "";
          draft.errors.zoneSlug = "zoneSlug";
        }
        setZoneSlug(draft.zoneSlug);
        setPaymentPreference(draft.paymentPreference);
        setErrors(draft.errors);
        const step = allowedStep(historyStep(location.hash), draft);
        setDone([step > 1, step === 3, false]);
        setStep(step);
      }
      setStorageReady(true);
    } catch { setStorageError(true); }
  }, [locale, zones]);

  useEffect(() => {
    if (!window.matchMedia("(max-width: 1023.98px)").matches) return;
    try {
      if (readDraft(window.sessionStorage) || loadAttempt(window.sessionStorage)) return;
      const raw = window.localStorage.getItem(REMEMBER_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<typeof details>;
      setDetails((previous) =>
        previous.fullName || previous.phone || previous.address || previous.email
          ? previous
          : { ...previous, fullName: saved.fullName ?? "", phone: saved.phone ?? "", email: saved.email ?? "", address: saved.address ?? "" });
      setRemember(true);
      setPrefilled(true);
    } catch { /* unreadable storage is simply ignored */ }
  }, []);

  // Only the tab holds a draft. Never write the initial empty form over a
  // restored one, or overwrite an unresolved attempt with an editable snapshot.
  useEffect(() => {
    if (!storageReady || !hydrated || !count || receipt || state.placed || (attempt && attempt.status !== "correctable")) return;
    try {
      window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify({
        locale, details, zoneSlug, time, paymentPreference, remember, errors,
      }));
    } catch { /* prepareAttempt still checks storage before any order can be sent. */ }
  }, [storageReady, hydrated, count, receipt, state.placed, attempt, locale, details, zoneSlug, time, paymentPreference, remember, errors]);

  useEffect(() => {
    // A page revived by Back may predate a change of language or a completed
    // order. Read the current tab's records again before enabling the form.
    const resume = (event: PageTransitionEvent) => { if (event.persisted) location.reload(); };
    window.addEventListener("pageshow", resume);
    return () => window.removeEventListener("pageshow", resume);
  }, []);

  useEffect(() => {
    if (!storageReady || receipt || state.placed || (attempt && attempt.status !== "correctable")) return;
    const pathname = location.pathname;
    // A full document replacement loses history.state, but the URL fragment
    // still identifies this step. Store only its number in browser history.
    const initial = historyStep(location.hash);
    if (history.state?.checkoutStep !== initial) {
      history.replaceState({ ...history.state, checkoutStep: initial }, "");
    }
    function navigate() {
      if (pathname !== location.pathname) return;
      const draft = readDraft(window.sessionStorage);
      if (!draft) return;
      const requested = historyStep(location.hash);
      const target = allowedStep(requested, draft);
      if (target < requested && history.state?.checkoutStep === requested) {
        history.go(target - requested);
        return;
      }
      setStep(target);
      setDone([target > 1, target === 3, false]);
      requestAnimationFrame(() => {
        document.getElementById("step-" + target)?.scrollIntoView({ block: "start", behavior: "instant" });
      });
    }
    window.addEventListener("popstate", navigate);
    return () => window.removeEventListener("popstate", navigate);
  }, [storageReady, attempt, receipt, state.placed]);

  useEffect(() => {
    if (!focusField || placingOrder) return;
    const input = document.getElementById(focusField);
    input?.focus({ preventScroll: true });
    input?.scrollIntoView({ block: "center", behavior: "instant" });
    setFocusField(null);
  }, [focusField, placingOrder]);

  async function submit(data: FormData | null, mode: "draft" | "recover" = "draft", automatic = false) {
    if (inFlight.current || !storageReady) return;
    inFlight.current = true;
    setPlacingOrder(true);
    try {
      const stored = loadAttempt(window.sessionStorage);
      if (mode === "recover" && !canRecover(window.sessionStorage, attempt, stored, automatic)) return;
      if (mode === "draft" && (stored?.key !== attempt?.key || (stored && stored.status !== "correctable"))) return;
      const intent = mode === "recover" ? stored!.intent : readIntent(data!);
      const saved = prepareAttempt(window.sessionStorage, intent, () => crypto.randomUUID(), mode);
      setAttempt(saved);
      if (mode === "draft" && quote) {
        setSubmittedAmount(quote.total_tzs);
        rememberSubmission(window.sessionStorage, saved.key, quote.total_tzs);
      }
      // The shopper has submitted. Even a drop before the first byte leaves
      // must retain the original key and original form for reconnection.
      if (!navigator.onLine) {
        setState({ ...emptyCheckoutState, attemptKey: saved.key, code: "CHECKOUT_UNCERTAIN" });
        return;
      }
      const response = await dispatchAttempt(placeOrderAction, saved);
      // A late response must not overwrite a separately chosen new order.
      try {
        if (loadAttempt(window.sessionStorage)?.key !== saved.key) return;
      } catch {
        // A known success must still render if storage becomes unavailable.
        if (!response.placed) throw new Error("Recovery storage unavailable");
      }
      const next = attemptOutcome(saved, response);
      if (!response.placed) saveAttempt(window.sessionStorage, next);
      if (response.code !== "CHECKOUT_UNCERTAIN") {
        try { window.sessionStorage.removeItem(SUBMITTED_KEY); } catch { /* A confirmed result still wins. */ }
      }
      setAttempt(next);
      if (response.code === "VALIDATION_ERROR" && response.fieldErrors && showErrors(response.fieldErrors)) {
        setState(emptyCheckoutState);
        return;
      }
      setState(response);
    } catch { setStorageReady(false); setStorageError(true); }
    finally { inFlight.current = false; setPlacingOrder(false); }
  }

  function chooseNewOrder() {
    if (inFlight.current || attempt?.status !== "conflict") return;
    try {
      clearAttempt(window.sessionStorage, attempt.key);
      setAttempt(null);
      setState(emptyCheckoutState);
      setNewOrderChosen(true);
      moveTo(1);
      setFocusField("fullName");
    } catch { setStorageReady(false); setStorageError(true); }
  }

  const cartField = JSON.stringify(items.map((item) => ({ sku: item.product.sku, quantity: item.quantity })));
  const quoteRequest = useMemo(
    () => ({ lines: JSON.parse(cartField) as CartLine[], zoneSlug: zoneSlug || null, attempt: quoteAttempt }),
    [cartField, zoneSlug, quoteAttempt],
  );
  const [quoted, setQuoted] = useState<{ request: typeof quoteRequest; result: Quote | null } | null>(null);
  const currentQuote = quoted?.request === quoteRequest ? quoted : null;
  const quote = currentQuote?.result ?? null;
  const recovering = attempt && attempt.status !== "correctable";
  const needsQuote = storageReady && hydrated && items.length > 0 && !recovering && !receipt && !state.placed;
  const quoting = needsQuote && !currentQuote;
  const checkIssue = needsQuote ? deliveryCheckIssue(zoneSlug, currentQuote?.result) : null;

  function retryQuote() {
    setQuoteAttempt(value => value + 1);
  }

  useEffect(() => {
    if (!checkIssue && !quoting) return;
    window.addEventListener("online", retryQuote);
    return () => window.removeEventListener("online", retryQuote);
  }, [checkIssue, quoting]);

  function changeDetail(field: keyof typeof details, value: string) {
    clearIfCorrected(field, field === "instructions" ? withDeliveryTime(value, time) : value);
    setDetails((previous) => ({ ...previous, [field]: value }));
  }

  // Re-price whenever the basket or the area changes. The server is asked; the
  // browser never computes a total it then asks somebody to agree to.
  useEffect(() => {
    if (!needsQuote) return;

    let cancelled = false;
    // Quotes are read-only: a slow request can safely time out and be retried.
    const deadline = setTimeout(() => {
      cancelled = true;
      setQuoted({ request: quoteRequest, result: null });
    }, 20000);
    quoteAction(quoteRequest.lines, quoteRequest.zoneSlug)
      .then((result) => {
        clearTimeout(deadline);
        if (!cancelled) setQuoted({ request: quoteRequest, result });
      })
      .catch(() => {
        clearTimeout(deadline);
        if (!cancelled) setQuoted({ request: quoteRequest, result: null });
      });
    return () => {
      cancelled = true;
      clearTimeout(deadline);
    };
  }, [needsQuote, quoteRequest]);

  useEffect(() => {
    if (!state.error || recovering) return;
    setQuoteAttempt((attempt) => attempt + 1);
    errorRef.current?.focus({ preventScroll: true });
    errorRef.current?.scrollIntoView({ block: "center", behavior: reduced ? "instant" : "smooth" });
  }, [state, reduced, recovering]);

  // The basket has done its job once the order exists in the database.
  useEffect(() => {
    if (state.placed) {
      if (state.placed.orderId) track({ event: "order_placed", order_id: state.placed.orderId });
      // Only a fresh success runs these side effects. A restored receipt is read-only.
      if (attempt) {
        const { fullName, phone } = attempt.intent;
        try {
          saveReceipt(window.sessionStorage, { order: state.placed, name: fullName.trim(), phone: phone.trim() });
          history.replaceState({ ...history.state, checkoutStep: undefined }, "", "#received");
        } catch { /* Keep showing the confirmed order if storage becomes unavailable. */ }
      }
      try { window.sessionStorage.removeItem(DRAFT_KEY); } catch { /* Storage may be blocked. */ }
      // Confirmation has rendered before the completed attempt/cart are cleared.
      try { if (attempt) clearAttempt(window.sessionStorage, attempt.key); } catch { /* Keep recovery record if storage fails. */ }
      try {
        if (remember) {
          const { fullName, phone, email, address } = details;
          window.localStorage.setItem(REMEMBER_KEY, JSON.stringify({ fullName, phone, email, address }));
        } else {
          window.localStorage.removeItem(REMEMBER_KEY);
        }
      } catch { /* storage may be blocked */ }
      clear();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.placed]);

  const confirmed = state.placed && attempt
    ? { order: state.placed, name: attempt.intent.fullName.trim(), phone: attempt.intent.phone.trim() }
    : receipt;
  if (confirmed) {
    return <div data-qa-anchor="checkout-confirmation"><OrderReceived {...confirmed} /></div>;
  }

  if (recovering) {
    return (
      <OrderRecovery total={submittedAmount} checking={placingOrder} conflict={attempt.status === "conflict"}
        storageError={storageError} code={state.code} retry={automatic => void submit(null, "recover", automatic)}
        chooseNew={chooseNewOrder} />
    );
  }

  if (storageReady && hydrated && items.length === 0 && !attempt) {
    return <div className="shell flex min-h-[60dvh] flex-col items-center justify-center gap-4 py-12 text-center">
      <Breadcrumbs label={t.a11y.breadcrumb} links={[
        { href: path("/"), label: t.shop.breadcrumbHome },
        { href: path("/cart"), label: t.checkout.breadcrumbCart },
      ]} current={t.checkout.breadcrumbCheckout} />
      <Icon name="cart" className="h-12 w-12 text-slate-600" />
      <h1 className="font-display text-3xl font-bold text-slate-900">{t.cart.emptyTitle}</h1>
      <p className="max-w-sm text-slate-600">{t.cart.emptyBody}</p>
      <Link href={path("/shop")} className="storefront-action inline-flex min-h-14 items-center rounded-full bg-slate-900 px-7 font-bold text-white">{t.cart.startShopping}</Link>
    </div>;
  }

  const field =
    "h-14 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 text-base font-semibold placeholder:text-slate-600 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100 aria-invalid:border-red-600! aria-invalid:ring-1 aria-invalid:ring-red-600";
  const label = "checkout-field-label mb-1.5 block text-sm font-bold text-slate-900";

  const feedback = checkoutAttemptFeedback(state.code, t.checkout);
  const notesTooLong = details.instructions.length > notesWithTimeLimit;
  const editable = storageReady && (!attempt || attempt.status === "correctable") && hydrated && count > 0;
  const canOrder = editable && Boolean(zoneSlug && quote?.ok && quote.zone?.slug === zoneSlug);

  const stepTitle = [t.checkout.yourDetails, t.checkout.delivery, t.checkout.stepPayment];
  const zoneName = zones.find((zone) => zone.slug === zoneSlug)?.name ?? "";
  const bodyHide = (n: number) => (step === n ? "" : "min-[2px]:max-lg:hidden");

  function moveTo(n: CheckoutStep) {
    if (window.matchMedia("(max-width: 1023.98px)").matches) {
      const current = historyStep(location.hash);
      // Edit and a server-side field correction walk back over the same
      // entries. A fresh Continue naturally replaces any forward branch.
      if (n < current && history.state?.checkoutStep === current) {
        history.go(n - current);
      } else if (n !== current) {
        const url = location.pathname + location.search + (n === 1 ? "" : "#step-" + n);
        const entry = { ...history.state, checkoutStep: n };
        if (current === 1 && n === 3) {
          history.pushState({ ...history.state, checkoutStep: 2 }, "", "#step-2");
        }
        if (n > current) history.pushState(entry, "", url);
        else history.replaceState(entry, "", url);
      }
    }
    setStep(n);
  }

  function openFocusedStep(target: CheckoutStep) {
    if (target === step) return;
    const draft = readDraft(window.sessionStorage);
    if (!draft || allowedStep(target, draft) !== target) return;
    setDone([target > 1, target === 3, false]);
    moveTo(target);
  }

  function goStep(n: CheckoutStep) {
    moveTo(n);
    setTimeout(() => document.getElementById("step-" + n)?.scrollIntoView({ block: "start", behavior: reduced ? "instant" : "smooth" }), 60);
  }

  /** Run once the page has stopped scrolling (or soon after, if it never moved). */
  function afterScroll(run: () => void) {
    let ran = false;
    const go = () => { if (ran) return; ran = true; window.removeEventListener("scrollend", go); run(); };
    window.addEventListener("scrollend", go, { once: true });
    setTimeout(go, reduced ? 150 : 700);
  }

  /** Phones: open the area list (the first thing Delivery needs) with the field in view. */
  function offerArea() {
    const trigger = document.getElementById("zoneSlug");
    if (!trigger || trigger.getAttribute("aria-expanded") === "true") return;
    afterScroll(() => {
      if (!trigger.getClientRects().length || trigger.getAttribute("aria-expanded") === "true") return;
      const bar = document.querySelector("[data-checkout-bar]")?.getBoundingClientRect();
      if (bar?.height) {
        const overlap = trigger.getBoundingClientRect().bottom + 8 - bar.top;
        if (overlap > 0) window.scrollBy({ top: overlap, behavior: "instant" });
      }
      trigger.focus({ preventScroll: true });
      trigger.click();
    });
  }

  function clearIfCorrected(field: CheckoutField, value: string) {
    if (!errors[field]) return;
    const issue = validateFields({ ...details, zoneSlug, [field]: value }, [field])[field];
    setErrors(previous => ({ ...previous, [field]: issue }));
  }

  function showErrors(next: FieldErrors) {
    const first = checkoutFields.find(field => next[field]);
    if (!first) return false;
    setErrors(previous => ({ ...previous, ...next }));
    const target = contactFields.some(field => field === first) ? 1 : 2;
    moveTo(target);
    setDone(previous => previous.map((done, index) => index < target - 1 && done) as typeof previous);
    setFocusField(first);
    return true;
  }

  function validate(fields: readonly CheckoutField[] = checkoutFields) {
    const values = { ...details, zoneSlug, instructions: withDeliveryTime(details.instructions, time) };
    const next = validateFields(values, fields);
    if (fields.includes("zoneSlug") && !zones.some(zone => zone.slug === zoneSlug)) next.zoneSlug = "zoneSlug";
    return !showErrors(next);
  }

  function errorProps(field: CheckoutField) {
    if (field === "zoneSlug" && checkIssue) return { "aria-describedby": "delivery-check-error" };
    return {
      "aria-invalid": errors[field] ? true : undefined,
      "aria-describedby": errors[field] ? field + "-error" : undefined,
    };
  }

  function fieldError(field: CheckoutField) {
    const key = errors[field];
    if (!key) return null;
    return (
      <p id={field + "-error"} role="alert" className="mt-1.5 text-sm font-bold text-red-700">
        {key === "phone" ? t.track.invalidPhone : t.checkout.errors[key]}
      </p>
    );
  }

  function advance(n: 1 | 2) {
    if (!validate(n === 1 ? contactFields : deliveryFields)) return;
    setDone((previous) => previous.map((value, index) => (index === n - 1 ? true : value)) as [boolean, boolean, boolean]);
    goStep((n + 1) as 2 | 3);
    // When Delivery opens without an area, offer the area list straight away.
    if (n === 1 && !zoneSlug) setTimeout(offerArea, 80);
  }

  // Completed steps can be reopened. The bottom action follows the open step.
  const actionLabel = placingOrder ? t.checkout.placing
    : step === 1 ? t.checkout.barToDelivery
    : checkIssue ? t.checkout.tryAgain
    : quoting && zoneSlug ? t.checkout.checkingPrices
    : !zoneSlug ? (step === 2 ? t.checkout.zoneChoose : t.checkout.chooseAreaBar)
    : step === 2 ? t.checkout.barToPayment : t.checkout.placeOrder;
  const actionDisabled = placingOrder || (step !== 1 && !!zoneSlug && quoting)
    || (step === 3 && !!zoneSlug && !checkIssue && !canOrder);

  function runStepAction() {
    if (actionDisabled || inFlight.current) return;
    if (step !== 1 && checkIssue) { retryQuote(); return; }
    if (step !== 3) { advance(step); return; }
    if (!zoneSlug) { validate(deliveryFields); return; }
    if (canOrder) formRef.current?.requestSubmit();
  }

  function toggleRemember(on: boolean) {
    setRemember(on);
    if (!on) { try { window.localStorage.removeItem(REMEMBER_KEY); } catch { /* ignore */ } }
  }

  function forgetDetails() {
    try { window.localStorage.removeItem(REMEMBER_KEY); } catch { /* ignore */ }
    setRemember(false);
    setPrefilled(false);
    setDetails((previous) => ({ ...previous, fullName: "", phone: "", email: "", address: "" }));
  }

  function stepHeader(n: CheckoutStep) {
    if (step === n) {
      return <h2 className="lg:hidden">{n === 3 ? t.checkout.payment : stepTitle[n - 1]}</h2>;
    }
    if (!done[n - 1] || n > step) return null;
    return (
      <div className="checkout-done lg:hidden">
        <h2>
          <button type="button" onClick={() => goStep(n)} aria-label={`${t.checkout.stepEdit}: ${stepTitle[n - 1]}`}
            className="flex min-h-11 w-full items-center gap-3 text-start max-[390px]:gap-2">
            <span className="purchase-check"><Icon name="check" className="size-4" /></span>
            <span className="flex-1">{stepTitle[n - 1]}</span>
            <span className="shop-btn shop-btn-third min-w-11 shrink-0">{t.checkout.stepEdit}</span>
          </button>
        </h2>
        {n === 1 ? (
          <>
            <p>{details.fullName}</p>
            <p>{details.phone}</p>
          </>
        ) : (
          <>
            <p>{zoneName}</p>
            <p className="whitespace-pre-line">{details.address}</p>
            {details.instructions && <p>{details.instructions}</p>}
            {time && <p>{t.checkout.preferredTime} · {time}</p>}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="shell purchase-page checkout-page py-8 md:py-12" data-checkout-step={step}>
      <KeepFieldVisible checkoutStep={{ step, open: openFocusedStep }} />
      <header className="checkout-header lg:hidden">
        {step === 1 ? (
          <Link href={path("/cart")} aria-label={t.checkout.breadcrumbCart}>
            <ArrowSwap size={22} horizontal className="rotate-180" />
          </Link>
        ) : (
          <button type="button" onClick={() => goStep(step === 3 ? 2 : 1)} aria-label={stepTitle[step - 2]}>
            <ArrowSwap size={22} horizontal className="rotate-180" />
          </button>
        )}
        <h1>{t.checkout.title}</h1>
        <div className="checkout-help">
          <LanguageSwitcher className="checkout-language" />
          <Link href={path("/contact")} aria-label={t.mobileNav.help}>
            <Icon name="message" className="size-5" />
          </Link>
        </div>
      </header>
      <Breadcrumbs label={t.a11y.breadcrumb} links={[
        { href: path("/"), label: t.shop.breadcrumbHome },
        { href: path("/cart"), label: t.checkout.breadcrumbCart },
      ]} current={t.checkout.breadcrumbCheckout} />

      <h1 className="max-lg:hidden font-display text-2xl font-bold tracking-tight text-slate-900 md:text-4xl">
        {t.checkout.title}
      </h1>
      <p className="max-lg:hidden mt-1.5 text-sm font-semibold text-slate-600 md:text-base">
        {t.checkout.subtitle}
      </p>

      <ol className="checkout-progress lg:hidden" aria-label={t.checkout.stepsProgress}>
        {stepTitle.map((title, index) => (
          <li key={title} aria-current={step === index + 1 ? "step" : undefined} data-reached={index < step}>
            {index + 1} {title}
          </li>
        ))}
      </ol>

      {storageError && <p role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900">{t.checkout.attempt.storageUnavailable}</p>}
      {newOrderChosen && <p role="status" className="mt-6 rounded-2xl bg-blue-50 p-4">{t.checkout.attempt.newOrderReady}</p>}

      <div className="checkout-layout mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <form
          ref={formRef}
          id="checkout-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            // Enter can trigger the desktop submit button even while it is hidden.
            if (step !== 3 && window.matchMedia("(max-width: 1023.98px)").matches) {
              runStepAction();
              return;
            }
            if (checkIssue) { retryQuote(); return; }
            if (inFlight.current || !validate() || !canOrder) return;
            void submit(new FormData(event.currentTarget));
          }}
          className="space-y-6"
        >
          <input type="hidden" name="attemptKey" value={attempt?.key ?? ""} />
          <input type="hidden" name="cart" value={cartField} />
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="landmark" value={attempt?.intent.landmark ?? ""} />
          <input type="hidden" name="note" value={attempt?.intent.note ?? ""} />

          {state.code && (
            <div
              role={feedback.role} ref={errorRef} tabIndex={-1}
              className={`rounded-2xl border p-4 text-sm font-semibold ${feedback.rejected ? "border-red-200 bg-red-50 text-red-900" : "border-brand-200 bg-brand-50 text-brand-900"}`}
            >
              <p className="font-bold">{feedback.title}</p>
              <p className="mt-1">{state.code ? t.checkout.attempt[state.code] : ""}</p>
              {state.problems.length > 0 && (
                <AnimatedList as="ul" className="mt-2 list-disc space-y-1 pl-5">
                  {state.problems.map((problem, index) => (
                    <li key={`${problem.kind}-${index}`}>{problem.message}</li>
                  ))}
                </AnimatedList>
              )}
              <Link
                href={path("/cart")}
                className="mt-3 inline-flex min-h-11 items-center font-bold underline"
              >
                {t.checkout.fixBasket}
              </Link>
            </div>
          )}

          {/* ---------------------------------------------------- contact */}
          <section id="step-1" data-step="1" data-active={step === 1} className="scroll-mt-20 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            {stepHeader(1)}
            <h2 className="max-lg:hidden font-display text-lg font-bold text-slate-900">
              {t.checkout.yourDetails}
            </h2>

            <div className={`mt-4 space-y-4 ${bodyHide(1)}`}>
              <div>
                <label htmlFor="fullName" className={label}>
                  {t.checkout.fullName} <Required text={t.checkout.required} />
                </label>
                <input
                  id="fullName"
                  {...errorProps("fullName")}
                  name="fullName"
                  required
                  autoComplete="name" autoCapitalize="words"
                  minLength={2} maxLength={120} disabled={placingOrder}
                  value={details.fullName}
                  onChange={(event) => changeDetail("fullName", event.target.value)}
                  className={field}
                  placeholder={t.checkout.fullNamePlaceholder}
                />
                {fieldError("fullName")}
              </div>

              <div>
                <label htmlFor="phone" className={label}>
                  {t.checkout.phone} <Required text={t.checkout.required} />
                </label>
                <input
                  id="phone"
                  {...errorProps("phone")}
                  name="phone"
                  type="tel"
                  required
                  inputMode="tel"
                  autoComplete="tel"
                  disabled={placingOrder}
                  value={details.phone}
                  onChange={(event) => changeDetail("phone", event.target.value)}
                  className={field}
                  placeholder={t.checkout.phonePlaceholder}
                />
                <div className="checkout-phone-message lg:contents">
                  {fieldError("phone")}
                  <p className={`mt-1.5 text-xs max-lg:text-sm font-semibold text-slate-600 ${errors.phone ? "max-lg:invisible" : ""}`}>
                    {t.checkout.phoneHelp}
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="email" className={label}>
                  {t.checkout.email}{" "}
                  <span className="text-xs max-lg:text-sm font-semibold text-slate-600">
                    {t.checkout.optional}
                  </span>
                </label>
                <input
                  id="email"
                  {...errorProps("email")}
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={160} disabled={placingOrder}
                  value={details.email}
                  onChange={(event) => changeDetail("email", event.target.value)}
                  className={field}
                  placeholder={t.checkout.emailPlaceholder}
                />
                {fieldError("email")}
                <p className="mt-1.5 text-xs max-lg:hidden font-semibold text-slate-600">
                  {t.checkout.emailHelp}
                </p>
              </div>

            </div>
            <div className={`mt-4 space-y-4 lg:hidden ${bodyHide(1)}`}>
              <div className="checkout-remember lg:hidden">
                <label className="flex min-h-11 items-start gap-3 text-base font-semibold">
                  <input type="checkbox" checked={remember} onChange={(event) => toggleRemember(event.target.checked)} disabled={placingOrder}
                    className="mt-0.5 h-6 w-6 shrink-0 accent-brand-600" />
                  <span>{t.checkout.rememberLabel}
                    <span className="block text-sm font-normal">{t.checkout.rememberHint}</span>
                  </span>
                </label>
                {prefilled && (
                  <button type="button" onClick={forgetDetails} className="mt-1 ml-9 min-h-11 text-base font-bold text-brand-700 underline">
                    {t.checkout.forgetDetails}
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* --------------------------------------------------- delivery */}
          <section id="step-2" data-step="2" data-active={step === 2} className="scroll-mt-20 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            {stepHeader(2)}
            <h2 className="max-lg:hidden font-display text-lg font-bold text-slate-900">
              {t.checkout.delivery}
            </h2>

            {zones.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
                {t.checkout.zoneNone}
              </p>
            ) : (
              <div className={`mt-4 space-y-4 ${bodyHide(2)}`}>
                <div>
                  <label htmlFor="zoneSlug" className={label}>
                    {t.checkout.zone} <Required text={t.checkout.required} />
                  </label>
                  <GlideSelect key={step} size="checkout" radius={16} placeholder={t.checkout.zoneChoose} animateOptions id="zoneSlug" name="zoneSlug" ariaLabel={t.checkout.zone} required value={zoneSlug} {...errorProps("zoneSlug")}
                    onChange={value => { clearIfCorrected("zoneSlug", value); setZoneSlug(value); }}
                    className="w-full" disabled={placingOrder} busy={quoting && !!zoneSlug}
                    options={zones.map(zone=>({value:zone.slug,label:`${zone.name} — ${zone.freeDelivery ? t.checkout.free : formatPrice(zone.feeTzs)}`}))}/>
                  {fieldError("zoneSlug")}
                  {checkIssue && (
                    <div id="delivery-check-error" role="alert" className="mt-2 text-sm font-semibold text-amber-900">
                      <p>{t.checkout[checkIssue]}</p>
                      <button type="button" onClick={retryQuote} className="hidden min-h-11 font-bold underline lg:inline-flex lg:items-center">
                        {t.checkout.tryAgain}
                      </button>
                    </div>
                  )}

                </div>

                <div>
                  <label htmlFor="address" className={label}>
                    {t.checkout.directions} <Required text={t.checkout.required} />
                  </label>
                  <textarea
                    id="address"
                    {...errorProps("address")}
                    name="address"
                    autoComplete="street-address"
                    required
                    rows={3}
                    minLength={4} maxLength={400} disabled={placingOrder}
                    value={details.address}
                    onChange={(event) => changeDetail("address", event.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 text-base font-semibold placeholder:text-slate-600 focus:border-brand-500 focus:bg-white focus:outline-none aria-invalid:border-red-600! aria-invalid:ring-1 aria-invalid:ring-red-600"
                    placeholder={t.checkout.directionsPlaceholder}
                  />
                  {fieldError("address")}
                </div>

                <div>
                  <label htmlFor="instructions" className={label}>
                    {t.checkout.notes}{" "}
                    <span className="text-xs max-lg:text-sm font-semibold text-slate-600">
                      {t.checkout.optional}
                    </span>
                  </label>
                  <input
                    id="instructions"
                    {...errorProps("instructions")}
                    maxLength={time ? notesWithTimeLimit : 400} disabled={placingOrder}
                    value={details.instructions}
                    onChange={(event) => changeDetail("instructions", event.target.value)}
                    className={field}
                    placeholder={t.checkout.notesPlaceholder}
                  />
                  {fieldError("instructions")}
                  <input type="hidden" name="instructions" value={withDeliveryTime(details.instructions, time)} />
                </div>
                <div>
                  <p className={label}>
                    {t.checkout.preferredTime}{" "}
                    <span className="text-xs max-lg:text-sm font-semibold text-slate-600">{t.checkout.optional}</span>
                  </p>
                  <TimeChips label={t.checkout.timeSlots} empty={t.checkout.noPreference} hint={t.checkout.timeHint}
                    groups={[t.checkout.timeMorning, t.checkout.timeAfternoon, t.checkout.timeEvening]} value={time} onChange={setTime} disabled={placingOrder || notesTooLong} />
                  <div className="max-lg:hidden"><TimeWheel label={t.checkout.preferredTime} empty={t.checkout.noPreference}
                    value={time} onChange={setTime} disabled={placingOrder || notesTooLong}
                    earlier={t.checkout.timeEarlier} later={t.checkout.timeLater} /></div>
                  {notesTooLong && <p className="mt-2 text-sm text-slate-700">{t.checkout.shortenNotes}</p>}
                </div>
              </div>
            )}
          </section>

          {/* ---------------------------------------------------- payment */}
          <section id="step-3" data-step="3" data-active={step === 3} className="scroll-mt-20 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            {stepHeader(3)}
            <h2 className="max-lg:hidden font-display text-lg font-bold text-slate-900">
              {t.checkout.payment}
            </h2>

            <div className={`mt-4 space-y-3 ${bodyHide(3)}`}>
              {step === 3 && checkIssue && (
                <p role="alert" className="text-sm font-semibold text-amber-900 lg:hidden">{t.checkout[checkIssue]}</p>
              )}
              <PaymentChoice
                value="cash_on_delivery"
                checked={paymentPreference === "cash_on_delivery"}
                onSelect={setPaymentPreference}
                disabled={placingOrder}
                title={t.checkout.paymentCash}
                note={t.checkout.paymentCashNote}
              />
              <PaymentChoice
                value="digital_on_delivery"
                checked={paymentPreference === "digital_on_delivery"}
                onSelect={setPaymentPreference}
                disabled={placingOrder}
                title={t.checkout.paymentDigital}
                note={t.checkout.paymentDigitalNote}
              />
            </div>
          </section>

          <div className="max-lg:hidden"><PlaceOrderButton
            pending={placingOrder}
            disabled={!editable || (!!zoneSlug && !canOrder)}
            quoting={quoting}
            checking={t.checkout.checkingPrices}
            total={canOrder && quote ? formatPrice(quote.total_tzs) : ""}
            label={t.checkout.placeOrderWithTotal}
            placing={t.checkout.placing}
            fallback={t.checkout.placeOrder}
          /></div>
        </form>

        {/* ---------------------------------------------------- summary */}
        <aside data-review={!hydrated || step === 3 || !!checkIssue || !!(currentQuote && !quote?.ok)}
          className="purchase-panel checkout-summary rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-28">
          <h2 className="font-display text-lg font-bold text-slate-900">
            {t.checkout.orderSummary}
          </h2>

          {!hydrated ? (
            <CartNotice />
          ) : items.length === 0 ? (
            <p className="mt-3 text-sm font-medium text-slate-600">
              {t.checkout.emptyCart}{" "}
              <Link href={path("/shop")} className="font-bold text-brand-700 hover:text-brand-800">
                {t.checkout.addSomething}
              </Link>
              .
            </p>
          ) : (
            <>
              <AnimatedList as="ul" className="purchase-items mt-4 space-y-2.5 border-b border-slate-100 pb-4">
                {items.map(({ product, quantity }) => {
                  // The quote's figure, not the cart's — they can differ, and
                  // when they do the shop's number is the true one.
                  const priced = quote?.items.find((line) => line.sku === product.sku);
                  const lineTotal = priced ? priced.line_total : null;
                  const short = priced && priced.available < quantity;

                  return (
                    <li key={product.sku} className="flex justify-between gap-3 text-sm">
                      <div className="hidden w-10 shrink-0 md:max-lg:block">
                        <ProductPhoto product={product} size="thumb" alt="" />
                      </div>
                      <span className="min-w-0 font-semibold text-slate-600 md:max-lg:flex-1">
                        <span className="max-lg:hidden text-slate-900">{quantity}×</span>{" "}
                        <span className="lg:hidden">{brandsById.get(product.brandId)?.name} </span>
                        {productName(product)}{" "}
                        <span className="purchase-size text-slate-600">{product.packSize}<span className="lg:hidden"> × {quantity}</span></span>
                        {short && (
                          <span className="mt-0.5 block text-xs max-lg:text-sm font-bold text-amber-700">
                            {priced!.available === 0
                              ? t.checkout.basketProblem
                              : `${priced!.available} ${t.checkout.free === "FREE" ? "left" : "zimebaki"}`}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 font-black whitespace-nowrap text-slate-900">
                        {lineTotal === null ? "—" : <OrderPrice value={formatPrice(lineTotal)} />}
                      </span>
                    </li>
                  );
                })}
              </AnimatedList>

              <dl className="mt-4 space-y-2.5 text-sm">
                <Row label={t.checkout.subtotal} value={quote ? formatPrice(quote.subtotal_tzs) : "—"} />
                <Row
                  label={t.checkout.deliveryRow}
                  value={
                    !zoneSlug
                      ? t.checkout.deliveryValue
                      : quote?.zone
                        ? quote.zone.free_delivery ? t.checkout.free : formatPrice(quote.delivery_fee_tzs)
                        : "—"
                  }
                />
                {quote && quote.discount_tzs > 0 && (
                  <Row label={t.checkout.discount} value={`− ${formatPrice(quote.discount_tzs)}`} />
                )}
                <div className="flex justify-between gap-3 border-t border-slate-100 pt-2.5 text-base">
                  <dt className="font-bold text-slate-900">{t.checkout.total}</dt>
                  <dd className="font-black whitespace-nowrap text-slate-900">
                    {canOrder && quote ? <OrderPrice value={formatPrice(quote.total_tzs)} /> : "—"}
                  </dd>
                </div>
              </dl>

              <div className="mt-3 text-xs max-lg:text-sm font-semibold text-slate-600" aria-live="polite">
                {quoting && <p className="flex items-center gap-2"><Spinner />{t.checkout.checkingPrices}</p>}
                {currentQuote && !quote && !checkIssue && (
                  <div className="rounded-xl bg-amber-50 p-3 text-amber-900">
                    <p>{t.checkout.pricesUnavailable}</p>
                    <button
                      type="button"
                      className="inline-flex min-h-11 items-center font-bold underline"
                      onClick={retryQuote}
                    >
                      {t.checkout.tryAgain}
                    </button>
                  </div>
                )}
                {quote && !quote.ok && quote.problems.some(problem => problem.kind !== "zone_unavailable") && (
                  <div className="rounded-xl bg-amber-50 p-3 text-amber-900">
                    <p>{t.checkout.basketProblem}</p>
                    <AnimatedList as="ul" className="mt-2 list-disc space-y-1 pl-5">
                      {quote.problems.map((problem, index) => (
                        <li key={`${problem.kind}-${index}`}>{problem.message}</li>
                      ))}
                    </AnimatedList>
                    <Link href={path("/cart")} className="inline-flex min-h-11 items-center font-bold underline">
                      {t.checkout.fixBasket}
                    </Link>
                  </div>
                )}
                {quote?.ok && !checkIssue && <p>{t.checkout.priceUpdated}</p>}
              </div>
            </>
          )}

          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-slate-50 p-3 text-xs max-lg:text-sm leading-relaxed font-semibold text-slate-600">
            <Icon name="wallet" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
            {fill(t.checkout.payNote, { area: t.serviceArea })}
          </p>
        </aside>
      </div>
      <CheckoutBar
        visible={hydrated && items.length > 0}
        {...(canOrder && quote
          ? { totalLabel: t.checkout.total, total: formatPrice(quote.total_tzs) }
          // Delivery not known yet: show the shop's subtotal, clearly marked as before delivery.
          // While the shop's quote loads, the cart's own subtotal (as on the Cart page) stands in.
          : { totalLabel: t.checkout.subtotal, total: formatPrice(quote ? quote.subtotal_tzs : subtotal), note: t.checkout.plusDelivery })}
        label={actionLabel}
        disabled={actionDisabled}
        busy={placingOrder}
        onPress={runStepAction}
      />
    </div>
  );
}

function Required({ text }: { text: string }) {
  return <span className="text-xs max-lg:text-sm font-bold text-brand-700">{text}</span>;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 font-semibold text-slate-600">
      <dt>{label}</dt>
      <dd className="text-right font-black whitespace-nowrap text-slate-900 max-lg:min-w-0 max-lg:whitespace-normal"><OrderPrice value={value} /></dd>
    </div>
  );
}

function PaymentChoice({
  value,
  title,
  note,
  checked,
  onSelect,
  disabled,
}: {
  value: string;
  title: string;
  note: string;
  checked: boolean;
  disabled: boolean;
  onSelect: (value: string) => void;
}) {
  return (
    <label className="checkout-payment relative flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 p-4 transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-500/25 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
      {/*
        The input covers the whole card rather than sitting inside it. What a
        thumb has to hit on a 390px phone is then the 56px card, not the 20px
        dot — which is the difference the QA gate's 44px rule is about. The dot
        below is drawn with `peer-checked`, so it still shows the real state of
        a real radio and keyboard focus still lands on the control.
      */}
      <input
        type="radio"
        name="paymentPreference"
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={() => onSelect(value)}
        required
        className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
      <span
        aria-hidden="true"
        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-slate-300 peer-checked:border-brand-600"
      >
        <span className={`h-2.5 w-2.5 rounded-full ${checked ? "bg-brand-600" : "bg-transparent"}`} />
      </span>
      <span>
        <span className="block text-sm font-bold text-slate-900">{title}</span>
        <span className="mt-0.5 block text-xs max-lg:text-sm font-semibold text-slate-600">{note}</span>
      </span>
      <Icon name={value === "cash_on_delivery" ? "wallet" : "phone"} className="size-5 shrink-0 lg:hidden" />
    </label>
  );
}

/**
 * The synchronous submit guard prevents double clicks; the saved key makes retries safe.
 */
function PlaceOrderButton({
  pending,
  quoting,
  checking,
  disabled,
  total,
  label,
  placing,
  fallback,
}: {
  pending: boolean;
  quoting: boolean;
  checking: string;
  disabled: boolean;
  total: string;
  label: string;
  placing: string;
  fallback: string;
}) {


  return (
    <button
      type="submit"
      disabled={disabled || pending || quoting}
      aria-busy={pending || quoting}
      data-qa-anchor="checkout-place-order"
      className="storefront-action flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-6 text-base font-bold text-white shadow-lg shadow-brand-600/20 transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <PendingContent pending={pending || quoting}>{total ? fill(label, { total }) : fallback}<Icon name="arrowRight" className="h-5 w-5" /></PendingContent>
      <span className="sr-only" role="status">{pending ? placing : quoting ? checking : ""}</span>
    </button>
  );
}
