import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ShopResults } from "@/components/shop/ShopReturn";
import { getSiteContent } from "@/lib/site-content";
import { SearchMeasured } from "@/lib/analytics/StorefrontEvents";
import { searchLabel } from "@/lib/analytics/search";
import { categoryBlurb, categoryLabel } from "@/lib/catalogue/category-labels";
import Link from "@/components/ui/LoadingLink";
import { Suspense } from "react";
import { ShopGrid } from "@/components/shop/ShopGrid";
import { ShopControls } from "@/components/shop/ShopControls";
import { Icon } from "@/components/ui/Icon";
import {
  getCatalogue,
  searchProducts,
  sortProducts,
  type SortKey,
} from "@/lib/catalogue/queries";
import { hasKitchenCollection, kitchenProducts } from "@/lib/catalogue/collections";
import { fill, getDictionary, localePath, type Locale } from "@/lib/i18n";
import { showroomCopy } from "@/components/home/showroom-copy";

export type ShopSearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

interface ShopViewProps {
  locale: Locale;
  searchParams: ShopSearchParams;
}

export async function ShopView({ locale, searchParams }: ShopViewProps) {
  const t = getDictionary(locale);
  const params = await searchParams;
  const content = await getSiteContent(locale);
  const categorySlug = first(params.category);
  const brandSlugs = [params.brand ?? []].flat();
  const kitchen = first(params.need) === "kitchen" && !categorySlug;
  const query = first(params.q)?.trim() ?? "";
  const sort = (first(params.sort) ?? "featured") as SortKey;

  const { categories, brands, products: allProducts } = await getCatalogue();
  const category = categorySlug ? categories.find((c) => c.slug === categorySlug) : undefined;
  const selected = brands.filter(b => brandSlugs.includes(b.slug));
  const brand = selected.length === 1 ? selected[0] : undefined;

  let list = allProducts;
  if (category) list = list.filter((p) => p.categoryId === category.id);
  if (selected.length) list = list.filter(p => selected.some(b => b.id === p.brandId));
  if (kitchen) list = kitchenProducts(list, brands);
  // Stable relevance ranking breaks ties in featured order. Explicit sorts take priority.
  if (sort === "featured") list = sortProducts(list, sort);
  list = searchProducts(list, query, new Map(brands.map(b => [b.id, b])), categories);
  if (sort !== "featured") list = sortProducts(list, sort);

  const heading = (category ? categoryLabel(category, locale) : undefined) ?? brand?.name ?? (kitchen ? showroomCopy(locale).categories[1][0] : t.shop.allProducts);
  const blurb =
    (category ? categoryBlurb(category, locale) : undefined) ??
    (brand ? fill(t.shop.brandBlurb, { brand: brand.name }) : kitchen ? showroomCopy(locale).categories[1][1] : t.shop.allBlurb);
  const shop = localePath(locale, "/shop");

  return (
    <div className="shop-shell shell py-8 md:py-12 max-lg:py-4! max-lg:[&_.storefront-breadcrumbs]:mb-3! max-lg:[&_.storefront-breadcrumbs_a]:min-w-11! max-lg:[&_.storefront-breadcrumbs_a]:py-2!">
      {query && <SearchMeasured key={query} term={searchLabel(query)} results={list.length} />}
      <Breadcrumbs
        label={t.a11y.breadcrumb}
        links={[
          { href: localePath(locale, "/"), label: t.shop.breadcrumbHome },
          ...(category || brand || kitchen ? [{ href: shop, label: t.shop.breadcrumbShop }] : []),
        ]}
        current={category || brand || kitchen ? heading : t.shop.breadcrumbShop}
      />

      <header className="mb-6 max-lg:mb-4">
        <h1 tabIndex={-1} className="font-display text-3xl font-bold tracking-tight text-slate-900 md:text-5xl max-lg:[overflow-wrap:anywhere]">
          {heading}
        </h1>
        <p className="mt-2 max-w-2xl text-sm font-medium text-slate-500 md:text-base">{blurb}</p>
      </header>

      <Suspense fallback={<div className="mb-8 h-24 border-y border-slate-100" />}>
        <ShopControls resultsKey={JSON.stringify([categorySlug, kitchen, brandSlugs, query, sort])}
          categoryOrder={content.categoryOrder} categories={categories} activeCategory={categorySlug} selected={selected} kitchen={kitchen} kitchenAvailable={hasKitchenCollection({ products: allProducts, brands })} activeSort={sort} />
      </Suspense>

      {query && (
        <div className="mb-4 inline-flex max-w-full items-center gap-3 rounded-3xl border border-blue-100 bg-blue-50 pl-4 pr-1 text-sm text-slate-800">
          <span className="min-w-0 py-2 [overflow-wrap:anywhere]">
            {t.shop.resultsFor} <strong>&ldquo;{query}&rdquo;</strong>
          </span>
          <Link href={shop} scroll={false} aria-label={t.header.clearSearch}
            className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-3 font-bold text-blue-800 hover:underline">
            {t.shop.clearResults}
            <Icon name="close" className="size-4" />
          </Link>
        </div>
      )}

      <h2 aria-live="polite" aria-atomic="true" className="mb-5 text-xs max-lg:mb-3 max-lg:text-sm font-bold text-slate-600">
        {fill(list.length === 1 ? t.shop.countOne : t.shop.countMany, { count: list.length })}
        {query && <span className="sr-only"> {t.shop.matching} {query}</span>}
      </h2>

      {list.length > 0 ? (
        <ShopResults><ShopGrid products={list} locale={locale} /></ShopResults>
      ) : (
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-slate-200 px-6 py-16 text-center max-lg:px-4 max-lg:py-7 max-lg:gap-3">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <Icon name="search" className="h-7 w-7" />
          </span>
          <div>
            <p className="font-display text-lg font-bold text-slate-900">{t.shop.emptyTitle}</p>
            <p className="mt-1 max-w-sm text-sm font-medium text-slate-500">{t.shop.emptyBody}</p>
          </div>
          <Link
            href={shop}
            className="storefront-action flex min-h-12 items-center rounded-full bg-slate-900 px-6 font-display text-sm font-bold text-white transition-colors hover:bg-brand-600"
          >
            {t.shop.emptyCta}
          </Link>
        </div>
      )}
    </div>
  );
}
