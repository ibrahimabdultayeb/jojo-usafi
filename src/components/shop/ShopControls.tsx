"use client";

import { afterPageUnlock } from "@/lib/a11y/scroll-lock";
import { useShopPosition } from "./ShopReturn";
import type { ShopCounts } from "@/lib/catalogue/shelf-request";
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

type FilterChange = { href: string; filter?: string; sort?: string };

interface ShopControlsProps {
  counts: ShopCounts;
  resultsKey: string;
  categories: Category[];
  activeCategory?: string;
  selected: { slug: string; name: string }[];
  kitchen: boolean;
  kitchenAvailable: boolean;
  activeSort: string;
  categoryOrder?: readonly string[] | null;
}

// All-products and sort labels reserve their widest translation; categories use canonical localized names.
export function ShopControls({ counts, resultsKey, categories, activeCategory, selected, kitchen, kitchenAvailable, activeSort, categoryOrder }: ShopControlsProps) {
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
    const toolbar = bar.current;
    if (!header || !toolbar) return;
    const measure = () => {
      toolbar.style.setProperty("--shop-top", header.offsetHeight + "px");
      toolbar.parentElement?.style.setProperty("--shop-feedback-top", header.offsetHeight + toolbar.offsetHeight + "px");
    };
    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(header);
    observer.observe(toolbar);
    return () => observer.disconnect();
  }, []);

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

  const [retry, setRetry] = useState<FilterChange | null>(null);
  useEffect(() => {
    const clear = () => {
      setRetry(null);
      setFeedback(null);
    };
    window.addEventListener("popstate", clear);
    return () => window.removeEventListener("popstate", clear);
  }, []);
  function navigate(change: FilterChange) {
    // Next falls back to a full document navigation when an offline route
    // request fails. Keep both the current results and the intended URL.
    if (!navigator.onLine) {
      setRetry(change);
      return;
    }
    const { href, filter, sort } = change;
    setFeedback(filter ? { value: filter, elapsed: false } : null);
    const start = filter ? startFilter : startSort;
    start(() => {
      // Remove the retry notice with the new results. Removing it earlier
      // lets scroll anchoring overwrite the saved position of the old list.
      setRetry(null);
      if (sort) setOptimisticSort(sort);
      router.push(href, { scroll: false });
    });
  }

  function selectFilter(value: string) {
    const [key, slug] = value.split(":");
    navigate({ href: hrefWith(key === "need" ? "need" : "category", slug), filter: value });
  }

  const [loading, setLoading] = useState(false);
  useShopPosition(resultsKey, loading);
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
        <p key={slug} className="lg:flex max-lg:shrink-0 max-lg:max-w-full">
          <Link href={hrefWith("brand", slug)} scroll={false}
            onNavigate={event => {
              event.preventDefault();
              navigate({ href: hrefWith("brand", slug) });
            }} aria-label={fill(t.shop.removeBrand, { brand: name })}
            className="inline-flex min-h-11 max-lg:max-w-full max-lg:[overflow-wrap:anywhere] items-center gap-2 rounded-full bg-brand-50 px-4 text-sm font-bold text-brand-900 ring-1 ring-brand-300 transition-colors hover:bg-brand-100">
            {fill(t.shop.brandChip, { brand: name })}
            <Icon name="close" className="h-3.5 w-3.5" />
          </Link>
        </p>
      ));
  return <>
  <div ref={bar} className={`shop-bar mb-8 flex flex-col gap-4 border-y border-slate-100 py-5 ${chips.length ? "max-lg:h-auto! max-lg:flex-wrap! max-lg:gap-y-0!" : ""}`}>
    <BackToTop />
    {chips.length > 0 && (
      <div data-qa="shop-context" className="-order-2 flex min-w-0 basis-full gap-2 overflow-x-auto p-1 lg:flex-wrap lg:overflow-visible lg:p-0">
        {chips}
      </div>
    )}
    <div data-qa-anchor="shop-filters" className="min-w-0 flex-1">
      <FilterTabs className="shop-filter-tabs" label={t.shop.filterAll} value={feedback?.value ?? active} busy={!!feedback} restoring={restoring}
        locked={sorting} items={filters}
        onChange={selectFilter}
        onReselect={value => {
          if (value === "all" && params.has("q")) selectFilter(value);
        }}
      />
    </div>
    <ShopSheet counts={counts} active={active} selected={selected.map(b => b.slug)} sort={activeSort} options={sortOptions}
      categories={[{ value: "all", label: t.shop.filterAll }, ...choices.map(c => ({ value: c.filter + ":" + c.key, label: c.label }))]}
      pending={sorting || filtering} apply={next => {
        // Replacing the results can move the viewport even with scroll: false.
        // Keep the current page intact until the closing sheet has left.
        afterPageUnlock(() => {
          if (!bar.current?.isConnected) return;
          navigate({ href: next.size ? pathname + "?" + next : pathname });
        });
      }} />
    <div data-qa-anchor="shop-sort" className="shop-sort relative grid grid-cols-1 grid-rows-1 items-center">
      <GlideSelect animateOptions id="sort" ariaLabel={t.shop.sortLabel} value={optimisticSort} onChange={value => navigate({ href: hrefWith("sort", value), sort: value })}
        options={sortOptions} busy={sorting} disabled={filtering} className="col-start-1 row-start-1 w-full"/>
      <WidthReserver className="border border-transparent pr-12 pl-4 text-sm font-bold" variants={sortReserveVariants}/>
    </div>
  </div>
  {retry && <div role="status" className="sticky z-20 -mt-2 mb-3 flex items-center justify-between gap-2 rounded-xl bg-slate-100 px-3 text-sm text-slate-900 top-[var(--shop-feedback-top)] lg:static">
    {t.shop.offline}
    <button type="button" className="min-h-11 shrink-0 font-bold text-brand-800 underline" onClick={() => navigate(retry)}>
      {t.shop.retry}
    </button>
  </div>}
  {loading && <div role="status" className="shop-loading grid grid-cols-2 gap-3 lg:hidden">
    <span className="sr-only">{t.common.loading}</span>
    {[0, 1, 2, 3].map(index => <div key={index} className="rounded-2xl border border-slate-200 bg-white p-3">
      <div className="aspect-square rounded-xl bg-slate-100" />
      <div className="mt-3 h-4 rounded bg-slate-200" />
      <div className="mt-2 h-4 w-2/3 rounded bg-slate-200" />
    </div>)}
  </div>}
  </>;
}

// Own this button inside the toolbar. A portal from the grid can otherwise
// insert a child before the separately streamed toolbar has hydrated.
function BackToTop() {
  const { t } = useLocale();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const narrow = matchMedia("(width < 1024px)");
    const update = () => setShow(narrow.matches && scrollY >= innerHeight * 2);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  if (!show) return null;
  return <button type="button" aria-label={t.shop.top}
    className="-order-1 grid size-11 shrink-0 place-items-center rounded-full bg-slate-900 text-white shadow-lg"
    onClick={() => {
      document.querySelector<HTMLElement>(".shop-shell h1")?.focus({ preventScroll: true });
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-showroom-reduced");
      window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
    }}>
    <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12l7-7 7 7M12 5v15" /></svg>
  </button>;
}
