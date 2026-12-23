import { complements } from "./complements";
import { groupFamilies } from "./families";
import { cardPack } from "./shelf";
import type { Catalogue, Product } from "./types";

// A missing family code represents a single pack, never the entire ungrouped range.
function sizesFor(products: Product[], item: Product) {
  return products.filter(p => p.publishable &&
    (item.familyId ? p.familyId === item.familyId : p.sku === item.sku));
}

/** Keep chips, slides and recommendations on one public catalogue snapshot. */
export function productSelection(catalogue: Catalogue, slug: string) {
  const { products, brands } = catalogue;
  const product = products.find(p => p.publishable && p.slug === slug);
  if (!product) return;
  const sizes = sizesFor(products, product).sort((a, b) => a.sizeRank - b.sizeRank);
  const [family] = groupFamilies(sizes);
  // complements already chooses one pack per family, in the laptop grid's order.
  const related = complements(product, catalogue, 5).map(suggestion => {
    const [group] = groupFamilies(sizesFor(products, suggestion));
    return {
      ...group,
      brandName: brands.find(b => b.id === group.brandId)?.name ?? "",
      defaultSku: suggestion.sku,
      sizes: group.sizes.map(size => {
        const pack = cardPack(size);
        // Only the laptop card shows a description, for the suggested SKU.
        return size.sku === suggestion.sku && size.descriptions
          ? { ...pack, descriptions: { en: size.descriptions.en, sw: size.descriptions.sw } }
          : pack;
      }),
    };
  });
  return { product, sizes, ordered: family.sizes, related };
}

export type RelatedFamily = NonNullable<ReturnType<typeof productSelection>>["related"][number];
