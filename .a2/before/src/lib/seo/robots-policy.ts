import type { Metadata } from "next";
import { isStaging } from "@/lib/environment";

/**
 * Which pages a search engine may list. One table, read by `robots.ts`, the
 * utility pages' metadata and the tests, so the three cannot drift.
 *
 * UTILITY SHELLS — cart, checkout, track-order, in both languages — are public
 * pages with nothing worth a search result: they are personal, transient forms.
 * They carry an explicit `noindex` (audit S3). Order details behind them are
 * protected by the server (order lookup needs the customer's own details) and
 * not by this file; `noindex` is about listing, never about access.
 *
 * On PRODUCTION they are deliberately NOT disallowed in robots.txt any more.
 * Google only sees a `noindex` on a page it is allowed to fetch: "For the
 * noindex rule to be effective, the page or resource must not be blocked by a
 * robots.txt file" (developers.google.com/search/docs/crawling-indexing/block-indexing).
 * Blocking them made the URL listable-without-content if linked from elsewhere.
 */
export const UTILITY_PATHS = ["/cart", "/checkout", "/track-order"] as const;

/** Never fetched by a crawler on any deployment (also `X-Robots-Tag` for /admin). */
export const PRODUCTION_DISALLOW = ["/admin", "/api"] as const;

type Robots = NonNullable<Metadata["robots"]>;

/** Staging: listed nowhere, links not followed. Mirrors `storefrontMetadata`. */
export const STAGING_ROBOTS: Robots = { index: false, follow: false };

/** Production utility shell: not listed, but its links (to products) still count. */
export const UTILITY_ROBOTS: Robots = { index: false, follow: true };

/**
 * `robots` metadata for a utility shell. Page metadata REPLACES the layout's
 * `robots` key rather than merging it, so this must restate the staging rule —
 * otherwise a utility page could become the one page on staging that loosens it.
 */
export function utilityRobots(staging: boolean = isStaging()): Robots {
  return staging ? STAGING_ROBOTS : UTILITY_ROBOTS;
}
