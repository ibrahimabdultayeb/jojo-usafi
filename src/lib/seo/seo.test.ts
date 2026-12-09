import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MetadataRoute } from "next";
import { hreflangAlternates, localeAlternates, localeTag } from "@/lib/i18n/config";
import { siteOrigin, LOCAL_FALLBACK_ORIGIN } from "./origin";
import { utilityRobots, STAGING_ROBOTS, UTILITY_ROBOTS, UTILITY_PATHS } from "./robots-policy";
import { buildSitemap, resolveSitemap, SitemapUpstreamError, type SitemapMemo } from "./sitemap";

/*
 * SEO-01: the EN/SW route-indexing contract, proved without a database, a
 * server or a browser. Rendered-HTML evidence lives in docs/qa/SEO-01/rendered.
 */

// The sitemap route's catalogue read, replaced so no test touches Supabase.
const supabaseResult = vi.hoisted(() => ({ data: [] as unknown, error: null as unknown, throws: false }));
vi.mock("@/lib/supabase/public", () => ({
  getPublicSupabase: () => ({
    from: () => ({
      select: () => ({
        order: async () => {
          if (supabaseResult.throws) throw new Error("network down");
          return { data: supabaseResult.data, error: supabaseResult.error };
        },
      }),
    }),
  }),
}));

const BASE = "https://shop.example.test";

function production() {
  vi.stubEnv("APP_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", BASE);
}
function staging() {
  vi.stubEnv("APP_ENV", "staging");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
}

beforeEach(() => {
  vi.resetModules();
  supabaseResult.data = [];
  supabaseResult.error = null;
  supabaseResult.throws = false;
});
afterEach(() => vi.unstubAllEnvs());

describe("shared locale-code policy (S5)", () => {
  it("one table feeds <html lang>, hreflang and the sitemap", () => {
    expect(localeTag).toEqual({ en: "en", sw: "sw-TZ" });
    expect(localeAlternates("sw", "/shop")).toEqual({
      canonical: "/sw/shop",
      languages: { en: "/shop", "sw-TZ": "/sw/shop", "x-default": "/shop" },
    });
    const sitemapLanguages = buildSitemap(BASE, [])[0].alternates?.languages;
    expect(Object.keys(sitemapLanguages ?? {}).sort()).toEqual(Object.keys(hreflangAlternates("/")).sort());
    expect(Object.keys(sitemapLanguages ?? {})).not.toContain("sw");
  });

  it("alternates are self-referencing and reciprocal in both languages", () => {
    for (const path of ["/", "/shop", "/contact", "/product/some-slug"]) {
      const en = localeAlternates("en", path);
      const sw = localeAlternates("sw", path);
      expect(en.languages).toEqual(sw.languages);
      expect(en.languages.en).toBe(en.canonical);
      expect(sw.languages["sw-TZ"]).toBe(sw.canonical);
      expect(en.languages["x-default"]).toBe(en.canonical);
    }
  });
});

describe("site origin", () => {
  it("falls back to the dev server, flagged unconfigured, off production", () => {
    expect(siteOrigin({ APP_ENV: "staging" })).toEqual({ base: LOCAL_FALLBACK_ORIGIN, configured: false });
    expect(siteOrigin({})).toEqual({ base: LOCAL_FALLBACK_ORIGIN, configured: false });
  });
  it("refuses production without an HTTPS origin", () => {
    expect(() => siteOrigin({ APP_ENV: "production" })).toThrow(/must be set/);
    expect(() => siteOrigin({ APP_ENV: "production", NEXT_PUBLIC_SITE_URL: "http://x.test" })).toThrow(/HTTPS/);
    expect(siteOrigin({ APP_ENV: "production", NEXT_PUBLIC_SITE_URL: `${BASE}/` })).toEqual({ base: BASE, configured: true });
  });
});

describe("robots.txt", () => {
  it("staging disallows everything and advertises no sitemap", async () => {
    staging();
    const robots = (await import("@/app/robots")).default();
    expect(robots).toEqual({ rules: [{ userAgent: "*", disallow: "/" }] });
  });

  it("production blocks only /admin and /api, so utility noindex stays readable", async () => {
    production();
    const robots = (await import("@/app/robots")).default();
    expect(robots.sitemap).toBe(`${BASE}/sitemap.xml`);
    const rule = (Array.isArray(robots.rules) ? robots.rules[0] : robots.rules);
    expect(rule.disallow).toEqual(["/admin", "/api"]);
    for (const path of UTILITY_PATHS) {
      expect(rule.disallow).not.toContain(path);
      expect(rule.disallow).not.toContain(`/sw${path}`);
    }
  });
});

