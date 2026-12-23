"use client";

import { SectionLoader } from "@/components/ui/Loader";
import { useLocale } from "@/lib/i18n/client";
import "./shop.css";

export function ShopPlaceholder() {
  const { t } = useLocale();
  return <div className="shop-placeholder">
    <SectionLoader label={t.shop.paging.loading} />
    <div aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <div key={i}><i /><i /><i /></div>)}</div>
  </div>;
}

export function ShopLoading() {
  return <div className="shop-shell">
    <div className="shop-layout">
      <div className="shop-side" />
      <ShopPlaceholder />
    </div>
  </div>;
}
