import type { Metadata } from "next";
import { TrackOrderView } from "@/views/TrackOrderView";
import { utilityPageMetadata } from "@/lib/seo/route-metadata";

const locale = "sw" as const;

/** Title, canonical/hreflang and an explicit noindex (SEO-01). */
export const metadata: Metadata = utilityPageMetadata(locale, "/track-order");

export default function Page() {
  return <TrackOrderView />;
}
