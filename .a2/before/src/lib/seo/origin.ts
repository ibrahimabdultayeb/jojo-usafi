/** The fallback `site.url` uses when `NEXT_PUBLIC_SITE_URL` is unset. */
export const LOCAL_FALLBACK_ORIGIN = "http://localhost:3000";

export type SiteOrigin = {
  /** Absolute origin with no trailing slash, e.g. `https://shop.example`. */
  base: string;
  /** False when the value is the local fallback rather than a chosen domain. */
  configured: boolean;
};

/**
 * The absolute origin for canonical, hreflang, robots and sitemap URLs.
 *
 * No production domain has been chosen, so `NEXT_PUBLIC_SITE_URL` is unset on
 * this PC and on staging. That case is handled explicitly:
 *
 * - STAGING / local: fall back to the dev server and say so (`configured:
 *   false`). Nothing is indexable there, so a localhost canonical harms nobody.
 * - PRODUCTION: refuse. A production canonical or sitemap pointing at
 *   `localhost` would tell Google the shop lives nowhere. `next.config.ts`
 *   already refuses to build in that state (`validateProductionEnvironment`);
 *   this repeats the rule at the point of use so it cannot be bypassed by a
 *   code path that skips the config.
 */
export function siteOrigin(env: Record<string, string | undefined> = process.env): SiteOrigin {
  const raw = env.NEXT_PUBLIC_SITE_URL?.trim();
  // Same rule as `appEnvironment()`: only the literal "production" is production.
  const production = env.APP_ENV === "production";

  if (!raw) {
    if (production) throw new Error("NEXT_PUBLIC_SITE_URL must be set in production; no canonical origin is known.");
    return { base: LOCAL_FALLBACK_ORIGIN, configured: false };
  }

  if (production) {
    if (!URL.canParse(raw) || new URL(raw).protocol !== "https:") {
      throw new Error("NEXT_PUBLIC_SITE_URL must be an HTTPS origin in production.");
    }
  }
  return { base: raw.replace(/\/+$/, ""), configured: true };
}
