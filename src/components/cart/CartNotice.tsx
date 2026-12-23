"use client";

import { SectionLoader } from "@/components/ui/Loader";
import { ShelfProgress } from "@/components/ui/ShelfProgress";
import { useCart } from "@/lib/cart";
import { useLocale } from "@/lib/i18n/client";

// Only the cart and the checkout summary need saved lines. A receipt
// or a pending order has its own snapshot, independent of today's cart.
export function CartNotice() {
  const { t } = useLocale();
  const { status, retry } = useCart();
  if (status === "ready" || status === "loading") return <SectionLoader label={t.cart.loading} />;
  return <div className="section-loader"><ShelfProgress status={status} retry={retry} /></div>;
}
