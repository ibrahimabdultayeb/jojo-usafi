import type { Metadata } from "next";
import { CartView } from "@/views/CartView";
import { utilityPageMetadata } from "@/lib/seo/route-metadata";

const locale = "en" as const;

/** Title, canonical/hreflang and an explicit noindex (SEO-01). */
export const metadata: Metadata = utilityPageMetadata(locale, "/cart");

export default function Page() {
  return <CartView />;
}
