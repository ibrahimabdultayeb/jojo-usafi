"use client";

import { deferPanelNavigation, usePanelHistory } from "@/lib/a11y/panel-history";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import { kitchenProducts } from "@/lib/catalogue/collections";
import { searchProducts } from "@/lib/catalogue/format";
import { fill } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";

type Option = { value: string; label: string };

export function ShopSheet({ active, selected, sort, options, categories, apply, pending }: {
  active: string;
  selected: string[];
  sort: string;
  options: Option[];
  categories: Option[];
  apply: (params: URLSearchParams) => void;
  pending: boolean;
}) {
  const { t } = useLocale();
  const catalogue = useCatalogue();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  usePanelHistory("filter", open, setOpen);
  const [order, setOrder] = useState(sort);
  const [category, setCategory] = useState(active);
  const [brands, setBrands] = useState(selected);
  const query = params.get("q")?.trim() ?? "";
  const matches = useMemo(() => open
    ? searchProducts([...catalogue.products], query, catalogue.brandsById, catalogue.categories)
    : [], [open, catalogue, query]);
  const filtered = category === "need:kitchen" ? kitchenProducts(matches, catalogue.brands)
    : category === "all" ? matches : matches.filter(p =>
      p.categoryId === catalogue.categories.find(c => "category:" + c.slug === category)?.id);
  const count = filtered.filter(p => !brands.length || brands.includes(catalogue.brandsById.get(p.brandId)?.slug ?? "")).length;
  const badge = selected.length + Number(active !== "all") + Number(sort !== "featured");

  function submit() {
    const next = new URLSearchParams(params);
    for (const key of ["brand", "category", "need", "sort", "page"]) next.delete(key);
    if (order !== "featured") next.set("sort", order);
    if (category !== "all") {
      const [key, slug] = category.split(":");
      next.set(key, slug);
    }
    brands.forEach(slug => next.append("brand", slug));
    setOpen(false);
    if (!deferPanelNavigation(() => apply(next))) apply(next);
  }

  return <>
    <button type="button" aria-haspopup="dialog" aria-expanded={open} aria-busy={pending}
      className="shop-sheet-trigger flex max-lg:min-h-11 shrink-0 items-center gap-1 max-lg:rounded-full max-lg:bg-slate-900 max-lg:px-3 max-lg:text-sm max-lg:font-bold max-lg:text-white"
      onClick={() => {
        setOrder(sort);
        setCategory(active);
        setBrands(selected);
        setOpen(true);
      }}>
      <span className="lg:hidden">{t.shop.filters}</span>
      {badge > 0 && <span className="lg:hidden grid size-5 place-items-center rounded-full bg-white text-xs text-slate-900">{badge}</span>}
      <span className="hidden lg:grid">
        <span className="glide-select">
          <span className="glide-select__trigger">
            <span className="glide-select__width">
              <span className="glide-select__label">{t.shop.brand}{selected.length > 0 && ` (${selected.length})`}</span>
            </span>
            <Icon name="chevronDown" className="glide-select__chevron" />
          </span>
        </span>
      </span>
    </button>
    <BottomSheet open={open} title={t.shop.filters} closeLabel={t.shop.closeFilters} onClose={() => setOpen(false)}
      footer={<>
        <button className="min-h-11 min-w-11 font-bold text-brand-800" onClick={() => {
          setOrder("featured"); setBrands([]); setCategory("all");
        }}>{t.shop.clearResults}</button>
        <button className="min-h-12 flex-1 rounded-full bg-brand-700 px-3 font-bold text-white" onClick={submit}>
          <span aria-live="polite">{fill(count === 1 ? t.shop.showOne : t.shop.showMany, { count })}</span>
        </button>
      </>}>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 font-bold">{t.shop.category}</legend>
        {categories.map(item => <label key={item.value} className="shop-choice">
          <input className="sr-only" type="radio" name="shop-category" checked={item.value === category}
            onChange={() => setCategory(item.value)} />{item.label}
        </label>)}
      </fieldset>
      <fieldset className="mt-4">
        <legend className="font-bold">{t.shop.sortLabel}</legend>
        {options.map(item => <label key={item.value} className="flex min-h-11 items-center gap-3">
          <input type="radio" name="shop-sort" className="size-5 accent-brand-700" checked={order === item.value}
            onChange={() => setOrder(item.value)} />{item.label}
        </label>)}
      </fieldset>
      <fieldset className="mt-4 flex flex-wrap gap-2">
        <legend className="mb-2 font-bold">{t.shop.brand}</legend>
        {catalogue.brands.filter(b => catalogue.products.some(p => p.brandId === b.id)).map(b =>
          <label key={b.slug} className="shop-choice">
            <input type="checkbox" className="size-4 accent-brand-700" checked={brands.includes(b.slug)}
              onChange={event => setBrands(event.target.checked ? [...brands, b.slug] : brands.filter(slug => slug !== b.slug))} />
            {b.name}
          </label>)}
      </fieldset>
    </BottomSheet>
  </>;
}
