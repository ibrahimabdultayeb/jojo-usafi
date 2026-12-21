"use client";

import { useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { fill, type Locale } from "@/lib/i18n";
import { ListPreferences } from "@/components/admin/toolbar/AdminToolbar";
import { useAdminList, useToolbarCopy } from "@/components/admin/toolbar/useAdminList";
import { CatalogueResults, useCatalogueList } from "./CatalogueResults";
import Link from "@/components/ui/LoadingLink";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { useAdminToast } from "@/components/admin/motion/Toast";
import { Sheet, useSheetPresence } from "@/components/admin/ui";
import { Segment } from "@/components/admin/kit/Segment";
import { PageHeader } from "@/components/admin/kit/PageHeader";
import { AdminRoleContext } from "@/components/admin/AdminShell";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { can } from "@/lib/admin/permissions";
import { saveProductAction, type ActionResult } from "@/lib/admin/actions";
import type { AdminProduct } from "@/lib/admin/model";
import { visibilityPatch, withLocalVisibility } from "./productListModel";
import { ProductRecord } from "./ProductRecord";
import styles from "./ProductsList.module.css";

export function ProductsBrowser({ showCosts, locale }: { showCosts: boolean; locale: Locale }) {
  const copy = useToolbarCopy();
  const p = copy.admin.products;
  const heading = p.title;
  const description = p.subtitle;
  const router = useRouter();
  const { toast } = useAdminToast();
  const role = useContext(AdminRoleContext);
  // The save is products.editPricing on the server; the editor's switch also asks for editVisibility.
  const canEdit = can(role, "products.editVisibility") && can(role, "products.editPricing");
  const workspace = useCatalogueList("products", showCosts);
  const { list, result, controls, reload } = workspace;
  const costBySku = new Map(result?.rows.map(row => [row.sku, row.missingCost]));

  // ---------------------------------------------------------------- website switch
  const [local, setLocal] = useState<Record<string, { visible: boolean; updatedAt: string }>>({});
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const inFlight = useRef(new Set<string>());
  const products = result?.rows;
  const shown = useMemo(() => products?.map(product => withLocalVisibility(product, local[product.sku])) ?? [], [products, local]);
  const latest = useRef(new Map<string, AdminProduct>());
  useEffect(() => { latest.current = new Map(shown.map(product => [product.sku, product])); }, [shown]);

  async function setVisibility(sku: string, next: boolean, saved?: AdminProduct) {
    const product = latest.current.get(sku) ?? saved;
    const patch = product && visibilityPatch(product, next);
    if (!product || !patch || inFlight.current.has(sku)) return;
    inFlight.current.add(sku);
    setPending(current => ({ ...current, [sku]: next }));
    let result: ActionResult;
    try { result = await saveProductAction(product.id, patch, product.updatedAt); }
    catch { result = { ok: false, message: copy.adminProduct.saveFailed }; }
    inFlight.current.delete(sku);
    setPending(current => { const rest = { ...current }; delete rest[sku]; return rest; });
    if (result.ok) {
      const updatedAt = result.updatedAt;
      if (updatedAt) setLocal(current => ({ ...current, [sku]: { visible: next, updatedAt } }));
      toast({ message: fill(next ? p.nowShown : p.nowHidden, { name: product.name }), undo: () => void setVisibility(sku, !next, { ...product, updatedAt }) });
      reload();
      router.refresh();
    } else {
      toast({ message: result.message, error: true, retry: () => void setVisibility(sku, next, saved) });
    }
  }

  const choices = [
    { value: "", label: p.all, count: result?.context },
    ...controls.statuses.map(option => ({ ...option, count: result ? result.statuses[option.value] ?? 0 : undefined })),
  ];
  const status = list.selected.filter;
  if (status.length > 1) {
    choices.push({ value: "__several", label: fill(p.selected, { count: status.length }), count: result?.total });
  }

  return (
    <div className={`admin-kit ${styles.root}`}>
      <PageHeader title={heading} description={description}
        actions={showCosts ? <Link prefetch={false} className={styles.action} href="/admin/products/cost-prices">
          <AdminIcon name="money" size={16} />{copy.adminCosts.bulk}
        </Link> : undefined}/>

      <CatalogueResults workspace={workspace} toolbar={<Toolbar list={list} statuses={choices}/>}>
        {() => <>
          <p className={styles.meta}>{p.barLegend}</p>
        <div className={styles.list}>
          <div className={styles.head} aria-hidden="true">
            <span>{p.colProduct}</span>
            <span className={styles.headSize}>{p.colSize}</span>
            <span className={styles.headCategory}>{copy.adminProduct.category}</span>
            <span className={styles.headPrice}>{copy.adminProduct.priceTitle}</span>
            <span className={styles.headHold}>{p.colHold}</span>
            <span className={styles.headStock}>{copy.adminProduct.available}</span>
            <span className={styles.headWeb}>{p.colWebsite}</span>
          </div>
          <AnimatedList as="ul" className={styles.rows} items={shown} getKey={product => product.sku}
            setKey={result?.page} exit reorder>
            {product => <ProductRecord query={list.resetKey} product={product} locale={locale} canEdit={canEdit}
              missingCost={costBySku.get(product.sku) ?? false} pending={pending[product.sku]}
              onToggle={(sku, next) => void setVisibility(sku, next)}/>}
          </AnimatedList>
        </div>
        </>}
      </CatalogueResults>
    </div>
  );
}

/** Keep the same status choices and counts on wide and narrow screens. */
function Toolbar({ list, statuses }: {
  list: ReturnType<typeof useAdminList>;
  statuses: { value: string; label: string; count: number | undefined }[];
}) {
  const copy = useToolbarCopy();
  const t = copy.adminToolbar;
  const p = copy.admin.products;
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [draft, setDraft] = useState(list.q);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setDraft(list.q);
    return () => clearTimeout(timer.current);
  }, [list.q]);

  function search(value: string, delay = false) {
    setDraft(value);
    clearTimeout(timer.current);
    if (delay && value) timer.current = window.setTimeout(() => list.change({ q: value }), 180);
    else list.change({ q: value });
  }

  const facet = (key: string) => list.facets.find(f => f.key === key)!;
  const select = (key: string, label: string) => {
    const chosen = list.selected[key];
    const value = chosen.length > 1 ? "__several" : chosen[0] ?? "";
    return <span className={`${styles.control} ${styles.select}`}>
      <label htmlFor={id + key}>{label}</label>
      <select id={id + key} value={value} onChange={event => list.change({ [key]: event.target.value === "__several" ? chosen : event.target.value })}>
        <option value="">{p.all}</option>
        {chosen.length > 1 && <option value="__several">{fill(p.selected, { count: chosen.length })}</option>}
        {facet(key).options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <AdminIcon name="chevronDown" size={16} />
    </span>;
  };

  const status = list.selected.filter;
  const chooseStatus = (value: string) => list.change({ filter: value === "__several" ? status : value });
  const sortIndex = list.sorts.findIndex(s => s.value === list.sort);
  const activeFilters = list.selected.category.length + list.selected.brand.length + (sortIndex > 0 ? 1 : 0);
  const anything = !!list.q || status.length > 0 || activeFilters > 0;
  const inSheet = useSheetPresence(open);

  const fields = <>
    {select("category", copy.adminProduct.category)}
    {select("brand", t.brand)}
    <span className={`${styles.control} ${styles.select}`}>
      <label htmlFor={id + "sort"}>{t.sort}</label>
      <select id={id + "sort"} value={list.sort}
        onChange={event => list.change({ sort: event.target.value === list.sorts[0].value ? "" : event.target.value })}>
        {list.sorts.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
      </select>
      <AdminIcon name="chevronDown" size={16} />
    </span>
  </>;

  return <div className={styles.toolbar} data-admin-toolbar="">
    <div className={styles.bar}>
      <label className={`${styles.control} ${styles.search}`}>
        <AdminIcon name="search" size={16} />
        <input ref={input} type="search" aria-label={t.product} placeholder={t.product} value={draft}
          onChange={event => search(event.target.value, true)}
          onBlur={() => { if (draft !== list.q) search(draft); }}
          onKeyDown={event => { if (event.key === "Enter") search(draft); }}/>
        {draft && <button type="button" className={styles.erase} aria-label={copy.adminCatalogue.clearSearch}
          onClick={() => { search(""); input.current?.focus(); }}><AdminIcon name="close" size={16} /></button>}
      </label>

      <button type="button" className={`${styles.filtersButton} ${styles.phoneOnly}`} aria-expanded={open}
        aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <AdminIcon name="filter" size={16} />{t.filters}<span className={styles.count} style={{ visibility: activeFilters ? "visible" : "hidden" }}>{activeFilters}</span>
      </button>

      {inSheet ? <Sheet open={open} title={t.filters} onClose={() => setOpen(false)}>
        <div className={styles.sheetFilters + " admin-kit"}>{fields}</div>
      </Sheet> : <div className={styles.filters}>{fields}</div>}
      <button type="button" className={styles.clear} style={{ visibility: anything ? "visible" : "hidden" }}
        onClick={() => { list.clear(); input.current?.focus(); }}>{t.clear}</button>
    </div>

    <div className={styles.preferences}><ListPreferences list={list}/></div>
    <Segment label={t.status} items={statuses} value={status.length > 1 ? "__several" : status[0] ?? ""}
      onChange={chooseStatus} onReselect={chooseStatus}/>
  </div>;
}
