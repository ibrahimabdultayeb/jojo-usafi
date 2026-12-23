"use client";

import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { WorkspaceLoader } from "@/components/ui/WorkspaceLoader";
import { useLocale } from "@/lib/i18n/client";
import "@/components/checkout/purchase.css";

export const cartPageClass = "purchase-page cart-page shell py-8 max-lg:pt-5 md:py-12 max-lg:pb-[calc(var(--bottom-bar-h,0px)+env(safe-area-inset-bottom)+16px)]";

export function CartPageHeading({ itemsLabel }: { itemsLabel?: string }) {
  const { t, path } = useLocale();
  return <>
    <Breadcrumbs label={t.a11y.breadcrumb} links={[{ href: path("/"), label: t.shop.breadcrumbHome }]} current={t.cart.title} />
    <div className="cart-heading">
      <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 md:text-5xl">
        {t.cart.title}
      </h1>
      {itemsLabel && <span className="lg:hidden">{itemsLabel}</span>}
    </div>
    <p className="mt-2 text-sm font-medium text-slate-500 md:text-base max-lg:hidden">{t.cart.subtitle}</p>
  </>;
}

export function CartLoading() {
  const { t } = useLocale();
  return (
    <div className={cartPageClass}>
      <CartPageHeading />
      <WorkspaceLoader label={t.cart.loading} />
    </div>
  );
}
