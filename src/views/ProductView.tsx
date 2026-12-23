import { categoryLabel } from "@/lib/catalogue/category-labels";
import Link from "@/components/ui/LoadingLink";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { AddToCartButton } from "@/components/product/AddToCartControl";
import { ProductAccordion } from "@/components/product/ProductAccordion";
import { FamilyCard } from "@/components/product/FamilyCard";
import { ProductGrid } from "@/components/product/ProductGrid";
import "@/components/product/pdp-mobile.css";
import { PdpBarName } from "@/components/product/PdpAddBar";
import { PdpDeliveryCard } from "@/components/product/PdpDeliveryCard";
import { PdpGallery, type GallerySlide } from "@/components/product/PdpGallery";
import { PdpStockNote } from "@/components/product/PdpStockNote";
import { VariantLink, VariantProvider, VariantScroll } from "@/components/product/ProductVariants";
import { ProductPhoto } from "@/components/product/ProductPhoto";
import { cardName, packFrame } from "@/components/product/family-card";
import { Icon } from "@/components/ui/Icon";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  getBrand,
  getBrands,
  getGuidance,
  getProducts,
  getCategories,
  getFamilySizes,
  getProduct,
  getRelatedProducts,
  productName,
} from "@/lib/catalogue/queries";
import { groupFamilies } from "@/lib/catalogue/families";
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

  const [brand, categories, sizes, related, guidance, allProducts, brands] = await Promise.all([
    getBrand(product.brandId),
    getCategories(),
    getFamilySizes(product.familyId),
    getRelatedProducts(product, 5),
    getGuidance(product.id),
    getProducts(),
    getBrands(),
  ]);
  // "Goes Well With" below 1024px: one FamilyCard per related product, with all its sizes,
  // opening on the suggested size. Laptops keep today's cards.
  const allFamilies = groupFamilies(allProducts);
  const relatedFamilies = related.flatMap((p) => {
    const f = allFamilies.find((x) => x.sizes.some((s) => s.sku === p.sku));
    return f ? [{ family: f, sku: p.sku, brandName: brands.find((b) => b.id === f.brandId)?.name ?? "" }] : [];
  }).filter((item, index, list) => list.findIndex((other) => other.family.id === item.family.id) === index);
  const category = categories.find((c) => c.id === product.categoryId);
  const categoryName = category ? categoryLabel(category, locale) : undefined;
  const shop = localePath(locale, "/shop");
  const name = productName(product);
  const description = resolveLocalised(product.descriptions ?? {}, locale);
  const altFor = (p: typeof product) =>
    fill(t.product.photoAlt, {
      name: [brand?.name, productName(p)].filter(Boolean).join(" "),
      size: p.packSize,
    });

  // Phones and tablets: the sizes in the shop card's order (smallest first), one photo each.
  const family = groupFamilies(sizes).find((f) => f.sizes.some((s) => s.sku === product.sku));
  const ordered = family?.sizes ?? [product];
  const phoneOrder = (sku: string) => ({ "--m-order": Math.max(0, ordered.findIndex((s) => s.sku === sku)) }) as CSSProperties;
  const slides: GallerySlide[] = ordered.map((size) => {
    const frame = packFrame(size);
    return {
      sku: size.sku,
      href: localePath(locale, `/product/${size.slug}`),
      size: size.packSize,
      image: size.image && { src: size.image.src, width: size.image.width, height: size.image.height },
      alt: altFor(size),
      fit: frame && { width: frame.width, translate: frame.translate },
    };
  });

  const price = productOfferFields(product);
  const sections = [
    [t.product.benefits, resolveLocalised(guidance.benefits ?? {}, locale)],
    [t.product.directions, resolveLocalised(guidance.directions ?? {}, locale)],
    [t.product.safety, resolveLocalised(guidance.safety ?? {}, locale)],
  ] as const;
  // Laptops: unchanged. The item code is internal: phones and tablets never show it
  // (it stays in the data, the cart and the structured data).
  const facts = [
    [t.product.brand, brand?.name],
    [t.product.itemCode, product.sku],
    [t.product.packSize, product.packSize],
    [t.product.category, categoryName],
  ] as const;
  const shopperFacts = facts.filter(([label]) => label !== t.product.itemCode);
  const guidanceItems = (prefix: string) => sections.flatMap(([title, content], index) => content ? [{
    id: `${prefix}section-${index}`, title,
    content: <p lang={content.locale} className="max-w-prose pb-6 leading-relaxed whitespace-pre-line text-slate-700">{content.text}</p>,
  }] : []);

  return (
    <>
      <div className="pdp-page shell py-6 max-sm:pt-2 md:py-10">
        {/* Phones and tablets: one 44 px back link instead of the whole trail. */}
        <Link
          href={category ? `${shop}?category=${category.slug}` : shop}
          aria-label={fill(t.product.backTo, { category: categoryName ?? t.shop.breadcrumbShop })}
          className="pdp-back -ml-2 mb-1 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-base font-bold text-slate-700 lg:hidden"
        >
          <Icon name="chevronRight" className="size-4 shrink-0 rotate-180" />
          {categoryName ?? t.shop.breadcrumbShop}
        </Link>
        <div className="pdp-trail max-lg:hidden">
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
                {categoryName}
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
          are row 2, under the frame, and are not part of the alignment ("media" is
          display: contents there). Below 1024px "media" is one block - the swipeable photo
          with dots (phones) or thumbnails (tablets) directly beneath - then the details.
        */}
        <VariantProvider activeSku={product.sku}>
        <VariantScroll />
        <div data-pdp="area" className="grid gap-y-4 sm:grid-cols-2 sm:gap-x-8 lg:gap-x-14">
          <div data-pdp="media" className="lg:contents">
            <div data-pdp="frame" className="relative aspect-square overflow-hidden rounded-[2rem] border border-slate-200 bg-white max-sm:w-full sm:sticky sm:top-24 sm:max-h-[calc(100svh-7rem)] sm:self-start lg:relative lg:top-auto lg:aspect-auto lg:max-h-none lg:min-h-[26rem] lg:self-auto">
              <PdpGallery slides={slides} activeSku={product.sku}
                label={[brand?.name, name].filter(Boolean).join(" ")} photoOf={t.product.photoOf}
                soldOutLabel={product.inStock ? undefined : t.product.soldOut} missingLabel={t.product.noPhoto}
                heroClassName="absolute inset-0 aspect-auto h-full" />
            </div>

            {sizes.length > 1 && (
                <ul data-pdp="thumbs" className="grid grid-cols-4 gap-2 max-sm:hidden sm:col-start-1 sm:row-start-2">
                  {sizes.slice(0, 4).map((size) => (
                    <li key={size.sku} style={phoneOrder(size.sku)}>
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
          </div>

          <div data-pdp="info" className="mt-4 max-sm:mt-0 sm:col-start-2 sm:row-start-1 sm:mt-0">
            <div className="pdp-brandline flex flex-wrap items-center gap-2">
              <Link
                href={`${shop}?brand=${brand?.slug ?? ""}`}
                className="inline-flex min-h-8 items-center text-xs font-black tracking-widest text-brand-700 uppercase hover:text-brand-800 max-lg:min-h-11 max-lg:text-sm"
              >
                {brand?.name}
              </Link>
              {categoryName && <span className="pdp-category lg:hidden">· {categoryName}</span>}
              {product.badges.map((badge) => (
                <span
                  key={badge.label}
                  className="pdp-tag rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black tracking-widest text-slate-700 uppercase max-lg:px-3 max-lg:text-sm max-lg:tracking-wider"
                >
                  {badgeLabel(badge, locale)}
                </span>
              ))}
            </div>

            <h1 className="mt-0.5 max-lg:-mt-1 max-sm:text-[1.7rem] max-sm:leading-tight font-display text-3xl leading-tight font-bold tracking-tight text-slate-900 md:text-5xl">
              {name}
            </h1>

            {/* Phones and tablets say this in the plain rows below instead. */}
            <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-slate-700 max-lg:hidden">
              <Icon name="shield" className="size-5 shrink-0 text-brand-700" />
              {t.product.promiseGenuine}
            </div>

            <section className="pdp-price mt-6 max-sm:mt-4 rounded-3xl border border-brand-200 bg-brand-50/60 p-5 max-sm:p-4 sm:p-6">
              <div className="pdp-price-head flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-brand-800">{t.product.priceSize}</h2>
                <span className={`rounded-full px-3 py-1 text-sm font-bold max-lg:hidden ${product.inStock
                  ? "bg-emerald-100 text-emerald-900" : "bg-slate-900 text-white"}`}>
                  {product.inStock ? t.product.inStock : t.product.outOfStock}
                </span>
              </div>
              <div className="pdp-price-row mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="pdp-amount font-display text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                  <span className="pdp-currency text-base">{site.currency}</span> {formatAmount(product.price)}
                </span>
                {price.onOffer && price.basePriceTzs > product.price && (
                  <del className="text-sm font-semibold text-slate-600">
                    <span className="sr-only">{t.product.originalPrice} </span>
                    {site.currency} {formatAmount(price.basePriceTzs)}
                  </del>
                )}
                {sizes.length <= 1 && <span className="font-bold text-slate-700 max-lg:hidden">{product.packSize}</span>}
                <PdpStockNote product={product} />
              </div>
              {sizes.length <= 1 && <p className="pdp-pack-line lg:hidden">{t.product.packSize}: {product.packSize}</p>}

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
                          style={phoneOrder(size.sku)}
                          className={`pdp-chip flex min-h-14 min-w-[6rem] flex-col justify-center rounded-2xl border-2 px-4 py-2 transition-colors duration-200 ${size.inStock ? "" : "pdp-chip-out"}`}
                          activeClassName="border-brand-600 bg-brand-50"
                          inactiveClassName="border-slate-200 bg-white hover:border-slate-300"
                        >
                          <span className="pdp-chip-size font-display text-sm font-bold text-slate-900">
                            {size.packSize}
                          </span>
                          {/* Laptops only: phones and tablets show the price once, above. */}
                          <span className="pdp-size-price text-xs font-bold text-slate-600 max-lg:hidden">
                            <span className="pdp-size-currency">{site.currency}</span> <span>{formatAmount(size.price)}</span>
                          </span>
                          {!size.inStock && (
                            <span className="pdp-chip-sold mt-1 text-xs font-bold text-slate-700 max-lg:text-sm">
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
                <PdpBarName name={cardName(brand?.name ?? "", product).main}>
                  <AddToCartButton key={product.sku} product={product} />
                </PdpBarName>
              </div>
            </section>

            <PdpDeliveryCard
              title={t.product.deliveryPayment}
              rows={[
                { icon: "wallet", title: t.product.promisePay },
                { icon: "truck", title: fill(t.product.promiseDelivery, { area: t.serviceArea }), note: t.cart.deliveryNote },
                { icon: "shield", title: t.product.promiseGenuine },
              ]}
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

            {/* Phones and tablets: description, details and returns fold open. */}
            <ProductAccordion
              label={t.product.details}
              marker="folds"
              className="lg:hidden"
              items={[
                {
                  id: "m-description", title: t.product.description,
                  content: description
                    ? <p lang={description.locale} className="max-w-prose pb-6 leading-relaxed whitespace-pre-line text-slate-700">{description.text}</p>
                    : <p className="pb-6 leading-relaxed text-slate-600">{t.product.noDescription}</p>,
                },
                ...guidanceItems("m-"),
                {
                  id: "m-details", title: t.product.details,
                  content: (
                    <dl className="pdp-facts pb-6">
                      {shopperFacts.map(([label, value]) => value && (
                        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                      ))}
                    </dl>
                  ),
                },
                {
                  id: "m-returns", title: t.returns.title,
                  content: (
                    <div className="space-y-2 pb-6 leading-relaxed text-slate-700">
                      <p>{t.returns.damaged}</p>
                      <p>{t.returns.opened}</p>
                      <p>{t.returns.refundWay}</p>
                      <Link href={localePath(locale, "/contact#returns")}
                        className="inline-flex min-h-11 items-center gap-2 font-semibold text-[#1e5fd0]">
                        {t.returns.title}<Icon name="arrowRight" className="size-4" />
                      </Link>
                    </div>
                  ),
                },
              ]}
            />
          </div>
        </div>
        </VariantProvider>

        <ProductAccordion
          label={t.product.details}
          className="max-lg:hidden"
          items={[
            ...(description ? [{
              id: "description", title: t.product.description, defaultOpen: true,
              content: <p lang={description.locale} className="max-w-prose pb-6 leading-relaxed whitespace-pre-line text-slate-700">{description.text}</p>,
            }] : []),
            ...guidanceItems(""),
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
          {relatedFamilies.length > 0 && (
            <ul data-pdp="rail" aria-label={t.product.goesWith} className="lg:hidden">
              {relatedFamilies.map(({ family: f, sku, brandName }) => (
                <li key={f.id}>
                  <FamilyCard family={f} initialSku={sku} brandName={brandName} locale={locale} density="regular" />
                </li>
              ))}
            </ul>
          )}
          <div className="max-lg:hidden">
            <ProductGrid products={related} locale={locale} variant="grid" />
          </div>
        </section>
      )}
    </>
  );
}
