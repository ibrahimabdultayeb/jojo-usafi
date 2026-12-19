import { categoryLabel } from "@/lib/catalogue/category-labels";
import Link from "@/components/ui/LoadingLink";
import { notFound } from "next/navigation";
import { AddToCartButton } from "@/components/product/AddToCartControl";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductPhoto } from "@/components/product/ProductPhoto";
import { Icon } from "@/components/ui/Icon";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  getBrand,
  getGuidance,
  getCategories,
  getFamilySizes,
  getProduct,
  getRelatedProducts,
  productName,
} from "@/lib/catalogue/queries";
import { badgeLabel } from "@/lib/catalogue/labels";
import { formatAmount } from "@/lib/format";
import { fill, getDictionary, localePath, type Locale } from "@/lib/i18n";
import { resolveLocalised } from "@/lib/i18n/content";
import { productOfferFields } from "@/lib/commerce/price";
import { site } from "@/lib/site";

export async function ProductView({ locale, slug }: { locale: Locale; slug: string }) {
  const t = getDictionary(locale);
  const product = await getProduct(slug);
  if (!product) notFound();

  const [brand, categories, sizes, related, guidance] = await Promise.all([
    getBrand(product.brandId),
    getCategories(),
    getFamilySizes(product.familyId),
    getRelatedProducts(product, 5),
    getGuidance(product.id),
  ]);
  const category = categories.find((c) => c.id === product.categoryId);
  const shop = localePath(locale, "/shop");
  const name = productName(product);
  const description = resolveLocalised(product.descriptions ?? {}, locale);
  const altFor = (p: typeof product) =>
    fill(t.product.photoAlt, {
      name: [brand?.name, productName(p)].filter(Boolean).join(" "),
      size: p.packSize,
    });

  const price = productOfferFields(product);
  const sections = [
    [t.product.benefits, resolveLocalised(guidance.benefits ?? {}, locale)],
    [t.product.directions, resolveLocalised(guidance.directions ?? {}, locale)],
    [t.product.safety, resolveLocalised(guidance.safety ?? {}, locale)],
  ] as const;
  const facts = [
    [t.product.brand, brand?.name],
    [t.product.itemCode, product.sku],
    [t.product.packSize, product.packSize],
    [t.product.category, category && categoryLabel(category, locale)],
  ] as const;

  return (
    <>
      <div className="shell py-6 md:py-10">
        <nav
          aria-label={t.a11y.breadcrumb}
          className="mb-5 flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-600"
        >
          <Link href={localePath(locale, "/")} className="inline-flex min-h-11 min-w-11 items-center justify-center hover:text-slate-700">
            {t.shop.breadcrumbHome}
          </Link>
          <Icon name="chevronRight" className="h-3 w-3" />
          <Link returnToShop href={shop} className="inline-flex min-h-11 min-w-11 items-center justify-center hover:text-slate-700">
            {t.shop.breadcrumbShop}
          </Link>
          {category && (
            <>
              <Icon name="chevronRight" className="h-3 w-3" />
              <Link href={`${shop}?category=${category.slug}`} className="inline-flex min-h-11 min-w-11 items-center justify-center hover:text-slate-700">
                {categoryLabel(category, locale)}
              </Link>
            </>
          )}
        </nav>

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white">
              <ProductPhoto product={product} alt={altFor(product)} size="detail" soldOutLabel={product.inStock ? undefined : t.product.soldOut} priority />
            </div>

            {sizes.length > 1 && (
              <ul className="mt-4 grid grid-cols-4 gap-2">
                {sizes.slice(0, 4).map((size) => (
                  <li key={size.sku}>
                    <Link
                      href={localePath(locale, `/product/${size.slug}`)}
                      aria-current={size.sku === product.sku ? "true" : undefined}
                      aria-label={`${size.packSize} — ${altFor(size)}`}
                      className={`block overflow-hidden rounded-2xl border-2 bg-white transition-colors ${
                        size.sku === product.sku
                          ? "border-brand-500"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <ProductPhoto product={size} alt="" size="thumb" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`${shop}?brand=${brand?.slug ?? ""}`}
                className="inline-flex min-h-11 items-center text-xs font-black tracking-widest text-brand-700 uppercase hover:text-brand-800"
              >
                {brand?.name}
              </Link>
              {product.badges.map((badge) => (
                <span
                  key={badge.label}
                  className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black tracking-widest text-slate-700 uppercase"
                >
                  {badgeLabel(badge, locale)}
                </span>
              ))}
            </div>

            <h1 className="mt-3 font-display text-3xl leading-tight font-bold tracking-tight text-slate-900 md:text-5xl">
              {name}
            </h1>

            <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Icon name="shield" className="size-5 shrink-0 text-brand-700" />
              {t.product.promiseGenuine}
            </div>

            <section className="mt-6 rounded-3xl border border-brand-200 bg-brand-50/60 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-brand-800">{t.product.priceSize}</h2>
                <span className={`rounded-full px-3 py-1 text-sm font-bold ${product.inStock
                  ? "bg-emerald-100 text-emerald-900" : "bg-slate-900 text-white"}`}>
                  {product.inStock ? t.product.inStock : t.product.outOfStock}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-display text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                  <span className="text-base">{site.currency}</span> {formatAmount(product.price)}
                </span>
                {price.onOffer && price.basePriceTzs > product.price && (
                  <del className="text-sm font-semibold text-slate-600">
                    <span className="sr-only">{t.product.originalPrice} </span>
                    {site.currency} {formatAmount(price.basePriceTzs)}
                  </del>
                )}
                {sizes.length <= 1 && <span className="font-bold text-slate-700">{product.packSize}</span>}
              </div>

              {sizes.length > 1 && (
                <fieldset className="mt-5">
                  <legend className="mb-3 text-xs font-black tracking-widest text-slate-600 uppercase">
                    {t.product.chooseSize}
                  </legend>
                  <div className="flex flex-wrap gap-2.5">
                    {sizes.map((size) => {
                      const active = size.sku === product.sku;
                      return (
                        <Link
                          key={size.sku}
                          href={localePath(locale, `/product/${size.slug}`)}
                          aria-current={active ? "true" : undefined}
                          className={`flex min-h-14 min-w-[6rem] flex-col justify-center rounded-2xl border-2 px-4 py-2 transition-all ${
                            active
                              ? "border-brand-600 bg-brand-50"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <span className="font-display text-sm font-bold text-slate-900">
                            {size.packSize}
                          </span>
                          <span className="text-xs font-bold text-slate-600">
                            {site.currency} {formatAmount(size.price)}
                          </span>
                          {!size.inStock && (
                            <span className="mt-1 text-xs font-bold text-slate-700">
                              {t.product.soldOut}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              <div className="mt-5">
                <AddToCartButton key={product.sku} product={product} />
              </div>
            </section>

            <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold text-slate-900">{t.product.deliveryPayment}</h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed font-medium text-slate-700">
                <p className="flex gap-3">
                  <Icon name="truck" className="mt-0.5 size-5 shrink-0 text-brand-700" />
                  {fill(t.contact.areaBody, { area: t.serviceArea })}
                </p>
                <p className="flex gap-3">
                  <Icon name="wallet" className="mt-0.5 size-5 shrink-0 text-brand-700" />
                  {t.product.promisePay}
                </p>
              </div>
              <Link href={localePath(locale, "/contact#returns")}
                className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand-800 underline underline-offset-4">
                {t.returns.title}<Icon name="arrowRight" className="size-4" />
              </Link>
            </section>
          </div>
        </div>

        <section aria-label={t.product.details} className="mt-8 divide-y divide-slate-200 rounded-3xl border border-slate-200 bg-white px-5 sm:px-7">
          {description && (
            <details open>
              <summary className="cursor-pointer py-5 font-display text-lg font-bold text-slate-900">{t.product.description}</summary>
              <p lang={description.locale} className="max-w-prose pb-6 leading-relaxed whitespace-pre-line text-slate-700">{description.text}</p>
            </details>
          )}
          {sections.map(([title, content]) => content && (
            <details key={title}>
              <summary className="cursor-pointer py-5 font-display text-lg font-bold text-slate-900">{title}</summary>
              <p lang={content.locale} className="max-w-prose pb-6 leading-relaxed whitespace-pre-line text-slate-700">{content.text}</p>
            </details>
          ))}
          <details open>
            <summary className="cursor-pointer py-5 font-display text-lg font-bold text-slate-900">{t.product.details}</summary>
            <dl className="grid grid-cols-2 gap-5 pb-6 text-sm md:grid-cols-4">
              {facts.map(([label, value]) => value && (
                <div key={label}>
                  <dt className="font-medium text-slate-600">{label}</dt>
                  <dd className="mt-1 font-bold text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>
          </details>
        </section>
      </div>

      {related.length > 0 && (
        <section className="shell pt-4 pb-14 md:pb-20">
          <SectionHeading title={t.product.goesWith} action={{ label: t.product.viewAll, href: shop }} />
          <ProductGrid products={related} locale={locale} variant="grid" />
        </section>
      )}
    </>
  );
}
