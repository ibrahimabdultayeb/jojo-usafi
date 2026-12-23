"use client";

import { useState } from "react";
import { deferPanelNavigation, usePanelHistory } from "@/lib/a11y/panel-history";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { countMatches, type ShopFacets } from "@/lib/catalogue/shop-facets";
import type { SortKey } from "@/lib/catalogue/format";
import { fill } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";

export type Option<T extends string = string> = { value: T; label: string };
export type Selection = { active: string; selected: string[]; sort: SortKey };

export function toggleBrand(selected: string[], slug: string) {
  return selected.includes(slug) ? selected.filter(item => item !== slug) : [...selected, slug];
}

export function ShopSheet({ facets, value, categories, brands, options, apply }: {
  facets: ShopFacets;
  value: Selection;
  categories: Option[];
  brands: Option[];
  options: Option<SortKey>[];
  apply: (draft: Selection) => void;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const [all, setAll] = useState(false);
  usePanelHistory("filter", open, setOpen);
  const { active, sort, selected } = draft;
  const matches = countMatches(facets, active, selected);
  const visible = brands.filter(b => selected.includes(b.value) || countMatches(facets, active, [b.value]));
  const badge = value.selected.length + Number(value.sort !== "featured");

  function submit() {
    setOpen(false);
    if (!deferPanelNavigation(() => apply(draft))) apply(draft);
  }

  return <>
    <button type="button" className="shop-sheet-trigger" aria-haspopup="dialog" aria-expanded={open}
      aria-label={t.shop.filters} onClick={event => {
        event.currentTarget.focus({ preventScroll: true });
        setDraft(value);
        setAll(false);
        setOpen(true);
      }}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round"><path d="M3 5h10m4 0h4M3 12h3m4 0h11M3 19h10m4 0h4" />
        <circle cx="15" cy="5" r="2" /><circle cx="8" cy="12" r="2" /><circle cx="15" cy="19" r="2" /></svg>
      {t.shop.filter}
      {!!badge && <span>{badge}</span>}
    </button>
    <BottomSheet open={open} title={t.shop.filters} closeLabel={t.shop.closeFilters} onClose={() => setOpen(false)}
      footer={<>
        <button className="shop-btn shop-btn-second" type="button" onClick={() => {
          setDraft({ active: "all", sort: "featured", selected: [] });
          setAll(false);
        }}>{t.shop.clearResults}</button>
        <button type="button" className="shop-btn flex-1" onClick={submit}>
          <span aria-live="polite">{fill(matches === 1 ? t.shop.showOne : t.shop.showMany, { count: matches })}</span>
        </button>
      </>}>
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
    </BottomSheet>
  </>;
}
