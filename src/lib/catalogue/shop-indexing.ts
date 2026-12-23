import { localeAlternates, type Locale } from "@/lib/i18n";
import type { ShopParams } from "./shop-address";

/** The unfiltered sequence is crawlable by ordinary anchors, even without
 * cookies or JavaScript. Do not override the staging layout's nofollow. */
export function shopIndexing(locale: Locale, params: ShopParams, pages: number, staging: boolean) {
  const raw = params.page ?? "1";
  const page = Number(raw);
  const valid = typeof raw === "string" && /^[1-9]\d*$/.test(raw) && page <= pages;
  const clean = valid && Object.keys(params).every(key => key === "page");
  const path = clean && page > 1 ? "/shop?page=" + page : "/shop";
  return {
    alternates: localeAlternates(locale, path),
    ...(!clean || staging ? { robots: { index: false, follow: !staging } } : {}),
  };
}
