"use client";

import { useSearchParams } from "next/navigation";
import { useContext, type ReactNode } from "react";
import { CataloguePhoto } from "./CataloguePhoto";
import { fill } from "@/lib/i18n";
import { useAdminLocaleValue as useLocale } from "@/components/admin/AdminLocale";
import { formatTsh } from "@/lib/admin/format";
import { can } from "@/lib/admin/permissions";
import type { CataloguePage, CatalogueRow } from "@/lib/admin/catalogue-page";
import Link from "@/components/ui/LoadingLink";
import { AdminState } from "../AdminState";
import { AdminRoleContext } from "../AdminShell";
import { CatalogueEmpty, CatalogueForbidden, CatalogueLoading } from "../CatalogueStates";
import { AdminIcon } from "../kit/AdminIcon";
import { Board } from "../toolbar/Board";
import { Pager } from "../toolbar/AdminToolbar";
import { parseList } from "../toolbar/model";
import { useAdminList, useToolbarCopy } from "../toolbar/useAdminList";
import { usePagedData } from "../toolbar/usePagedData";
import { catalogueControls, productHref, requestedChoices, type CatalogueKind } from "./catalogueControls";
import styles from "./CatalogueResults.module.css";

export function useCatalogueList(kind: CatalogueKind, costs = false) {
  const dict = useToolbarCopy();
  const params = useSearchParams();
  const initial = catalogueControls(kind, dict, requestedChoices(params), costs);
  const state = useAdminList(initial.facets, initial.sorts, [], { id: kind, board: true });
  const load = usePagedData<CataloguePage>(state, "/admin/" + kind + "/records");
  const result = load.data?.result;
  const controls = result ? catalogueControls(kind, dict, result, costs) : initial;
  const { selected } = parseList(new URLSearchParams(state.resetKey), controls.facets, controls.sorts);
  return { ...load, kind, controls, result, list: { ...state, facets: controls.facets, selected } };
}

type Workspace = ReturnType<typeof useCatalogueList>;

function CatalogueBoardCard({ row, kind, query }: { row: CatalogueRow; kind: CatalogueKind; query: string }) {
  const { t, locale } = useLocale();
  const role = useContext(AdminRoleContext);
  const inventory = kind === "inventory";
  const receive = inventory && can(role, "products.editStock");
  const href = productHref(row.sku, kind, query, locale);
  const target = receive ? productHref(row.sku, kind, query, locale, true) : href;
  const p = t.adminProduct;
  return <article data-sku={row.sku} className={styles.card}>
    <Link prefetch={false} className="inventory-product" href={href}>
      <CataloguePhoto src={row.imageUrl}/>
      <span className="inventory-identity"><strong>{row.name}</strong>
        <span>{[row.sku, row.brandName, row.packSize].filter(Boolean).join(" · ")}</span>
      </span>
    </Link>
    <dl>
      {inventory ? <>
        <dt>{p.onHand}</dt><dd>{row.stock}</dd>
        <dt>{p.reserved}</dt><dd>{row.reserved}</dd>
        <dt>{t.admin.catalogue.lowAt}</dt><dd>{row.lowStockThreshold}</dd>
      </> : <><dt>{p.priceTitle}</dt><dd>{formatTsh(row.offerPrice ?? row.price)}</dd></>}
      <dt>{p.available}</dt><dd>{row.available}</dd>
    </dl>
    {row.missingCost && <small>{t.adminCosts.missing}</small>}
    <Link className={styles.action} prefetch={false} href={target}>
      <AdminIcon name={receive ? "plus" : "chevronRight"} size={16}/>
      {receive ? t.adminOverview.operations.receive : t.admin.products.edit}
      <span className="sr-only"> · {row.name}</span>
    </Link>
  </article>;
}

export function CatalogueResults({ workspace, toolbar, children }: {
  workspace: Workspace; toolbar: ReactNode; children: (rows: CatalogueRow[], page: number) => ReactNode;
}) {
  const { list, kind, data, result, pending, error, reload, more, controls } = workspace;
  const t = useToolbarCopy();
  if (error === 401 || error === 403) return <CatalogueForbidden signedOut={error === 401}/>;
  if (!data && !error) return <CatalogueLoading/>;
  return <Pager list={list} data={data} pending={pending} toolbar={toolbar}
    boardSummary={result && <span className={styles.summary}>{result.total} {fill(t.admin.catalogue.countOf, { total: result.size })}</span>}
    error={error ? <AdminState cardless icon="error" tone="error" title={t.adminCatalogue.errorTitle}
      body={t.adminCatalogue.errorBody}
      action={<button type="button" className="admin-link-button" onClick={reload}>{t.adminCatalogue.retry}</button>}/> : null}>
    {result && data && (!result.total
      ? <CatalogueEmpty mode={kind} filtered={result.size > 0} clear={list.clear}/>
      : data.view === "board" ? (
        <div className={styles.board}>
          <Board columns={controls.columns.map(({ value, label }) => ({
            id: value, title: label, ...result.columns[value],
          }))} label={t.adminToolbar.board} getKey={row => row.sku} pending={pending} more={more}>
            {row => <CatalogueBoardCard row={row} kind={kind} query={list.resetKey}/>}
          </Board>
        </div>
      ) : children(result.rows, result.page))}
  </Pager>;
}
