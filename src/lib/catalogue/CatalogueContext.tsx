"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Brand, Catalogue, Category, Product } from "./types";

import { skuRequest, useShelf } from "./use-shelf";

type SharedShelf = Pick<Catalogue, "brands" | "categories"> & { kitchenAvailable?: boolean };

// Product data belongs to the components drawing it. Only navigation
// metadata is shared across the entire storefront.
interface CatalogueContextValue {
  readonly brands: readonly Brand[];
  readonly categories: readonly Category[];
  readonly kitchenAvailable: boolean;
  readonly brandsById: ReadonlyMap<string, Brand>;
}

const CatalogueContext = createContext<CatalogueContextValue | null>(null);

export function CatalogueProvider({
  catalogue,
  children,
}: {
  catalogue: SharedShelf;
  children: ReactNode;
}) {
  const value = useMemo<CatalogueContextValue>(
    () => ({
      kitchenAvailable: Boolean(catalogue.kitchenAvailable),
      brands: catalogue.brands,
      categories: catalogue.categories,
      brandsById: new Map(catalogue.brands.map((b) => [b.id, b])),
    }),
    [catalogue],
  );

  return <CatalogueContext.Provider value={value}>{children}</CatalogueContext.Provider>;
}

function useCatalogueContext(): CatalogueContextValue {
  const value = useContext(CatalogueContext);
  if (!value) {
    throw new Error(
      "useCatalogue() was called outside CatalogueProvider. The storefront layout provides it; " +
        "a client component that needs the catalogue must render inside that layout.",
    );
  }
  return value;
}

export function useCatalogue(): CatalogueContextValue {
  return useCatalogueContext();
}

export function useBrand(id: string): Brand | undefined {
  return useCatalogueContext().brandsById.get(id);
}

export function useCategories(): readonly Category[] {
  return useCatalogueContext().categories;
}

export function useProductBySku(sku: string): Product | undefined {
  return useShelf(skuRequest(sku ? [sku] : [])).products[0];
}
