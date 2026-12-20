"use client";

import { ShopSheet } from "./ShopSheet";
import "./shop.css";
import { shopCategories } from "./shop-categories";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useCallback, useEffect, useOptimistic, useState, useTransition } from "react";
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
  selected: { slug: string; name: string }[];
  kitchen: boolean;
  kitchenAvailable: boolean;
  activeSort: string;
  categoryOrder?: readonly string[] | null;
}

// All-products and sort labels reserve their widest translation; categories use canonical localized names.
export function ShopControls({ categories, activeCategory, selected, kitchen, kitchenAvailable, activeSort, categoryOrder }: ShopControlsProps) {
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

  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".showroom-header");
    if (!header) return;
    const measure = () => bar.current?.style.setProperty("--shop-top", header.offsetHeight + "px");
    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  // Phones/tablets: once the removable brand chip has scrolled under the sticky
  // bar, the bar carries a small "Brand: X" note so the shopper keeps context.
  const chipRow = useRef<HTMLDivElement>(null);
  const [chipAway, setChipAway] = useState(false);
  const branded = selected.length > 0;
  useEffect(() => {
    if (!branded) return;
    const small = matchMedia("(max-width: 1023.98px)");
    const check = () => {
      const row = chipRow.current, sticky = bar.current;
      setChipAway(!!row && !!sticky && small.matches &&
        row.getBoundingClientRect().bottom <= sticky.getBoundingClientRect().bottom);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    small.addEventListener("change", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
      small.removeEventListener("change", check);
    };
  }, [branded]);

  function resetPosition() {
    if (matchMedia("(max-width: 1023.98px)").matches) window.scrollTo({ top: 0, behavior: "instant" });
  }

  const sortOptions = [
    { value: "featured", label: t.shop.sortFeatured },
    { value: "price-asc", label: t.shop.sortPriceAsc },
    { value: "price-desc", label: t.shop.sortPriceDesc },
    { value: "name", label: t.shop.sortName },
  ];

  const hrefWith = useCallback(
    (key: string, value?: string) => {
      const next = new URLSearchParams(params.toString());
      next.delete("page");
      if (key === "category" || key === "need") {
        next.delete("category");
        next.delete("need");
        next.delete("brand");
        if (!value) next.delete("q");
      }
      if (key === "brand" && value) next.delete("brand", value);
      else if (value) next.set(key, value);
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
    resetPosition();
    setFeedback({ value, elapsed: false });
    startFilter(() => {
      const [key, slug] = value.split(":");
      router.push(hrefWith(key === "need" ? "need" : "category", slug), { scroll: false });
    });
  }

  const [loading, setLoading] = useState(false);
  const pending = filtering || sorting;
  const shownAt = useRef(0);
  useEffect(() => {
    if (!matchMedia("(max-width: 1023.98px)").matches) return;
    if (loading === pending) return;
    const delay = pending ? 300 : Math.max(0, 400 - (performance.now() - shownAt.current));
    const timer = setTimeout(() => {
      if (pending) shownAt.current = performance.now();
      setLoading(pending);
    }, delay);
    return () => clearTimeout(timer);
  }, [pending, loading]);

  const choices = shopCategories(categories, locale, kitchenAvailable, categoryOrder);
  const filters = [
    {value:"all",label:<StableText pick={d=>d.shop.filterAll}>{t.shop.filterAll}</StableText>},
    ...choices.map(({ key, label, filter }) => ({
      value: filter + ":" + key, label,
    })),
  ];
  const chips = selected.map(({ slug, name }) => (
        <p key={slug} className="mb-3">
          <Link href={hrefWith("brand", slug)} scroll={false} aria-label={fill(t.shop.removeBrand, { brand: name })}
            className="inline-flex min-h-11 max-lg:max-w-full max-lg:[overflow-wrap:anywhere] items-center gap-2 rounded-full bg-brand-50 px-4 text-sm font-bold text-brand-900 ring-1 ring-brand-300 transition-colors hover:bg-brand-100">
            {fill(t.shop.brandChip, { brand: name })}
            <Icon name="close" className="h-3.5 w-3.5" />
          </Link>
        </p>
      ));
  const activeLabel = choices.find(c => c.filter + ":" + c.key === active)?.label;
  const context = [fill(t.shop.brandChip, { brand: selected.map(b => b.name).join(", ") }), activeLabel]
    .filter(Boolean).join(" · ");
  return <>
  <div ref={bar} className="shop-bar mb-8 flex flex-col gap-4 border-y border-slate-100 py-5 xl:flex-row xl:items-center xl:justify-between xl:gap-6">
    {branded && <div aria-hidden data-shown={chipAway || undefined} data-qa="shop-context"
      className="pointer-events-none invisible absolute top-full left-0 max-w-full pt-1.5 opacity-0 transition-[opacity,visibility] duration-150 data-shown:visible data-shown:opacity-100 motion-reduce:transition-none lg:hidden [html[data-showroom-reduced]_&]:transition-none">
      <span className="block truncate rounded-full bg-brand-50 px-3 py-1 text-[13px] leading-5 font-bold text-brand-900 shadow-sm ring-1 ring-brand-300">
        {context}
      </span>
    </div>}
    <div data-qa-anchor="shop-filters" className="min-w-0 flex-1">
      {chips.length > 0 && <div className="max-lg:hidden">{chips}</div>}
      <FilterTabs className="shop-filter-tabs" label={t.shop.filterAll} value={feedback?.value ?? active} busy={!!feedback} restoring={restoring}
        locked={sorting} items={filters}
        onChange={selectFilter}
        onReselect={value => {
          if (value === "all" && params.has("q")) selectFilter(value);
        }}
      />
    </div>
    <ShopSheet active={active} selected={selected.map(b => b.slug)} sort={activeSort} options={sortOptions}
      categories={[{ value: "all", label: t.shop.filterAll }, ...choices.map(c => ({ value: c.filter + ":" + c.key, label: c.label }))]}
      pending={sorting || filtering} apply={next => {
        resetPosition();
        setFeedback(null);
        startSort(() => router.push(next.size ? pathname + "?" + next : pathname, { scroll: false }));
      }} />
    <div data-qa-anchor="shop-sort" className="shop-sort relative grid w-full shrink-0 grid-cols-1 grid-rows-1 xl:w-auto">
      <GlideSelect animateOptions id="sort" ariaLabel={t.shop.sortLabel} value={optimisticSort} onChange={value => startSort(() => {
        setOptimisticSort(value);
        router.push(hrefWith("sort", value), { scroll: false });
      })}
        options={sortOptions} busy={sorting} disabled={filtering} className="col-start-1 row-start-1 w-full"/>
      <WidthReserver className="h-12 rounded-xl border border-transparent pr-12 pl-4 text-sm font-bold" variants={sortReserveVariants}/>
    </div>
  </div>
  {loading && <div role="status" className="shop-loading grid grid-cols-2 gap-3 lg:hidden">
    <span className="sr-only">{t.common.loading}</span>
    {[0, 1, 2, 3].map(index => <div key={index} className="rounded-2xl border border-slate-200 bg-white p-3">
      <div className="aspect-square rounded-xl bg-slate-100" />
      <div className="mt-3 h-4 rounded bg-slate-200" />
      <div className="mt-2 h-4 w-2/3 rounded bg-slate-200" />
    </div>)}
  </div>}
  {chips.length > 0 && <div ref={chipRow} className="flex flex-wrap gap-x-2 lg:hidden">{chips}</div>}
  </>;
}
