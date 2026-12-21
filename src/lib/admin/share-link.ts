import { isCampaign, type Campaign } from "@/lib/analytics/campaign";
import type { Locale } from "@/lib/i18n/config";

/**
 * Share a tracked link (analytics plan W6, slice S14).
 *
 * A storefront address with the chosen language prefix and `src` label, for example
 * https://shop.example/sw/shop?category=laundry-care&src=wa-status. The tracker
 * (S0c) reads that `src` on landing, so the visit is counted as a campaign visit
 * with that label.
 */
export type SharePage =
  | { kind: "shop" }
  | { kind: "category"; slug: string }
  | { kind: "product"; slug: string };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function shareLink(origin: string, page: SharePage, campaign: Campaign, locale: Locale): string {
  const url = new URL(origin);
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("A share link needs a web address");
  if (!isCampaign(campaign)) throw new Error("Unknown tagged-link label");
  if (page.kind !== "shop" && !SLUG.test(page.slug)) throw new Error("Invalid page");

  const prefix = locale === "sw" ? "/sw" : "";
  url.pathname = prefix + (page.kind === "product" ? "/product/" + page.slug : "/shop");
  url.search = "";
  url.hash = "";
  if (page.kind === "category") url.searchParams.set("category", page.slug);
  url.searchParams.set("src", campaign);
  return url.toString();
}
