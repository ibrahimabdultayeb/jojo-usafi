"use client";

import { startTransition, useEffect, useLayoutEffect, useOptimistic, useRef, useState, useTransition, type MouseEvent, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { countMatches, type ShopFacets } from "@/lib/catalogue/shop-facets";
import { shopHref, type ShopQuery } from "@/lib/catalogue/shop-address";
import { fill } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { ShopSheet, toggleBrand, type Option, type Selection } from "./ShopSheet";
import { useShopPosition } from "./ShopReturn";
import { ShopPlaceholder } from "./ShopPlaceholder";
import { OfflineAction } from "./paging/layout";
import type { Position } from "./paging/Controls";
import "./shop.css";

type Props = Selection & {
  categories: Option[];
  brands: Option[];
  facets: ShopFacets;
  search: string;
  position: Position;
  children: ReactNode;
};

function categoryChange(active: string): ShopQuery {
  const [key, slug] = active.split(":");
  return { category: key === "category" ? slug : undefined, need: key === "need" ? slug : undefined, brand: [] };
}

export function ShopControls({ active, categories, selected, brands, facets, sort, search, position, children }: Props) {
  const { t } = useLocale();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [loading, setLoading] = useState(false);
  const [retry, setRetry] = useState<(() => void) | null>(null);
  const [current, choose] = useOptimistic(active);
  const shell = useRef<HTMLDivElement>(null);
  // Ordinary category links work from the first paint. Only small screens
  // need the draggable segment. A failed chunk leaves those links usable.
  const [FilterTabs, setTabs] = useState<typeof import("@/components/ui/FilterTabs").FilterTabs>();
  useEffect(() => {
    const small = matchMedia("(width < 1024px)");
    let live = true;
    const enhance = () => {
      if (small.matches) import("@/components/ui/FilterTabs").then(
        // The links already work. Let the first cart interaction interrupt
        // the segment's measuring and setup if the chunk arrives mid-tap.
        module => { if (live) startTransition(() => setTabs(() => module.FilterTabs)); },
        () => { /* Retry on the next online event or viewport change. */ },
      );
    };
    enhance();
    small.addEventListener("change", enhance);
    window.addEventListener("online", enhance);
    return () => {
      live = false;
      small.removeEventListener("change", enhance);
      window.removeEventListener("online", enhance);
    };
  }, []);
  useShopPosition(JSON.stringify([active, selected, sort, search]), position.page, position.perPage, pending);
  useLayoutEffect(() => {
    const header = document.querySelector<HTMLElement>(".showroom-header");
    const root = shell.current;
    if (!header || !root) return;
    const measure = () => root.style.setProperty("--shop-top", header.offsetHeight + "px");
    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const clear = () => setRetry(null);
    window.addEventListener("popstate", clear);
    return () => window.removeEventListener("popstate", clear);
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => setLoading(pending), pending ? 300 : 0);
    return () => clearTimeout(timer);
  }, [pending]);

  const options = [
    { value: "featured", label: t.shop.sortFeatured },
    { value: "price-asc", label: t.shop.sortPriceAsc },
    { value: "price-desc", label: t.shop.sortPriceDesc },
    { value: "name", label: t.shop.sortName },
  ] as const;
  const choices = [{ value: "all", label: t.shop.filterAll }, ...categories];
  const heading = search ? t.shop.resultsFor + " “" + search + "”"
    : categories.find(c => c.value === active)?.label ??
      (selected.length === 1 ? brands.find(b => selected.includes(b.value))?.label : null) ?? t.shop.allProducts;
  const href = (change: ShopQuery) => shopHref(path, new URLSearchParams(params.toString()), position,
    params.has("per") ? undefined : position.perPage, change);

  function navigate(change: ShopQuery, category = active) {
    if (!navigator.onLine) {
      setRetry(() => () => navigate(change, category));
      return;
    }
    start(() => {
      setRetry(null);
      choose(category);
      router.push(href(change), { scroll: false });
    });
  }
  function link(change: ShopQuery, category = active) {
    return { href: href(change), onClick(event: MouseEvent<HTMLAnchorElement>) {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigate(change, category);
    } };
  }
  const count = position.total;
  return <div className="shop-shell" ref={shell}>
    <header className="shop-title">
      <h1 tabIndex={-1} title={heading} className="font-display">{heading}</h1>
      <span aria-live="polite">{fill(count === 1 ? t.shop.countOne : t.shop.countMany, { count })}</span>
      {search && <a {...link({ search: "" })} aria-label={t.header.clearSearch}>
        <Icon name="close" width={20} height={20} />
      </a>}
    </header>
    <div className="shop-bar">
      <nav aria-label={t.shop.category}>
        {choices.map(c => <a key={c.value} {...link(categoryChange(c.value), c.value)}
          aria-current={current === c.value ? "page" : undefined}>{c.label}</a>)}
      </nav>
      {FilterTabs && <FilterTabs className="shop-filter-tabs" label={t.shop.category} items={choices} value={current}
        busy={pending && current !== active} onChange={next => navigate(categoryChange(next), next)} />}
      <ShopSheet value={{ active, selected, sort }} options={[...options]} categories={choices}
        brands={brands} facets={facets} apply={draft => navigate({
          ...categoryChange(draft.active), sort: draft.sort, brand: draft.selected,
        }, draft.active)} />
    </div>
    {retry && <div role="status" className="shop-offline">
      {t.shop.offline}
      <button type="button" className="shop-btn shop-btn-third" onClick={() => {
        if (navigator.onLine) { setRetry(null); retry(); }
      }}>{t.shop.retry}</button>
    </div>}
    <div className="shop-layout">
      <aside className="shop-side">
        <h2>{t.shop.sortLabel}</h2>
        {options.map(item => <a key={item.value} {...link({ sort: item.value })}
          aria-current={item.value === sort || undefined}>{item.label}</a>)}
        <h2>{t.shop.brand}</h2>
        {brands.map(({ value, label }) => {
          const n = countMatches(facets, active, [value]);
          const checked = selected.includes(value);
          if (!n && !checked) return null;
          return <a key={value} data-brand={value} {...link({ brand: toggleBrand(selected, value) })}
            aria-current={checked || undefined} aria-label={fill(checked ? t.shop.removeBrand : t.shop.brandChip, { brand: label })}>
            {label}<span>{n}</span>
          </a>;
        })}
      </aside>
      <div className="shop-results" aria-busy={pending}>
        {pending && loading && <ShopPlaceholder />}
        <OfflineAction.Provider value={action => setRetry(() => action)}>{children}</OfflineAction.Provider>
      </div>
    </div>
  </div>;
}
