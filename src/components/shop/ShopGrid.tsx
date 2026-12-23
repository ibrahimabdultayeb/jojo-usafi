"use client";

import { startTransition, useCallback, useState } from "react";
import { FamilyCard, type FamilyCardProps } from "@/components/product/FamilyCard";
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

// Native image lazy-loading can look several screens ahead on a slow phone.
// Keep the real grid, links, dimensions and all size choices in the HTML.
// Once activated, a card stays active even after scrolling or changing rows.
const waiting = new WeakMap<Element, () => void>();
let observer: IntersectionObserver | undefined;

function ShopCard(props: FamilyCardProps) {
  const [active, setActive] = useState(!!props.priority);
  const watch = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    if (!window.IntersectionObserver) return setActive(true);
    const enable = () => setActive(true);
    observer ??= new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const activate = waiting.get(entry.target);
        if (!activate) continue;
        // A nearby row can yield to a tap. Bring on-screen controls and
        // explicitly focused cards online at normal priority.
        if (entry.boundingClientRect.top >= innerHeight || entry.boundingClientRect.bottom <= 0) {
          startTransition(activate);
        } else activate();
      }
    }, { rootMargin: "144px 0px" });
    waiting.set(element, enable);
    observer.observe(element);
    element.addEventListener("focusin", enable);
    element.addEventListener("pointerenter", enable);
    return () => {
      observer?.unobserve(element);
      waiting.delete(element);
      element.removeEventListener("focusin", enable);
      element.removeEventListener("pointerenter", enable);
    };
  }, []);
  return <FamilyCard {...props} standby={active || props.priority ? undefined : watch} />;
}

export function ShopGrid({ families, firstRow, showBadges }: {
  families: CardFamily[];
  firstRow: number;
  showBadges: boolean;
}) {
  const { locale, t } = useLocale();
  const { brandsById } = useCatalogue();
  const density = useCardDensity();
  if (!families.length) return <div className="shop-empty">
    <Icon name="search" width={32} height={32} />
    <h2 className="font-display">{t.shop.emptyTitle}</h2>
    <p>{t.shop.emptyBody}</p>
    <Link href={localePath(locale, "/shop")} prefetch={false} className="shop-btn">{t.shop.emptyCta}</Link>
  </div>;

  return families.map((family, index) =>
    <ShopCard key={family.id} family={{ ...family, sizes: family.sizes.map(displayProduct) }}
      brandName={brandsById.get(family.brandId)?.name ?? ""}
      onSkuChange={sku => rememberSize(family, sku)}
      density={density} bestSellerTag={showBadges} priority={index < firstRow} />);
}
