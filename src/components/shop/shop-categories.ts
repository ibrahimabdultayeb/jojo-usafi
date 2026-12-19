import { showroomCopy } from "@/components/home/showroom-copy";
import { categoryLabel } from "@/lib/catalogue/category-labels";
import { orderCategories } from "@/lib/catalogue/category-order";
import type { Category } from "@/lib/catalogue/types";
import type { Locale } from "@/lib/i18n";

// Kitchen has no category row. Both surfaces must use the need filter for it.
export function shopCategories(
  categories: readonly Category[], locale: Locale, kitchenAvailable: boolean,
  ownerOrder?: readonly string[] | null,
) {
  const links = categories.map(category => ({
    key: category.slug, filter: "category", label: categoryLabel(category, locale),
  }));
  if (kitchenAvailable) {
    links.push({ key: "kitchen", filter: "need", label: showroomCopy(locale).categories[1][0] });
  }
  return orderCategories(links, link => link.key, ownerOrder);
}
