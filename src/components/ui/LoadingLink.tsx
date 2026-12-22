"use client";

import { deferPanelNavigation } from "@/lib/a11y/panel-history";
import { ShopReturnLink } from "@/components/shop/ShopReturn";
import { useRouter } from "next/navigation";
import NextLink, { useLinkStatus } from "next/link";
import { useLayoutEffect, useId, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import { useNavigationFeedback } from "./NavigationFeedback";
import { WorkspaceLoader } from "./WorkspaceLoader";
import { useLocale } from "@/lib/i18n/client";

function NavigationStatus() {
  const { pending } = useLinkStatus();
  const { t } = useLocale();
  const id = useId();
  const notify = useNavigationFeedback()?.setLinkPending;
  useLayoutEffect(() => {
    if (!notify || !pending) return;
    notify(id, true);
    return () => notify(id, false);
  }, [id, pending, notify]);
  // Next clears completion, errors, superseded and same-route navigation.
  // Never attach navigation animation to the cart/icon or retain click state.
  if (notify || !pending || typeof document === "undefined") return null;
  return createPortal(<WorkspaceLoader label={t.common.loading} overlay />, document.body);
}

/** Next owns the pending lifecycle; no click timers or sticky local flags. */
export default function LoadingLink({ children, className = "", returnToShop, ...props }: ComponentProps<typeof NextLink> & { returnToShop?: boolean }) {
  const router = useRouter();
  const Link = returnToShop ? ShopReturnLink : NextLink;
  const { href, onNavigate } = props;
  return <Link {...props} onNavigate={onNavigate ?? (event => {
    // Next calls onNavigate only for same-tab, unmodified internal links.
    if (typeof href === "string" && deferPanelNavigation(() => {
      const navigate = props.replace ? router.replace : router.push;
      navigate(href, { scroll: props.scroll });
    })) event.preventDefault();
  })} className={`loading-link ${className}`}>{children}<NavigationStatus /></Link>;
}
