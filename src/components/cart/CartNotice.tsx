"use client";

import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart";
import { stripLocale } from "@/lib/i18n/config";
import { ShelfProgress } from "@/components/ui/ShelfProgress";

// The two checkout routes own their inline loaders and order recovery.
// Keep them mounted and surface a retry above either page on lookup failure.
export function CartNotice() {
  const path = stripLocale(usePathname());
  const { status, retry, hydrated } = useCart();
  if (hydrated || (path !== "/cart" && path !== "/checkout") ||
      status === "loading" || status === "slow") return null;
  return <ShelfProgress status={status} retry={retry} />;
}
