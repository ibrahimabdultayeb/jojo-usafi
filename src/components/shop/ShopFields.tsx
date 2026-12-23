"use client";

import { countMatches, type ShopFacets } from "@/lib/catalogue/shop-facets";
import type { SortKey } from "@/lib/catalogue/format";
import { useLocale } from "@/lib/i18n/client";
import { toggleBrand, type Option, type Selection } from "./ShopSheet";

export function ShopFields({ draft, setDraft, all, setAll, categories, brands, options, facets }: {
  draft: Selection;
  setDraft: (next: Selection) => void;
  all: boolean;
  setAll: (next: boolean) => void;
  categories: Option[];
  brands: Option[];
  options: Option<SortKey>[];
  facets: ShopFacets;
}) {
  const { t } = useLocale();
  const { active, sort, selected } = draft;
  const visible = brands.filter(b => selected.includes(b.value) || countMatches(facets, active, [b.value]));
  return <>
    <fieldset className="shop-choices">
      <legend>{t.shop.category}</legend>
      {categories.map(item => <label key={item.value}>
        <input className="sr-only" type="radio" name="shop-category" checked={item.value === active}
          onChange={() => {
            setDraft({ ...draft, active: item.value, selected: [] });
            setAll(false);
          }} />
        <span>{item.label} · {countMatches(facets, item.value, [])}</span>
      </label>)}
    </fieldset>
    <fieldset className="shop-orders">
      <legend>{t.shop.sortLabel}</legend>
      {options.map(item => <label key={item.value}>
        <input type="radio" name="shop-sort" checked={sort === item.value}
          onChange={() => setDraft({ ...draft, sort: item.value })} />{item.label}
      </label>)}
    </fieldset>
    <fieldset className="shop-choices">
      <legend>{t.shop.brand}</legend>
      {visible.filter((b, i) => all || i < 8 || selected.includes(b.value)).map(b =>
        <label key={b.value}>
          <input className="sr-only" type="checkbox" checked={selected.includes(b.value)}
            onChange={() => setDraft({ ...draft, selected: toggleBrand(selected, b.value) })} />
          <span>{b.label}</span>
        </label>)}
      {!all && visible.length > 8 && <button className="shop-btn shop-btn-third" type="button"
        onClick={() => setAll(true)}>{t.shop.allBrands}</button>}
    </fieldset>
  </>;
}
