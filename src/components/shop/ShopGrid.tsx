"use client";

import { FamilyCard } from "@/components/product/FamilyCard";
import { Icon } from "@/components/ui/Icon";
import Link from "@/components/ui/LoadingLink";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import type { ProductFamily } from "@/lib/catalogue/families";
import { localePath } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { useCardDensity } from "./paging/layout";

export function ShopGrid({ families, showBadges }: { families: ProductFamily[]; showBadges: boolean }) {
  const { locale, t } = useLocale();
  const { brandsById } = useCatalogue();
  const density = useCardDensity();
  if (!families.length) return <div className="shop-empty">
    <Icon name="search" width={32} height={32} />
    <h2 className="font-display">{t.shop.emptyTitle}</h2>
    <p>{t.shop.emptyBody}</p>
    <Link href={localePath(locale, "/shop")} className="shop-btn">{t.shop.emptyCta}</Link>
  </div>;

  return families.map((family, index) =>
    <FamilyCard key={family.id} family={family} brandName={brandsById.get(family.brandId)?.name ?? ""}
      density={density} bestSellerTag={showBadges} priority={index < 2} />);
}
