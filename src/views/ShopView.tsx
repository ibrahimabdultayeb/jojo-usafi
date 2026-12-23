import { cache } from "react";
import type { Metadata } from "next";
import { ShopControls } from "@/components/shop/ShopControls";
import { ShopGrid } from "@/components/shop/ShopGrid";
import { ShopResults } from "@/components/shop/ShopReturn";
import { shopCategories } from "@/components/shop/shop-categories";
import { ShopPaging } from "@/components/shop/paging/ShopPaging";
import { shopRequest } from "@/components/shop/paging/request";
import { SearchMeasured } from "@/lib/analytics/StorefrontEvents";
import { searchLabel } from "@/lib/analytics/search";
import { hasKitchenCollection } from "@/lib/catalogue/collections";
import { groupFamilies } from "@/lib/catalogue/families";
import { getCatalogue } from "@/lib/catalogue/queries";
import { cardPack } from "@/lib/catalogue/shelf";
import type { ShopParams } from "@/lib/catalogue/shop-address";
import { shopIndexing } from "@/lib/catalogue/shop-indexing";
import { shopPage } from "@/lib/catalogue/shop-page";
import { isStaging } from "@/lib/environment";
import { getDictionary, type Locale } from "@/lib/i18n";
import { getSiteContent } from "@/lib/site-content";

export type ShopSearchParams = Promise<ShopParams>;
type Props = { locale: Locale; searchParams: ShopSearchParams };

const readPage = cache(async (params: ShopParams) => {
  const [catalogue, { preferences, query, picked }] = await Promise.all([getCatalogue(), shopRequest(params)]);
  const result = shopPage(groupFamilies(catalogue.products), catalogue, query, picked);
  return { result, preferences, query, catalogue };
});

export async function shopMetadata({ locale, searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const { result } = await readPage(params);
  const t = getDictionary(locale);
  return {
    title: t.meta.shopTitle,
    description: t.meta.shopDescription,
    ...shopIndexing(locale, params, result.pages, isStaging()),
  };
}

export async function ShopView({ locale, searchParams }: Props) {
  const [{ catalogue, result, preferences, query }, content] = await Promise.all([
    searchParams.then(readPage), getSiteContent(locale),
  ]);
  const { categories, brands } = catalogue;
  const { families, facets, total, page, pages, from, to, perPage } = result;
  const choices = shopCategories(categories, locale, hasKitchenCollection(catalogue), content.categoryOrder);
  const active = choices.find(c => c.key === (query.category ?? query.need));
  const selected = brands.filter(b => query.brand.includes(b.slug)).map(b => b.slug);
  const position = { page, pages, from, to, total, perPage };
  return <>
    {query.search && <SearchMeasured key={query.search} term={searchLabel(query.search)} results={total} />}
    <ShopControls categories={choices.map(c => ({ value: c.filter + ":" + c.key, label: c.label }))}
      active={active ? active.filter + ":" + active.key : "all"} selected={selected}
      brands={brands.map(({ slug, name }) => ({ value: slug, label: name }))}
      sort={query.sort} search={query.search} facets={facets} position={position}>
      <ShopResults>
        <ShopPaging copy={getDictionary(locale).shop.paging} preferences={preferences} position={position}>
          <ShopGrid firstRow={preferences.firstRow} families={families.map(f => ({ ...f, sizes: f.sizes.map(cardPack) }))}
            showBadges={result.bestSellerEnd === null} />
        </ShopPaging>
      </ShopResults>
    </ShopControls>
  </>;
}
