import { categoryLabel } from "@/lib/catalogue/category-labels";
import Link from "@/components/ui/LoadingLink";
import { notFound } from "next/navigation";
import { AddToCartButton } from "@/components/product/AddToCartControl";
import { ProductAccordion } from "@/components/product/ProductAccordion";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductHeroPhoto } from "@/components/product/ProductHeroPhoto";
import "@/components/product/pdp-mobile.css";
import { PdpDeliveryCard } from "@/components/product/PdpDeliveryCard";
import { PhotoZoom } from "@/components/product/PhotoZoom";
import { VariantLink, VariantProvider, VariantScroll } from "@/components/product/ProductVariants";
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
      <div className="pdp-page shell py-6 max-sm:pt-2 md:py-10">
        {/* Phones: one 44 px back link instead of the whole trail. */}
        <Link
          href={category ? `${shop}?category=${category.slug}` : shop}
          aria-label={fill(t.product.backTo, { category: category ? categoryLabel(category, locale) : t.shop.breadcrumbShop })}
          className="pdp-back -ml-2 mb-1 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-base font-bold text-slate-700 sm:hidden"
        >
          <Icon name="chevronRight" className="size-4 shrink-0 rotate-180" />
          {category ? categoryLabel(category, locale) : t.shop.breadcrumbShop}
        </Link>
        <div className="pdp-trail max-sm:hidden">
        <nav
          aria-label={t.a11y.breadcrumb}
          className="storefront-breadcrumbs"
        >
          <Link href={localePath(locale, "/")}>
            {t.shop.breadcrumbHome}
          </Link>
          <Icon name="chevronRight" className="size-3 shrink-0" />
          <Link returnToShop href={shop}>
            {t.shop.breadcrumbShop}
          </Link>
          {category && (
            <>
              <Icon name="chevronRight" className="size-3 shrink-0" />
              <Link href={`${shop}?category=${category.slug}`}>
                {categoryLabel(category, locale)}
              </Link>
            </>
          )}
          <Icon name="chevronRight" className="size-3 shrink-0" />
          <span aria-current="page">{name}</span>
        </nav>
        </div>

        {/*
          Desktop: row 1 = [photo frame | info column]. The frame has no height of its own
          (the photo is absolutely filled inside it, object-contain, never distorted), so it
          simply takes the row height set by the info column - ending level with the Delivery
          card - with a minimum so short columns still get a good-sized photo. Size thumbnails
          are row 2, under the frame, and are not part of the alignment. Mobile stays stacked
          in DOM order: photo, thumbnails, info.
        */}
        <VariantProvider activeSku={product.sku}>
        <VariantScroll />
        <div data-pdp="area" className="grid gap-y-4 sm:grid-cols-2 sm:gap-x-8 lg:gap-x-14">
          <div data-pdp="frame" data-pack={product.packSize} className="relative aspect-square overflow-hidden rounded-[2rem] border border-slate-200 bg-white max-sm:w-full sm:sticky sm:top-24 sm:max-h-[calc(100svh-7rem)] sm:self-start lg:relative lg:top-auto lg:aspect-auto lg:max-h-none lg:min-h-[26rem] lg:self-auto">
            <ProductHeroPhoto image={product.image} className="max-sm:absolute max-sm:inset-0 max-sm:aspect-auto max-sm:h-full sm:absolute sm:inset-0 sm:aspect-auto sm:h-full" alt={altFor(product)} soldOutLabel={product.inStock ? undefined : t.product.soldOut} />
            <PhotoZoom image={product.image} alt={altFor(product)} />
          </div>

          {sizes.length > 1 && (
              <ul data-pdp="thumbs" className="grid grid-cols-4 gap-2 max-sm:hidden sm:col-start-1 sm:row-start-2">
                {sizes.slice(0, 4).map((size) => (
                  <li key={size.sku}>
                    <VariantLink
                      sku={size.sku}
                      href={localePath(locale, `/product/${size.slug}`)}
                      aria-label={`${size.packSize} — ${altFor(size)}`}
                      className="block overflow-hidden rounded-2xl border-2 bg-white transition-colors"
                      activeClassName="border-brand-500"
                      inactiveClassName="border-slate-200 hover:border-slate-300"
                    >
                      <ProductPhoto product={size} alt="" size="thumb" />
                    </VariantLink>
                  </li>
                ))}
              </ul>
          )}

          <div data-pdp="info" className="mt-4 max-sm:mt-0 sm:col-start-2 sm:row-start-1 sm:mt-0">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`${shop}?brand=${brand?.slug ?? ""}`}
                className="inline-flex min-h-8 items-center text-xs font-black tracking-widest text-brand-700 uppercase hover:text-brand-800 max-lg:min-h-11 max-lg:text-sm"
              >
                {brand?.name}
              </Link>
              {product.badges.map((badge) => (
                <span
                  key={badge.label}
                  className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black tracking-widest text-slate-700 uppercase max-lg:px-3 max-lg:text-sm max-lg:tracking-wider"
                >
                  {badgeLabel(badge, locale)}
                </span>
              ))}
            </div>

            <h1 className="mt-0.5 max-lg:-mt-1 max-sm:text-[1.7rem] max-sm:leading-tight font-display text-3xl leading-tight font-bold tracking-tight text-slate-900 md:text-5xl">
              {name}
            </h1>

            <div className="mt-3 max-sm:mt-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Icon name="shield" className="size-5 shrink-0 text-brand-700" />
              {t.product.promiseGenuine}
            </div>

            <section className="pdp-price mt-6 max-sm:mt-4 rounded-3xl border border-brand-200 bg-brand-50/60 p-5 max-sm:p-4 sm:p-6">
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
                  <legend className="mb-3 text-xs font-black tracking-widest text-slate-600 uppercase max-lg:text-sm">
                    {t.product.chooseSize}
                  </legend>
                  <div className="flex flex-wrap gap-2.5">
                    {sizes.map((size) => {
                      return (
                        <VariantLink
                          key={size.sku}
                          sku={size.sku}
                          href={localePath(locale, `/product/${size.slug}`)}
                          className="flex min-h-14 min-w-[6rem] flex-col justify-center rounded-2xl border-2 px-4 py-2 transition-colors duration-200"
                          activeClassName="border-brand-600 bg-brand-50"
                          inactiveClassName="border-slate-200 bg-white hover:border-slate-300"
                        >
                          <span className="font-display text-sm font-bold text-slate-900">
                            {size.packSize}
                          </span>
                          <span className="pdp-size-price text-xs font-bold text-slate-600 max-lg:text-sm">
                            <span className="pdp-size-currency">{site.currency}</span> <span>{formatAmount(size.price)}</span>
                          </span>
                          {!size.inStock && (
                            <span className="mt-1 text-xs font-bold text-slate-700 max-lg:text-sm">
                              {t.product.soldOut}
                            </span>
                          )}
                        </VariantLink>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              <div className="pdp-actions mt-5">
                <AddToCartButton key={product.sku} product={product} />
              </div>
            </section>

            <PdpDeliveryCard
              title={t.product.deliveryPayment}
              summary={[t.product.promisePay, fill(t.footer.delivering, { area: t.serviceArea })]}
              detailsLabel={t.product.deliveryDetails}
              hideLabel={t.product.deliveryHide}
            >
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
            </PdpDeliveryCard>
          </div>
        </div>
        </VariantProvider>

        <ProductAccordion
          label={t.product.details}
          items={[
            ...(description ? [{
              id: "description", title: t.product.description, defaultOpen: true,
              content: <p lang={description.locale} className="max-w-prose pb-6 leading-relaxed whitespace-pre-line text-slate-700">{description.text}</p>,
            }] : []),
            ...sections.flatMap(([title, content], index) => content ? [{
              id: `section-${index}`, title,
              content: <p lang={content.locale} className="max-w-prose pb-6 leading-relaxed whitespace-pre-line text-slate-700">{content.text}</p>,
            }] : []),
            {
              id: "details", title: t.product.details, defaultOpen: true,
              content: (
                <dl className="grid grid-cols-2 gap-5 pb-6 text-sm md:grid-cols-4">
                  {facts.map(([label, value]) => value && (
                    <div key={label}>
                      <dt className="font-medium text-slate-600">{label}</dt>
                      <dd className="mt-1 font-bold text-slate-900">{value}</dd>
                    </div>
                  ))}
                </dl>
              ),
            },
          ]}
        />
      </div>

      {related.length > 0 && (
        <section className="pdp-related shell pt-4 pb-14 md:pb-20">
          <SectionHeading title={t.product.goesWith} action={{ label: t.product.viewAll, href: shop }} />
          <ProductGrid products={related} locale={locale} variant="grid" />
        </section>
      )}
    </>
  );
}
