"use client";

import { useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { fill, type Locale } from "@/lib/i18n";
import { Pager } from "@/components/admin/toolbar/AdminToolbar";
import { useAdminList, useToolbarCopy } from "@/components/admin/toolbar/useAdminList";
import { matches, options, paginate } from "@/components/admin/toolbar/model";
import { CatalogueEmpty } from "../CatalogueStates";
import Link from "@/components/ui/LoadingLink";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { Appear } from "@/components/admin/motion/Appear";
import { useAdminToast } from "@/components/admin/motion/Toast";
import { Button, EmptyState } from "@/components/admin/ui";
import { PageHeader } from "@/components/admin/kit/PageHeader";
import { AdminRoleContext } from "@/components/admin/AdminShell";
import { Icon } from "@/components/ui/Icon";
import { can } from "@/lib/admin/permissions";
import { saveProductAction, type ActionResult } from "@/lib/admin/actions";
import type { AdminProduct } from "@/lib/admin/model";
import { FILTERS } from "./productFilters";
import { statusTags, visibilityPatch, withLocalVisibility } from "./productListModel";
import { ProductRecord } from "./ProductRecord";
import styles from "./ProductsList.module.css";

/**
 * The redesigned Products list (ADMIN-UI W3-PRODUCTS-LIST, owner-approved mockup).
 *
 * The list state stays in the URL through the shared useAdminList (search `q`,
 * `filter`, `brand`, `category`, `sort`, `page`), so dashboard links and the
 * back button keep working. The toolbar is drawn here in the new style; the
 * shared AdminToolbar used by other lists is untouched.
 *
 * Costs never reach this component: the page passes only which SKUs have no
 * cost price (see catalogue-consumers.test.ts).
 */
export function ProductsBrowser({
  products,
  missingCosts,
  showCosts = false,
  title,
  subtitle,
  locale = "en",
}: {
  products: AdminProduct[];
  missingCosts?: string[];
  showCosts?: boolean;
  /** Defaults to the dictionary's Products title and subtitle. */
  title?: string;
  subtitle?: string;
  locale?: Locale;
}) {
  const copy = useToolbarCopy();
  const t = copy.adminToolbar;
  const p = copy.admin.products;
  const heading = title ?? p.title;
  const description = subtitle ?? p.subtitle;
  const router = useRouter();
  const { toast } = useAdminToast();
  const role = useContext(AdminRoleContext);
  // The save is products.editPricing on the server; the editor's switch also asks for editVisibility.
  const canEdit = can(role, "products.editVisibility") && can(role, "products.editPricing");
  const missing = useMemo(() => missingCosts && new Set(missingCosts), [missingCosts]);

  // ---------------------------------------------------------------- website switch
  const [local, setLocal] = useState<Record<string, { visible: boolean; updatedAt: string }>>({});
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const inFlight = useRef(new Set<string>());
  const shown = useMemo(() => products.map(product => withLocalVisibility(product, local[product.sku])), [products, local]);
  const latest = useRef(new Map<string, AdminProduct>());
  useEffect(() => { latest.current = new Map(shown.map(product => [product.sku, product])); }, [shown]);

  async function setVisibility(sku: string, next: boolean) {
    const product = latest.current.get(sku);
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
      toast({ message: fill(next ? p.nowShown : p.nowHidden, { name: product.name }), undo: () => void setVisibility(sku, !next) });
      router.refresh();
    } else {
      toast({ message: result.message, error: true, retry: () => void setVisibility(sku, next) });
    }
  }

  // ------------------------------------------------------------------- list state
  const statusLabels: Record<string, string> = {
    attention: t.attention, "low-stock": t.low, "out-of-stock": t.out, hidden: t.hidden, "missing-image": t.missingImage,
  };
  const statuses = [
    ...FILTERS.filter(f => f.key !== "all").map(f => ({ value: f.key as string, label: statusLabels[f.key] })),
    ...missing ? [{ value: "no-cost", label: copy.adminCosts.missing }] : [],
  ];
  const sorts = [
    { value: "catalogue", label: t.catalogue }, { value: "name", label: t.name },
    { value: "sku", label: t.sku }, { value: "price", label: t.price }, { value: "available", label: t.available },
  ];
  const list = useAdminList([
    { key: "filter", label: t.status, options: statuses },
    { key: "category", label: copy.adminProduct.category, options: options(products.map(item => item.categoryName)) },
    { key: "brand", label: t.brand, options: options(products.map(item => item.brandName)) },
  ], sorts);

  const tagged = shown.map(product => ({
    product,
    text: [product.name, product.sku, product.brandName, product.packSize, product.categoryName, product.ean, product.itf14].join(" "),
    tags: { brand: product.brandName, category: product.categoryName, filter: statusTags(product, missing) },
  }));
  // Tab counts follow the search, category and brand, but not the status itself.
  const context = { ...list, selected: { ...list.selected, filter: [] } };
  const inContext = tagged.filter(row => matches(context, row.text, row.tags));
  const counts = Object.fromEntries(statuses.map(s => [s.value, inContext.filter(row => row.tags.filter.includes(s.value)).length]));
  const visible = tagged.filter(row => list.matches(row.text, row.tags)).map(row => row.product);
  switch (list.sort) {
    case "name": visible.sort((a, b) => a.name.localeCompare(b.name)); break;
    case "sku": visible.sort((a, b) => a.sku.localeCompare(b.sku)); break;
    case "price": visible.sort((a, b) => (a.offerPrice ?? a.price) - (b.offerPrice ?? b.price)); break;
    case "available": visible.sort((a, b) => a.available - b.available); break;
  }
  const result = paginate(visible, list.page);
  const from = result.total ? (result.page - 1) * 25 + 1 : 0;
  const to = from ? from + result.rows.length - 1 : 0;

  const header = (toolbar?: ReactNode) => <PageHeader title={heading} description={description} toolbar={toolbar}
    actions={showCosts ? <Link className={styles.action} href="/admin/products/cost-prices">
      <Icon name="wallet"/>{copy.adminCosts.bulk}
    </Link> : undefined}/>;

  if (products.length === 0) {
    return <div className={`admin-kit ${styles.root}`}>
      {header()}
      <CatalogueEmpty mode="products" filtered={false} clear={() => {}}/>
    </div>;
  }

  return (
    <div className={`admin-kit ${styles.root}`}>
      {header(<Toolbar list={list} statuses={statuses} counts={counts} total={inContext.length}/>)}

      <p className={styles.meta}>
        <span role="status">{fill(p.showing, { from, to, total: result.total })}</span>
        <span>{p.barLegend}</span>
      </p>

      {visible.length === 0 ? (
        <Appear show from="none" className="admin-list-empty"><EmptyState
          title={copy.adminCatalogue.filteredTitle}
          body={p.noMatchBody}
          icon="search"
          action={<Button variant="secondary" onClick={list.clear}>{copy.admin.common.clearFilters}</Button>}
        /></Appear>
      ) : (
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
          <AnimatedList as="ul" className={styles.rows} items={result.rows} getKey={product => product.sku}
            setKey={result.page} exit reorder>
            {product => <ProductRecord product={product} locale={locale} canEdit={canEdit}
              missingCost={missing?.has(product.sku) ?? false} pending={pending[product.sku]}
              onToggle={(sku, next) => void setVisibility(sku, next)}/>}
          </AnimatedList>
        </div>
      )}
      <Pager list={list} result={result}/>
    </div>
  );
}

