"use client";

import { useEffect, useState } from "react";
import { CheckoutBar } from "@/components/checkout/CheckoutBar";
import { ArrowSwap } from "@/components/ui/ArrowSwap";
import { PriceText } from "@/components/checkout/PriceText";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { SectionLoader } from "@/components/ui/Loader";
import { AnimatedList } from "@/components/ui/AnimatedList";
import Link from "@/components/ui/LoadingLink";
import { ProductPhoto } from "@/components/product/ProductPhoto";
import { Icon } from "@/components/ui/Icon";
import { useCart } from "@/lib/cart";
import { productName } from "@/lib/catalogue/format";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import { formatPrice } from "@/lib/format";
import { fill } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { cartQuantityLimit } from "@/lib/cart-lines";

export function CartView() {
  const { items, count, subtotal, add, setQuantity, remove, hydrated } = useCart();
  const { brandsById } = useCatalogue();
  const { t, path } = useLocale();

  const [phone, setPhone] = useState(false);
  const [changed, setChanged] = useState<{ sku: string; message: string } | null>(null);
  useEffect(() => {
    const query = matchMedia("(2px <= width < 640px), (640px <= width < 1024px) and (height <= 500px)");
    const update = () => setPhone(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!changed) return;
    const timer = window.setTimeout(() => setChanged(null), 1400);
    return () => window.clearTimeout(timer);
  }, [changed]);

  function announceQuantity(sku: string, name: string, next: number) {
    if (phone) setChanged({ sku, message: fill(t.product.quantityStatus, { name, count: next }) });
  }

  const itemsLabel = fill(count === 1 ? t.cart.itemsOne : t.cart.itemsMany, { count });

  return (
    <div className="purchase-page cart-page shell py-8 max-lg:pt-5 md:py-12 max-lg:pb-[calc(var(--bottom-bar-h,0px)+env(safe-area-inset-bottom)+16px)]">
      {phone && <span role="status" className="sr-only">{changed?.message}</span>}
      <Breadcrumbs label={t.a11y.breadcrumb} links={[{ href: path("/"), label: t.shop.breadcrumbHome }]} current={t.cart.title} />
      <div className="cart-heading">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 md:text-5xl">
          {t.cart.title}
        </h1>
        {hydrated && count > 0 && <span className="lg:hidden">{itemsLabel}</span>}
      </div>
      <p className="mt-2 text-sm font-medium text-slate-500 md:text-base max-lg:hidden">{t.cart.subtitle}</p>

      {!hydrated ? (
        <SectionLoader label={t.cart.loading} />
      ) : items.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-3xl border border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Icon name="cart" className="h-7 w-7" />
          </span>
          <div>
            <p className="font-display text-lg font-bold text-slate-900">{t.cart.emptyTitle}</p>
            <p className="mt-1 text-sm font-medium text-slate-500">{t.cart.emptyBody}</p>
          </div>
          <Link
            href={path("/shop")}
            className="purchase-start storefront-action flex min-h-12 items-center rounded-full bg-slate-900 px-6 font-display text-sm font-bold text-white transition-colors hover:bg-brand-600"
          >
            {t.cart.startShopping}
          </Link>
        </div>
      ) : (
        <div className="cart-layout mt-8 max-lg:mt-4 grid gap-8 max-lg:gap-5 lg:grid-cols-[1fr_22rem] lg:items-start lg:gap-10">
          <AnimatedList as="ul" className="cart-lines space-y-3">
            {items.map(({ product, quantity, lineTotal }) => {
              const name = productName(product);
              const brand = brandsById.get(product.brandId)?.name;
              const limit = cartQuantityLimit(product);
              // The per-line cap isn't a stock count.
              const atStockLimit = quantity >= limit && product.stockQty === limit;
              const updated = phone && changed?.sku === product.sku;
              return (
                <li
                  key={product.sku}
                  className="cart-line flex max-sm:grid max-sm:grid-cols-[4rem_minmax(0,1fr)] gap-3 rounded-3xl border border-slate-200 bg-white p-3 shadow-sm sm:gap-4 sm:p-4"
                >
                  <Link
                    href={path(`/product/${product.slug}`)}
                    className="cart-photo h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-slate-100 bg-white sm:h-28 sm:w-28"
                  >
                    <ProductPhoto
                      product={product}
                      alt={fill(t.product.photoAlt, { name, size: product.packSize })}
                      size="thumb"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col max-lg:contents">
                    <div className="flex items-start justify-between gap-2 max-lg:gap-4">
                      <div className="min-w-0">
                        <p className="max-lg:hidden text-[10px] font-black tracking-widest text-brand-700 uppercase">
                          {brand}
                        </p>
                        <Link
                          href={path(`/product/${product.slug}`)}
                          className="cart-name inline-flex min-h-11 items-center font-display text-sm font-bold text-slate-900 hover:text-brand-700 sm:text-base"
                        >
                          <span>{brand && <span className="lg:hidden">{brand} </span>}{name}</span>
                        </Link>
                        <p className="cart-unit text-xs max-lg:text-sm font-semibold text-slate-500">
                          {product.packSize} · <PriceText value={formatPrice(product.price)} /> {t.cart.each}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(product.sku)}
                        aria-label={fill(t.product.removeAria, { name })}
                        className="instant-action max-lg:hidden flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-slate-100 hover:text-slate-600"
                      >
                        <Icon name="close" className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="cart-controls mt-auto flex flex-wrap items-center gap-3 pt-3">
                      <div className="cart-quantity flex h-12 shrink-0 items-center overflow-hidden rounded-full border border-slate-200 bg-slate-50">
                        <button
                          type="button"
                          onClick={() => {
                            setQuantity(product.sku, quantity - 1);
                            announceQuantity(product.sku, name, quantity - 1);
                          }}
                          aria-label={fill(quantity === 1 ? t.product.removeAria : t.product.reduceAria, { name })}
                          className="instant-action flex h-full w-11 items-center justify-center text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Icon name={quantity === 1 ? "trash" : "minus"} className="h-4 w-4" />
                        </button>
                        <span className={`w-9 text-center text-sm font-black ${updated ? "rounded-full bg-brand-700 py-1 text-white" : "text-slate-900"}`}>
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            add(product.sku);
                            announceQuantity(product.sku, name, quantity + 1);
                          }}
                          disabled={quantity >= limit}
                          aria-label={fill(t.product.increaseAria, { name })}
                          className="instant-action flex h-full w-11 items-center justify-center text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Icon name="plus" className="h-4 w-4" />
                        </button>
                      </div>
                      {atStockLimit && (
                        <span className="cart-limit lg:hidden">
                          {limit ? fill(t.product.onlyLeft, { count: limit }) : t.product.soldOut}
                        </span>
                      )}
                      <span className={`cart-amount ml-auto font-display text-base font-black whitespace-nowrap ${updated ? "text-brand-700" : "text-slate-900"}`}>
                        {updated && <Icon name="check" className="mr-1 inline-block size-4" />}
                        <PriceText value={formatPrice(lineTotal)} />
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </AnimatedList>
          <Link href={path("/shop")} className="cart-continue shop-btn shop-btn-third lg:hidden">
            <ArrowSwap horizontal className="rotate-180" />
            {t.cart.continueShopping}
          </Link>

          <aside className="purchase-panel rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-28">
            <h2 className="font-display text-lg font-bold text-slate-900">{t.cart.orderSummary}</h2>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-3 font-semibold text-slate-600">
                <dt><span className="max-lg:hidden">{fill(t.cart.subtotalWithCount, { items: itemsLabel })}</span><span className="lg:hidden">{t.cart.subtotal}</span></dt>
                <dd className="font-black whitespace-nowrap text-slate-900">
                  <PriceText value={formatPrice(subtotal)} />
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 font-semibold text-slate-600">
                <dt>{t.cart.deliveryRow}</dt>
                <dd className="text-right text-xs max-lg:text-sm font-bold text-slate-500 max-[400px]:basis-full max-[400px]:text-left">
                  {t.cart.deliveryCalculated}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-slate-100 pt-4">
              <span className="font-display text-base font-bold text-slate-900">
                {t.cart.totalSoFar}
              </span>
              <span className="font-display text-2xl font-black whitespace-nowrap text-slate-900">
                <PriceText value={formatPrice(subtotal)} />
              </span>
            </div>

            <div className="max-lg:hidden">
            <Link
              href={path("/checkout")}
              className="storefront-action mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-6 font-display text-base font-bold text-white shadow-lg transition-colors hover:bg-brand-600"
            >
              {t.cart.checkout}
              <Icon name="arrowRight" className="h-5 w-5" />
            </Link>
            </div>

            <Link
              href={path("/shop")}
              className="mt-2 hidden min-h-12 w-full items-center justify-center rounded-full text-sm font-bold text-slate-600 transition-colors hover:text-slate-900 lg:flex"
            >
              {t.cart.continueShopping}
            </Link>

            <p className="mt-4 hidden lg:flex items-start gap-2 rounded-2xl bg-slate-50 p-3 text-xs max-lg:text-sm leading-relaxed font-semibold text-slate-500">
              <Icon name="wallet" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              {fill(t.cart.payNoteFull, { area: t.serviceArea })}
            </p>
          </aside>
        </div>
      )}
      <CheckoutBar
        visible={hydrated && items.length > 0}
        totalLabel={t.cart.subtotal}
        total=<PriceText value={formatPrice(subtotal)} />
        label={t.cart.checkout}
        href={path("/checkout")}
      />
    </div>
  );
}