describe("utility-shell noindex metadata (S3)", () => {
  it("helper: noindex,nofollow on staging; noindex,follow on production", () => {
    expect(utilityRobots(true)).toEqual({ index: false, follow: false });
    expect(utilityRobots(false)).toEqual({ index: false, follow: true });
  });

  // The page modules themselves are .tsx and this project's tsconfig keeps JSX
  // untransformed for Vitest, so each page is proved in two halves: the helper
  // it exports is tested for both environments, and the page file is checked to
  // export exactly that helper for its own locale and path. Rendered HTML on a
  // running server is the third half (docs/qa/SEO-01/rendered).
  const pages = [
    ["en", "/cart", "src/app/(en)/(browse)/cart/page.tsx"],
    ["sw", "/cart", "src/app/(sw)/sw/(browse)/cart/page.tsx"],
    ["en", "/checkout", "src/app/(en)/(browse)/checkout/page.tsx"],
    ["sw", "/checkout", "src/app/(sw)/sw/(browse)/checkout/page.tsx"],
    ["en", "/track-order", "src/app/(en)/(browse)/track-order/page.tsx"],
    ["sw", "/track-order", "src/app/(sw)/sw/(browse)/track-order/page.tsx"],
  ] as const;

  for (const [locale, path, file] of pages) {
    const route = locale === "sw" ? `/sw${path}` : path;

    it(`${route}: noindex,follow on production; noindex,nofollow on staging`, async () => {
      const { utilityPageMetadata } = await import("./route-metadata");
      const prod = utilityPageMetadata(locale, path, false);
      expect(prod.robots).toEqual(UTILITY_ROBOTS);
      expect(prod.alternates?.canonical).toBe(route);
      expect(prod.alternates?.languages).toEqual(hreflangAlternates(path));
      expect(prod.title).toBeTruthy();
      expect(utilityPageMetadata(locale, path, true).robots).toEqual(STAGING_ROBOTS);
    });

    it(`${file} exports that metadata for ${locale} ${path}`, async () => {
      const { readFile } = await import("node:fs/promises");
      const source = await readFile(new URL(`../../../${file}`, import.meta.url), "utf8");
      expect(source).toContain(`const locale = "${locale}" as const;`);
      expect(source).toContain(`export const metadata: Metadata = utilityPageMetadata(locale, "${path}");`);
    });
  }

  it("the default follows APP_ENV", async () => {
    production();
    expect((await import("./route-metadata")).utilityPageMetadata("en", "/cart").robots).toEqual(UTILITY_ROBOTS);
    vi.resetModules();
    staging();
    expect((await import("./route-metadata")).utilityPageMetadata("sw", "/cart").robots).toEqual(STAGING_ROBOTS);
  });
});

describe("sitemap (S4)", () => {
  const ok = (slugs: string[]) => async () => ({ ok: true as const, slugs });
  const fail = async () => ({ ok: false as const, reason: "boom" });
  const fresh = (): SitemapMemo => ({ value: null, base: null });
  const quiet = () => undefined;

  it("staging: empty, and the catalogue is never read", async () => {
    const loadSlugs = vi.fn(ok(["a"]));
    expect(await resolveSitemap({ staging: true, base: BASE, loadSlugs, memo: fresh() })).toEqual([]);
    expect(loadSlugs).not.toHaveBeenCalled();
  });

  it("success: static pages + one entry per language per product, with absolute alternates", async () => {
    const map = await resolveSitemap({ staging: false, base: BASE, loadSlugs: ok(["soap-1l"]), memo: fresh() });
    const urls = map.map((entry) => entry.url);
    expect(urls).toEqual([
      `${BASE}/`, `${BASE}/sw`,
      `${BASE}/shop`, `${BASE}/sw/shop`,
      `${BASE}/contact`, `${BASE}/sw/contact`,
      `${BASE}/product/soap-1l`, `${BASE}/sw/product/soap-1l`,
    ]);
    expect(map[7].alternates?.languages).toEqual({
      en: `${BASE}/product/soap-1l`,
      "sw-TZ": `${BASE}/sw/product/soap-1l`,
      "x-default": `${BASE}/product/soap-1l`,
    });
    for (const url of urls) expect(url).not.toMatch(/cart|checkout|track-order|admin/);
  });

  it("healthy empty catalogue: static pages only, published as healthy", async () => {
    const map = await resolveSitemap({ staging: false, base: BASE, loadSlugs: ok([]), memo: fresh() });
    expect(map).toHaveLength(6);
  });

  it("failure with no previous result: throws instead of a partial sitemap", async () => {
    await expect(resolveSitemap({ staging: false, base: BASE, loadSlugs: fail, memo: fresh(), log: quiet }))
      .rejects.toBeInstanceOf(SitemapUpstreamError);
    const throwing = async (): Promise<never> => { throw new Error("socket"); };
    await expect(resolveSitemap({ staging: false, base: BASE, loadSlugs: throwing, memo: fresh(), log: quiet }))
      .rejects.toThrow(/socket/);
  });

  it("failure after a success: serves the last complete sitemap, not static-only", async () => {
    const memo = fresh();
    const good = await resolveSitemap({ staging: false, base: BASE, loadSlugs: ok(["a", "b"]), memo });
    const log = vi.fn();
    const after = await resolveSitemap({ staging: false, base: BASE, loadSlugs: fail, memo, log });
    expect(after).toBe(good);
    expect(after).toHaveLength(10);
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/serving the last complete/));
  });

  it("route: production query error with no cache fails loudly", async () => {
    production();
    supabaseResult.error = { message: "relation unavailable" };
    const sitemap = (await import("@/app/sitemap")).default;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(sitemap()).rejects.toThrow(/relation unavailable/);
  });

  it("route: production null data (no error) is a failure, not an empty shop", async () => {
    production();
    supabaseResult.data = null;
    const sitemap = (await import("@/app/sitemap")).default;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(sitemap()).rejects.toBeInstanceOf(Error);
  });

  it("route: success then thrown network error keeps serving the complete result", async () => {
    production();
    supabaseResult.data = [{ slug: "x" }, { slug: null }];
    const sitemap = (await import("@/app/sitemap")).default;
    const first: MetadataRoute.Sitemap = await sitemap();
    expect(first).toHaveLength(8);
    supabaseResult.throws = true;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await sitemap()).toEqual(first);
  });

  it("route: staging is empty even when the catalogue would fail", async () => {
    staging();
    supabaseResult.error = { message: "x" };
    expect(await (await import("@/app/sitemap")).default()).toEqual([]);
  });
});
