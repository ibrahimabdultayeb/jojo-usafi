export type ShopFacets = Record<string, { brands: string[]; count: number }[]>;

export function countMatches(facets: ShopFacets, category: string, selected: readonly string[]) {
  return (facets[category] ?? []).reduce((total, item) =>
    !selected.length || item.brands.some(slug => selected.includes(slug)) ? total + item.count : total, 0);
}
