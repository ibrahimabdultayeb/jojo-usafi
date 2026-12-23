"use client";

import { SectionLoader } from "@/components/ui/Loader";
import { useRef, useState } from "react";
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
  // Keep the dialog, focus, draft and panel history available immediately.
  // Load the choices on intent, with a fresh attempt after a network error.
  const [Fields, setFields] = useState<typeof import("./ShopFields").ShopFields>();
  const [failed, setFailed] = useState(false);
  const loading = useRef(false);
  function prepare() {
    if (Fields || loading.current) return;
    loading.current = true;
    setFailed(false);
    import("./ShopFields").then(
      module => setFields(() => module.ShopFields),
      () => setFailed(true),
    ).finally(() => { loading.current = false; });
  }
  const matches = Fields ? countMatches(facets, draft.active, draft.selected) : 0;
  const badge = value.selected.length + Number(value.sort !== "featured");

  function submit() {
    setOpen(false);
    if (!deferPanelNavigation(() => apply(draft))) apply(draft);
  }

  return <>
    <button type="button" className="shop-sheet-trigger" aria-haspopup="dialog" aria-expanded={open}
      onFocus={prepare} onPointerEnter={prepare} onPointerDown={prepare}
      aria-label={t.shop.filters} onClick={event => {
        prepare();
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
      footer={Fields ? <>
        <button className="shop-btn shop-btn-second" type="button" onClick={() => {
          setDraft({ active: "all", sort: "featured", selected: [] });
          setAll(false);
        }}>{t.shop.clearResults}</button>
        <button type="button" className="shop-btn flex-1" onClick={submit}>
          <span aria-live="polite">{fill(matches === 1 ? t.shop.showOne : t.shop.showMany, { count: matches })}</span>
        </button>
      </> : null}>
      {Fields ? <Fields draft={draft} setDraft={setDraft} all={all} setAll={setAll}
        categories={categories} brands={brands} options={options} facets={facets} />
        : <div className="flex h-[70svh] items-center justify-center">
          {failed ? <button className="shop-btn" type="button" onClick={prepare}>{t.shop.retry}</button>
            : <SectionLoader label={t.common.loading} />}
        </div>}
    </BottomSheet>
  </>;
}
