"use client";

import { useSearchParams } from "next/navigation";
import { useContext, type ReactNode } from "react";
import Image from "next/image";
import { fill } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { formatTsh } from "@/lib/admin/format";
import { can } from "@/lib/admin/permissions";
import type { CataloguePage, CatalogueRow } from "@/lib/admin/catalogue-page";
import Link from "@/components/ui/LoadingLink";
import { AdminRoleContext } from "../AdminShell";
import { CatalogueEmpty, CatalogueForbidden, CatalogueLoading, CatalogueRecovery } from "../CatalogueStates";
import { AdminIcon } from "../kit/AdminIcon";
import { Board } from "../toolbar/Board";
import { Pager } from "../toolbar/AdminToolbar";
import { PageTransition } from "../toolbar/Paging";
import { pageRange, parseList } from "../toolbar/model";
import { useAdminList, useToolbarCopy } from "../toolbar/useAdminList";
import { usePagedData } from "../toolbar/usePagedData";
import { catalogueControls, requestedChoices, type CatalogueKind } from "./catalogueControls";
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

export function CatalogueBoardCard({ row, kind }: { row: CatalogueRow; kind: CatalogueKind }) {
  const { t, locale } = useLocale();
  const role = useContext(AdminRoleContext);
  const inventory = kind === "inventory";
  const receive = inventory && can(role, "products.editStock");
  const href = "/admin/products/" + encodeURIComponent(row.sku);
  const language = locale === "sw" ? "?lang=sw" : "";
  const target = receive ? href + (language || "?") + (language ? "&" : "") + "receive=1#receive-stock" : href + language;
  const p = t.adminProduct;
  return <article data-sku={row.sku} className={styles.card}>
    <Link prefetch={false} className="inventory-product" href={href + language}>
      <span className={"inventory-photo" + (row.imageUrl ? "" : " inventory-photo-missing")}>
        {row.imageUrl ? <Image src={row.imageUrl} width={40} height={40} sizes="40px" alt=""/> : <AdminIcon name="photo"/>}
      </span>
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

export function CatalogueResults({ workspace, children }: {
  workspace: Workspace; children: (rows: CatalogueRow[]) => ReactNode;
}) {
  const { list, kind, data, result, pending, error, reload, more, controls } = workspace;
  const t = useToolbarCopy();
  if (error === 401 || error === 403) return <CatalogueForbidden signedOut={error === 401}/>;
  if (error) return <CatalogueRecovery reset={reload}/>;
  if (!data || !result) return <CatalogueLoading/>;
  const board = data.view === "board";
  const pager = <Pager list={{ ...list, per: data.per }} result={pageRange(result.total, result.page, data.per)}/>;
  return <>
    <div className={styles.bar} data-page-bar="" aria-busy={pending}>
      {board ? <span role="status">{result.total} {fill(t.admin.catalogue.countOf, { total: result.size })}</span> : pager}
    </div>
    <div data-results="" aria-busy={pending}>
      <PageTransition identity={data.key}>
        {!result.total ? <CatalogueEmpty mode={kind} filtered={result.size > 0} clear={list.clear}/>
          : board ? <Board columns={controls.columns.map(({ value, label }) => ({
              id: value, title: label, ...result.columns[value],
            }))} label={t.adminToolbar.board} getKey={row => row.sku} pending={pending} more={more}>
            {row => <CatalogueBoardCard row={row} kind={kind}/>}
          </Board> : children(result.rows)}
      </PageTransition>
    </div>
  </>;
}
