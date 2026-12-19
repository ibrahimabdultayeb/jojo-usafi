"use client";

import { shopCategories } from "./shop-categories";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useOptimistic, useState, useTransition } from "react";
import GlideSelect from "@/components/ui/GlideSelect";
import { FilterTabs } from "@/components/ui/FilterTabs";
import { StableText, WidthReserver } from "@/components/ui/StableText";
import type { Category } from "@/lib/catalogue/types";
import Link from "@/components/ui/LoadingLink";
import { Icon } from "@/components/ui/Icon";
import { fill, localeVariants } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";

interface ShopControlsProps {
  categories: Category[];
  activeCategory?: string;
  activeBrand?: string;
  /** Display name of the active brand (never the raw slug). */
  brandName?: string;
  kitchen: boolean;
  kitchenAvailable: boolean;
  activeSort: string;
  categoryOrder?: readonly string[] | null;
}

// All-products and sort labels reserve their widest translation; categories use canonical localized names.
export function ShopControls({ categories, activeCategory, activeBrand, brandName, kitchen, kitchenAvailable, activeSort, categoryOrder }: ShopControlsProps) {
  const router = useRouter();
  const [sorting, startSort] = useTransition();
  const [filtering, startFilter] = useTransition();
  // The router can finish before the first paint. Keep visual feedback local
  // so a fast response never delays results or prevents another selection.
  const [feedback, setFeedback] = useState<{ value: string; elapsed: boolean } | null>(null);
  const restoring = !!feedback?.elapsed && !filtering;
  useEffect(() => {
    if (!feedback) return;
    if (restoring) {
      const timer = window.setTimeout(() => setFeedback(current => current === feedback ? null : current), 140);
      return () => window.clearTimeout(timer);
    }
    if (feedback.elapsed) return; // Still waiting for the request.
    let timer: number;
    const frame = requestAnimationFrame(() => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        document.documentElement.hasAttribute("data-showroom-reduced");
      // Allow the 120ms entry fade, then a full second at full opacity.
      timer = window.setTimeout(() => {
        setFeedback(current => current === feedback ? { ...feedback, elapsed: true } : current);
      }, reduced ? 1000 : 1120);
    });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [feedback, restoring]);

  const active = kitchen ? "need:kitchen" : activeCategory ? `category:${activeCategory}` : "all";
  const [optimisticSort, setOptimisticSort] = useOptimistic(activeSort);
  const pathname = usePathname();
  const params = useSearchParams();
  const { locale, t } = useLocale();

  const sortOptions = [
    { value: "featured", label: t.shop.sortFeatured },
    { value: "price-asc", label: t.shop.sortPriceAsc },
    { value: "price-desc", label: t.shop.sortPriceDesc },
    { value: "name", label: t.shop.sortName },
  ];

  const hrefWith = useCallback(
    (key: string, value?: string) => {
      const next = new URLSearchParams(params.toString());
      if (key === "category" || key === "need") {
        next.delete("category");
        next.delete("need");
        next.delete("brand");
        if (!value) next.delete("q");
      }
      if (value) next.set(key, value);
      else next.delete(key);
      const qs = next.toString();
      return qs ? `${pathname}?${qs}` : pathname;
    },
    [params, pathname],
  );

  // Every sort label in every language. The widest of them sizes the control.
  const sortReserveVariants = [
    ...localeVariants((d) => d.shop.sortFeatured),
    ...localeVariants((d) => d.shop.sortPriceAsc),
    ...localeVariants((d) => d.shop.sortPriceDesc),
    ...localeVariants((d) => d.shop.sortName),
  ];

  function selectFilter(value: string) {
    setFeedback({ value, elapsed: false });
    startFilter(() => {
      const [key, slug] = value.split(":");
      router.push(hrefWith(key === "need" ? "need" : "category", slug), { scroll: false });
    });
  }

  const filters = [
    {value:"all",label:<StableText pick={d=>d.shop.filterAll}>{t.shop.filterAll}</StableText>},
    ...shopCategories(categories, locale, kitchenAvailable, categoryOrder).map(({ key, label, filter }) => ({
      value: filter + ":" + key, label,
    })),
  ];
  return <div className="mb-8 max-lg:mb-4 max-lg:py-3 max-lg:gap-3 flex flex-col gap-4 border-y border-slate-100 py-5 xl:flex-row xl:items-center xl:justify-between xl:gap-6">
    <div data-qa-anchor="shop-filters" className="min-w-0 flex-1">
      {activeBrand && (
        <p className="mb-3">
          <Link href={hrefWith("brand")} scroll={false} aria-label={fill(t.shop.removeBrand, { brand: brandName ?? activeBrand })}
            className="inline-flex min-h-11 max-lg:max-w-full max-lg:[overflow-wrap:anywhere] items-center gap-2 rounded-full bg-brand-50 px-4 text-sm font-bold text-brand-900 ring-1 ring-brand-300 transition-colors hover:bg-brand-100">
            {fill(t.shop.brandChip, { brand: brandName ?? activeBrand })}
            <Icon name="close" className="h-3.5 w-3.5" />
          </Link>
        </p>
      )}
      <FilterTabs className="shop-filter-tabs" label={t.shop.filterAll} value={feedback?.value ?? active} busy={!!feedback} restoring={restoring}
        locked={sorting} items={filters}
        onChange={selectFilter}
        onReselect={value => {
          if (value === "all" && params.has("q")) selectFilter(value);
        }}
      />
    </div>
    <div data-qa-anchor="shop-sort" className="shop-sort relative grid w-full shrink-0 grid-cols-1 grid-rows-1 xl:w-auto">
      <GlideSelect animateOptions id="sort" ariaLabel={t.shop.sortLabel} value={optimisticSort} onChange={value => startSort(() => {
        setOptimisticSort(value);
        router.push(hrefWith("sort", value), { scroll: false });
      })}
        options={sortOptions} busy={sorting} disabled={filtering} className="col-start-1 row-start-1 w-full"/>
      <WidthReserver className="h-12 rounded-xl border border-transparent pr-12 pl-4 text-sm font-bold" variants={sortReserveVariants}/>
    </div>
  </div>;
}
