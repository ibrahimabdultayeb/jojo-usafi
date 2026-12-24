"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/i18n/client";
import { formatPrice } from "@/lib/format";
import type { CheckoutErrorCode } from "@/lib/commerce/state";
import { Spinner } from "@/components/ui/Spinner";

interface Props {
  total: number | null;
  checking: boolean;
  conflict: boolean;
  storageError: boolean;
  code: CheckoutErrorCode | null;
  retry: (automatic: boolean) => void;
  chooseNew: () => void;
}

export function OrderRecovery({ total, checking, conflict, storageError, code, retry, chooseNew }: Props) {
  const { t } = useLocale();
  const copy = t.checkout.attempt;
  const heading = useRef<HTMLHeadingElement>(null);
  const [offline, setOffline] = useState(() => !navigator.onLine);
  // On a reload the original request may have finished while we were away.
  // An online event during a slow submission waits for that result first.
  const [due, setDue] = useState(!checking && !code);
  const automatic = total !== null && !conflict && !storageError && code !== "ATTEMPT_KEY_INVALID";

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  useEffect(() => {
    const lost = () => setOffline(true);
    const connected = () => { setOffline(false); setDue(true); };
    window.addEventListener("offline", lost);
    window.addEventListener("online", connected);
    return () => {
      window.removeEventListener("offline", lost);
      window.removeEventListener("online", connected);
    };
  }, []);

  useEffect(() => {
    if (!automatic || !due || offline || checking) return;
    setDue(false);
    retry(true);
  }, [automatic, due, offline, checking, retry]);

  const disconnected = automatic && offline;
  const title = disconnected ? copy.offlineTitle : checking ? copy.checkingTitle : copy.needsCheckingTitle;
  const message = storageError ? copy.storageUnavailable : disconnected ? copy.offlineBody
    : checking ? null : conflict ? copy.ATTEMPT_CONFLICT
    : code === "ATTEMPT_KEY_INVALID" ? copy.ATTEMPT_KEY_INVALID : copy.CHECKOUT_UNCERTAIN;

  return (
    <div className="shell py-8 md:py-12">
      <section aria-labelledby="attempt-recovery-title" data-qa-anchor="checkout-recovery"
        className="mx-auto max-w-2xl rounded-3xl border border-brand-200 bg-brand-50 p-5">
        <div role="status" aria-live="polite" aria-atomic="true">
          <h1 ref={heading} tabIndex={-1} id="attempt-recovery-title"
            className="flex items-center gap-2 font-display text-xl font-bold focus:outline-none focus:[box-shadow:none]">
            {checking && !disconnected && <Spinner />}
            {title}
          </h1>
          {message && <p className="mt-2">{message}</p>}
        </div>
        {total !== null && (
          <p className="mt-4 flex justify-between gap-2 font-bold">
            <span>{t.checkout.total}</span><span className="price-figure" data-qa-anchor="submitted-total">{formatPrice(total)}</span>
          </p>
        )}
        {!storageError && (!checking || disconnected) && (
          <button type="button" data-qa-anchor="checkout-recover" disabled={checking}
            onClick={() => retry(false)} aria-busy={checking}
            className="main-action mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-6 py-3 font-bold text-white disabled:opacity-70">
            {conflict ? copy.recover : t.checkout.tryAgain}
          </button>
        )}
        {conflict && !storageError && (
          <div className="mt-4 border-t border-brand-200 pt-4">
            <p role="alert">{copy.newOrderWarning}</p>
            <button type="button" data-qa-anchor="checkout-new-order" disabled={checking}
              onClick={chooseNew} className="mt-2 min-h-12 rounded-full border border-slate-400 px-6 py-3 font-bold">
              {copy.newOrder}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
