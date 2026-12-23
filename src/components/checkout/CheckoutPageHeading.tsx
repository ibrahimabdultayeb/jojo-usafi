"use client";

import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { ArrowSwap } from "@/components/ui/ArrowSwap";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Icon } from "@/components/ui/Icon";
import Link from "@/components/ui/LoadingLink";
import { WorkspaceLoader } from "@/components/ui/WorkspaceLoader";
import type { CheckoutStep } from "@/lib/commerce/checkout-draft";
import { useLocale } from "@/lib/i18n/client";
import "./purchase.css";

export const checkoutPageClass = "shell purchase-page checkout-page py-8 md:py-12";

export function CheckoutHeader({ backLabel, onBack, empty = false }: {
  backLabel?: string;
  onBack?: () => void;
  empty?: boolean;
}) {
  const { t, path } = useLocale();
  // On the empty page the message itself is the main heading.
  const Title = empty ? "span" : "h1";
  return (
    <header className="checkout-header lg:hidden">
      {!backLabel ? (
        <Link href={path("/cart")} aria-label={t.checkout.breadcrumbCart}>
          <ArrowSwap size={22} horizontal className="rotate-180" />
        </Link>
      ) : (
        <button type="button" onClick={onBack} aria-label={backLabel}>
          <ArrowSwap size={22} horizontal className="rotate-180" />
        </button>
      )}
      <Title>{t.checkout.title}</Title>
      <div className="checkout-help">
        <LanguageSwitcher className="checkout-language" />
        <Link href={path("/contact")} aria-label={t.mobileNav.help}>
          <Icon name="message" className="size-5" />
        </Link>
      </div>
    </header>
  );
}

export function CheckoutPageHeading({ step = 1, onBack }: { step?: CheckoutStep; onBack?: () => void }) {
  const { t, path } = useLocale();
  const stepTitle = [t.checkout.yourDetails, t.checkout.delivery, t.checkout.stepPayment];
  return <>
    <CheckoutHeader backLabel={step > 1 ? stepTitle[step - 2] : undefined} onBack={onBack} />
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
  </>;
}

// Keep the narrow header in the document while the route or tab draft resolves.
// Its presence also keeps the regular storefront header out of the flow.
export function CheckoutLoading() {
  const { t } = useLocale();
  return (
    <div className={checkoutPageClass}>
      {/* The basket may be empty. Only show the steps once we know. */}
      <CheckoutHeader />
      <WorkspaceLoader label={t.common.loading} />
    </div>
  );
}
