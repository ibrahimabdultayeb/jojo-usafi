"use client";

import { FamilyCard } from "@/components/product/FamilyCard";
import { Icon } from "@/components/ui/Icon";
import Link from "@/components/ui/LoadingLink";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import type { ProductFamily } from "@/lib/catalogue/families";
import { displayProduct, type CardPack } from "@/lib/catalogue/shelf";
import { localePath } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { useCardDensity } from "./paging/layout";

type CardFamily = Omit<ProductFamily, "sizes"> & { sizes: CardPack[] };

// Store only the shopper's recent choices, never catalogue objects or prices.
function rememberSize(family: CardFamily, sku: string) {
  try {
    const key = "jojo_shop_sizes=";
    if (!/^[A-Z0-9][A-Z0-9._-]{1,47}$/.test(sku)) return;
    const saved = document.cookie.split("; ").find(row => row.startsWith(key))?.slice(key.length).split("|") ?? [];
    const choices = saved.filter(value => /^[A-Z0-9][A-Z0-9._-]{1,47}$/.test(value) && !family.sizes.some(size => size.sku === value));
    choices.push(sku);
    document.cookie = key + choices.slice(-64).join("|") + "; Path=/; SameSite=Lax";
  } catch { /* Sorting falls back to opening sizes when cookies are blocked. */ }
}

export function ShopGrid({ families, showBadges }: { families: CardFamily[]; showBadges: boolean }) {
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
    <FamilyCard key={family.id} family={{ ...family, sizes: family.sizes.map(displayProduct) }}
      brandName={brandsById.get(family.brandId)?.name ?? ""}
      onSkuChange={sku => rememberSize(family, sku)}
      density={density} bestSellerTag={showBadges} priority={index < 2} />);
}
