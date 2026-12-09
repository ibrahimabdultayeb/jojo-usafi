import type { Metadata } from "next";
import { CheckoutView } from "@/views/CheckoutView";
import { getCheckoutZones } from "@/lib/commerce/checkout";
import { utilityPageMetadata } from "@/lib/seo/route-metadata";

const locale = "en" as const;

/** Title, canonical/hreflang and an explicit noindex (SEO-01). */
export const metadata: Metadata = utilityPageMetadata(locale, "/checkout");

export default async function Page() {
  // Only ACTIVE zones, read as a shopper would read them.
  const zones = await getCheckoutZones();
  return <CheckoutView zones={zones} />;
}
