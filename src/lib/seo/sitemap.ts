import type { MetadataRoute } from "next";
import { hreflangAlternates, locales, localePath } from "@/lib/i18n/config";

/**
 * The sitemap's contract, as pure functions so it can be tested without a
 * database (audit S4).
 *
 * THREE OUTCOMES, NEVER CONFUSED
 *
 *   healthy catalogue    static pages + one pair per published product
 *   healthy EMPTY        static pages only — the shelf really is empty; that
 *                        is a true statement and is published as one
 *   upstream FAILURE     never published as if healthy. The last complete
 *                        sitemap this process produced is served instead; with
 *                        none, the request FAILS (an error, so a 500 / failed
 *                        build), loudly, rather than a short healthy-looking list
 *
 * Why not the old behaviour (static pages only on failure)? A partial sitemap
 * that returns 200 tells a crawler the product pages are gone, and tells
 * monitoring nothing. A failed response changes neither: crawlers keep the
 * sitemap they already have and retry, and the error is visible in the logs.
 *
 * Where "last successful result" lives:
 *  1. Next's ISR cache (route `revalidate`). When a background regeneration
 *     throws, Next keeps serving the previously generated sitemap — this is the
 *     durable copy on Vercel, across instances.
 *  2. An in-process copy (`memo` below) for the same instance, so a failure on
 *     a server that has already produced one complete sitemap still answers
 *     with it. Explicit, and testable.
 */

export const STATIC_SITEMAP_PATHS = ["/", "/shop", "/contact"] as const;

/** The upstream read: published product slugs, or a failure. */
export type SlugsResult = { ok: true; slugs: string[] } | { ok: false; reason: string };

export class SitemapUpstreamError extends Error {
  constructor(reason: string) {
    super(`Sitemap not published: catalogue read failed and no complete sitemap is cached (${reason}).`);
    this.name = "SitemapUpstreamError";
  }
}

/** One entry per language for a language-neutral path, each pointing at all alternates. */
export function localisedEntries(base: string, path: string): MetadataRoute.Sitemap {
  const languages = hreflangAlternates(path, (sitePath) => `${base}${sitePath}`);
  return locales.map((locale) => ({
    url: `${base}${localePath(locale, path)}`,
    alternates: { languages },
  }));
}

export function buildSitemap(base: string, slugs: readonly string[]): MetadataRoute.Sitemap {
  const pages = STATIC_SITEMAP_PATHS.flatMap((path) => localisedEntries(base, path));
  for (const slug of slugs) {
    if (slug) pages.push(...localisedEntries(base, `/product/${slug}`));
  }
  return pages;
}

export type SitemapMemo = { value: MetadataRoute.Sitemap | null; base: string | null };

export async function resolveSitemap(options: {
  staging: boolean;
  base: string;
  loadSlugs: () => Promise<SlugsResult>;
  memo: SitemapMemo;
  log?: (message: string) => void;
}): Promise<MetadataRoute.Sitemap> {
  const { staging, base, loadSlugs, memo, log = console.error } = options;

  // Staging contract: empty, and the database is not even asked.
  if (staging) return [];

  let result: SlugsResult;
  try {
    result = await loadSlugs();
  } catch (error) {
    result = { ok: false, reason: error instanceof Error ? error.message : String(error) };
  }

  if (result.ok) {
    const sitemap = buildSitemap(base, result.slugs);
    memo.value = sitemap;
    memo.base = base;
    return sitemap;
  }

  if (memo.value && memo.base === base) {
    log(`[sitemap] catalogue read failed (${result.reason}); serving the last complete sitemap.`);
    return memo.value;
  }

  log(`[sitemap] catalogue read failed (${result.reason}); no complete sitemap cached — failing.`);
  throw new SitemapUpstreamError(result.reason);
}
