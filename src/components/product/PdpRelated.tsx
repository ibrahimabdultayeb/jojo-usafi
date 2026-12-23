"use client";

import type { RelatedFamily } from "@/lib/catalogue/product-selection";
import { displayProduct } from "@/lib/catalogue/shelf";
import type { Locale } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { FamilyCard } from "./FamilyCard";
import { selectedSize } from "./family-card";
import { ProductGrid } from "./ProductGrid";

/** Share one copy of each suggested pack across both responsive layouts. */
export function PdpRelated({ groups, locale }: { groups: RelatedFamily[]; locale: Locale }) {
  const { t } = useLocale(locale);
  const families = groups.map(({ sizes, ...group }) => ({ ...group, sizes: sizes.map(displayProduct) }));
  const related = families.map(family => selectedSize(family));
  return (
    <>
      <ul data-pdp="rail" aria-label={t.product.goesWith} className="lg:hidden">
        {families.map(family => (
          <li key={family.id}>
            <FamilyCard family={family} initialSku={family.defaultSku} brandName={family.brandName}
              locale={locale} density="regular" />
          </li>
        ))}
      </ul>
      <div className="max-lg:hidden">
        <ProductGrid products={related} locale={locale} variant="grid" />
      </div>
    </>
  );
}