type Option = { value: string; label: string };

/** Search, category, brand and sort in one control style; status as tabs (a select on phones). */
function Toolbar({ list, statuses, counts, total }: {
  list: ReturnType<typeof useAdminList>;
  statuses: Option[];
  counts: Record<string, number>;
  total: number;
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
      <Icon name="chevronDown"/>
    </span>;
  };

  const status = list.selected.filter;
  const tone = (value: string) => value === "out-of-stock" ? "danger" : value === "low-stock" ? "warning" : undefined;
  const sortIndex = list.sorts.findIndex(s => s.value === list.sort);
  const activeFilters = list.selected.category.length + list.selected.brand.length + (sortIndex > 0 ? 1 : 0);
  const anything = !!list.q || status.length > 0 || activeFilters > 0;

  return <div className={styles.toolbar} data-admin-toolbar="">
    <div className={styles.bar}>
      <label className={`${styles.control} ${styles.search}`}>
        <Icon name="search"/>
        <input ref={input} type="search" aria-label={t.product} placeholder={t.product} value={draft}
          onChange={event => search(event.target.value, true)}
          onBlur={() => { if (draft !== list.q) search(draft); }}
          onKeyDown={event => { if (event.key === "Enter") search(draft); }}/>
        {draft && <button type="button" className={styles.erase} aria-label={copy.adminCatalogue.clearSearch}
          onClick={() => { search(""); input.current?.focus(); }}><Icon name="close"/></button>}
      </label>

      {/* Phones: status as a select plus a Filters disclosure. */}
      <span className={`${styles.control} ${styles.select} ${styles.showSelect} ${styles.phoneOnly}`}>
        <label htmlFor={id + "show"}>{p.show}</label>
        <select id={id + "show"} value={status.length > 1 ? "__several" : status[0] ?? ""}
          onChange={event => list.change({ filter: event.target.value === "__several" ? status : event.target.value })}>
          <option value="">{p.all} · {total}</option>
          {status.length > 1 && <option value="__several">{fill(p.selected, { count: status.length })}</option>}
          {statuses.map(s => <option key={s.value} value={s.value}>{s.label} · {counts[s.value]}</option>)}
        </select>
        <Icon name="chevronDown"/>
      </span>
      <button type="button" className={`${styles.filtersButton} ${styles.phoneOnly}`} aria-expanded={open}
        aria-controls={id + "filters"} onClick={() => setOpen(!open)}>
        <Icon name="settings"/>{t.filters}{activeFilters > 0 && <span className={styles.count}>{activeFilters}</span>}
      </button>

      <div className={styles.filters} id={id + "filters"} data-open={open}>
        {select("category", copy.adminProduct.category)}
        {select("brand", t.brand)}
        <span className={`${styles.control} ${styles.select}`}>
          <label htmlFor={id + "sort"}>{t.sort}</label>
          <select id={id + "sort"} value={list.sort}
            onChange={event => list.change({ sort: event.target.value === list.sorts[0].value ? "" : event.target.value })}>
            {list.sorts.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <Icon name="chevronDown"/>
        </span>
      </div>
      {anything && <button type="button" className={styles.clear}
        onClick={() => { list.clear(); input.current?.focus(); }}>{t.clear}</button>}
    </div>

    <div className={styles.tabs} role="group" aria-label={t.status}>
      <button type="button" className={styles.tab} aria-pressed={status.length === 0}
        onClick={() => list.change({ filter: "" })}>
        {p.all}<span className={styles.count}>{total}</span>
      </button>
      {statuses.map(s => <button key={s.value} type="button" className={styles.tab} data-tone={counts[s.value] ? tone(s.value) : undefined}
        aria-pressed={status.includes(s.value)} onClick={() => list.change({ filter: s.value })}>
        {s.label}<span className={styles.count}>{counts[s.value]}</span>
      </button>)}
    </div>
  </div>;
}
