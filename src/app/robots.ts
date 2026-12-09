import type { MetadataRoute } from "next";
import { isStaging } from "@/lib/environment";
import { siteOrigin } from "@/lib/seo/origin";
import { PRODUCTION_DISALLOW } from "@/lib/seo/robots-policy";

/**
 * What a search engine may look at.
 *
 * ON STAGING, NOTHING. A staging shop carries unconfirmed prices, development
 * orders and a catalogue that is still being decided; indexed, it competes with
 * the real shop for its own name and shows customers figures nobody has agreed
 * to. `Disallow: /` is paired with the `noindex` in the page metadata, because
 * robots.txt asks a crawler not to *fetch* a page while `noindex` tells it not
 * to *list* one — a page linked from elsewhere can be listed without ever being
 * fetched, so neither is sufficient alone. No `Sitemap:` line on staging.
 *
 * ON PRODUCTION, everything except `/admin` and `/api` (PRODUCTION_DISALLOW).
 * `/admin` is additionally covered by an `X-Robots-Tag` header in
 * `next.config.ts`, so the rule survives a robots.txt somebody edits later.
 *
 * `/cart`, `/checkout` and `/track-order` (and their `/sw` twins) are NOT
 * disallowed: they carry an explicit `noindex`, which Google can only read on a
 * page it may fetch (see `src/lib/seo/robots-policy.ts`, audit S3).
 *
 * `APP_ENV` decides which of the two applies. Unset means staging — see
 * `src/lib/environment.ts` for why the default falls that way.
 */
export default function robots(): MetadataRoute.Robots {
  if (isStaging()) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  return {
    rules: [{ userAgent: "*", allow: "/", disallow: [...PRODUCTION_DISALLOW] }],
    sitemap: `${siteOrigin().base}/sitemap.xml`,
  };
}
