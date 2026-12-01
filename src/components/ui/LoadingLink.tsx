"use client";

import NextLink, { useLinkStatus } from "next/link";
import { useEffect, useId, type ComponentProps } from "react";
import { Spinner } from "./Spinner";
import { useNavigationFeedback } from "./NavigationFeedback";
import { useLocale } from "@/lib/i18n/client";

function NavigationStatus() {
  const { pending } = useLinkStatus();
  const { locale } = useLocale();
  const id = useId();
  const feedback = useNavigationFeedback();
  const notify = feedback?.setLinkPending;
  useEffect(() => {
    if (!notify || !pending) return;
    notify(id, true);
    return () => notify(id, false);
  }, [id, pending, notify]);
  // Admin navigation has one centered workspace loader; never a floating badge
  // over a customer's name, navigation icon, photograph, or button label.
  if (notify) return null;
  return (
    <span className="link-status" role="status" aria-live="polite">
      {pending && <span className="link-status-indicator"><Spinner /><span className="sr-only">{locale === "sw" ? "Inapakia…" : "Loading…"}</span></span>}
    </span>
  );
}

/** Next owns the pending lifecycle, including cancellation and prefetched pages. */
export default function LoadingLink({ children, className = "", ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink {...props} className={`loading-link ${className}`}>{children}<NavigationStatus /></NextLink>;
}
