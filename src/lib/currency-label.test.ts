import * as shelfData from "@/lib/catalogue/shelf";
import * as curated from "@/components/home/curated-products";
/**
 * TZS-LABEL guard. Owner, 2026-12-23: "instead of TSh, use TZS" (brain/DESIGN.md).
 *
 * Fails if "TSh" (any capitalisation, with or without a trailing s) reaches what a
 * person reads: the price label, either dictionary, the other storefront copy
 * sources, any text literal in the app's source, or the rendered product card,
 * home shelf, hero stand list and order receipt.
 *
 * Deliberately NOT covered: the input readers (`parseMoneyInput`, the Sheet's
 * `shillings`). They must keep ACCEPTING "TSh" — see money.test.ts and
 * sheets/plan.test.ts — and their patterns are regex literals, which the source
 * scan below does not read. Comments are not read either.
 */
import { groupFamilies } from "@/lib/catalogue/families";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { site } from "@/lib/site";
import { orderItemName } from "@/lib/commerce/state";
import { formatAmount, formatPrice } from "@/lib/format";
import { CURRENCY_LABEL, formatTsh } from "@/lib/admin/format";
import { CURRENCY_CODE } from "@/lib/domain/money";
import { fill, getDictionary, localePath, type Locale } from "@/lib/i18n";
import { en } from "@/lib/i18n/dictionaries/en";
import { sw } from "@/lib/i18n/dictionaries/sw";
import { resolveLocalised } from "@/lib/i18n/content";
import { showroomCopy } from "@/components/home/showroom-copy";
import * as heroCutouts from "@/components/home/hero-cutouts";
import * as cutoutFiles from "@/components/home/cutout-files";
import { CATEGORY_LABELS, categoryLabel } from "@/lib/catalogue/category-labels";
import { orderCategories } from "@/lib/catalogue/category-order";
import { BADGE_LABELS, badgeLabel } from "@/lib/catalogue/labels";
import { productName } from "@/lib/catalogue/format";
import { resolveContent } from "@/lib/site-content";
import type { Product } from "@/lib/catalogue/types";

/** "TSh", "Tsh", "TSH", "tsh", "TShs" as a word. Never "TZS". */
const TSH = /\btshs?\b/i;
/** "TZS 34,000" as a reader sees it, once tags are gone. */
const TZS_AMOUNT = /\bTZS\s+\d{1,3}(?:,\d{3})*\b/;

const LOCALES = ["en", "sw"] as const;

/* ---------------------------------------------------------------- helpers */

/** Every string inside a dictionary-like value, with its path for the failure message. */
function strings(value: unknown, path: string, out: [string, string][] = []): [string, string][] {
  if (typeof value === "string") out.push([path, value]);
  else if (Array.isArray(value)) value.forEach((item, index) => strings(item, `${path}[${index}]`, out));
  else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) strings(item, `${path}.${key}`, out);
  }
  return out;
}

const offenders = (entries: [string, string][]) =>
  entries.filter(([, text]) => TSH.test(text)).map(([path, text]) => `${path}: ${JSON.stringify(text)}`);

/** Markup → the words on screen (tags, comments and entities stripped). */
function visibleText(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
}

/** Same loader as views/home-sections.test.ts: a real component, its imports supplied. */
type Component = (props: Record<string, unknown>) => React.ReactNode;
function loadSource(path: string, modules: Record<string, unknown>): Record<string, Component> {
  const source = readFileSync(path, "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: { esModuleInterop: false, jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  new Function("require", "exports", "React", code)((id: string) => {
    if (!(id in modules)) throw new Error("Unexpected dependency: " + id);
    return modules[id];
  }, exports, React);
  return exports;
}
const leaf = (tag: string): Component =>
  function FixtureLeaf({ children, ...props }) {
    delete props.prefetch; // a Next <Link> prop, not an <a> attribute
    return React.createElement(tag, props, children as React.ReactNode);
  };
const nothing = () => null;

/* Real catalogue fixtures (the home tests use the same file), with real-looking prices. */
const fixtures = JSON.parse(readFileSync("docs/qa/UI-03/fixtures/catalogues.json", "utf8")) as {
  productDefaults: Partial<Product>; curatedProducts: Product[];
};
const PRICES = [34_000, 128_500, 9_800, 1_250_000, 4_000, 56_300];
const products: Product[] = fixtures.curatedProducts.map((product, index) => ({
  ...fixtures.productDefaults, ...product, price: PRICES[index % PRICES.length],
}) as Product);

/* -------------------------------------------------------- 1. the label */

describe("the money label is TZS", () => {
  it("is set once for the storefront and matches the admin", () => {
    expect(site.currency).toBe("TZS");
    expect(CURRENCY_LABEL).toBe(site.currency);
    // The ISO code used in structured data is the same three letters, and unchanged.
    expect(CURRENCY_CODE).toBe("TZS");
  });

  it("is what every formatter writes", () => {
    expect(formatPrice(32_200)).toBe("TZS 32,200");
    expect(formatPrice(0)).toBe("TZS 0");
    expect(formatPrice(1_250_000)).toBe("TZS 1,250,000");
    expect(formatAmount(32_200)).toBe("32,200");
    expect(formatTsh(32_200)).toBe("TZS 32,200");
    for (const amount of [0, 4_000, 34_000, 2_147_483_647]) expect(formatPrice(amount)).not.toMatch(TSH);
  });
});

/* ------------------------------------------- 2. every copy source, EN + SW */

describe("no TSh in any storefront copy source", () => {
  it("English and Kiswahili dictionaries", () => {
    expect(offenders(strings(en, "en"))).toEqual([]);
    expect(offenders(strings(sw, "sw"))).toEqual([]);
  });

  for (const locale of LOCALES) {
    it(`homepage copy, default site content, category and badge labels (${locale})`, () => {
      expect(offenders(strings(showroomCopy(locale), `showroomCopy.${locale}`))).toEqual([]);
      expect(offenders(strings(resolveContent(null, locale), `siteContent.${locale}`))).toEqual([]);
      expect(offenders(strings(CATEGORY_LABELS[locale], `CATEGORY_LABELS.${locale}`))).toEqual([]);
      expect(offenders(strings(BADGE_LABELS[locale], `BADGE_LABELS.${locale}`))).toEqual([]);
    });
  }
});

/* -------------------------------- 3. every text literal in the app's code */

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sourceFiles(path, out);
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) && !name.endsWith(".d.ts")) out.push(path);
  }
  return out;
}

describe("no TSh written anywhere in src (strings, templates and JSX text)", () => {
  it("finds none", () => {
    const found: string[] = [];
    for (const file of sourceFiles("src")) {
      const text = readFileSync(file, "utf8");
      if (!TSH.test(text)) continue; // cheap pre-filter; comments and regexes are allowed below
      const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
      const visit = (node: ts.Node) => {
        if (
          (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) ||
            ts.isTemplateMiddle(node) || ts.isTemplateTail(node) || ts.isJsxText(node)) &&
          TSH.test(node.text)
        ) {
          const { line } = source.getLineAndCharacterOfPosition(node.getStart());
          found.push(`${relative(".", file).split(sep).join("/")}:${line + 1} ${JSON.stringify(node.text.trim())}`);
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
    }
    expect(found).toEqual([]);
  });
});

/* ------------------------------------- 4. what the storefront renders */

const productCard = loadSource("src/components/product/ProductCard.tsx", {
  "@/components/ui/LoadingLink": { default: leaf("a") },
  "@/components/product/AddToCartControl": { AddToCartControl: nothing },
  "@/components/product/ProductPhoto": { ProductPhoto: nothing },
  "./family-card": { packFrame: nothing },
  "./PackDesktop.module.css": { default: {} },
  "@/lib/catalogue/labels": { badgeLabel },
  "@/lib/catalogue/format": { productName },
  "@/lib/catalogue/CatalogueContext": { useBrand: () => ({ name: "Multix" }) },
  "@/lib/format": { formatAmount },
  "@/lib/i18n": { fill, localePath },
  "@/lib/i18n/client": { useLocale: (lang: Locale) => ({ t: getDictionary(lang) }) },
  "@/lib/i18n/content": { resolveLocalised },
  "@/lib/site": { site },
});

const featuredShelf = loadSource("src/components/home/FeaturedShelf.tsx", {
  "./curated-products": curated,
  "@/lib/catalogue/shelf": shelfData,
  "@/components/product/FamilyCard": { FamilyCard: nothing },
  "@/lib/catalogue/families": { groupFamilies },
  react: React,
  "@/components/ui/LoadingLink": { default: leaf("a") },
  "@/components/product/AddToCartControl": { AddToCartControl: nothing },
  "@/components/ui/Icon": { Icon: nothing },
  "@/lib/catalogue/format": { productName },
  "@/lib/format": { formatPrice },
  "@/lib/i18n": { localePath },
  "@/lib/i18n/client": { useLocale: (lang: Locale) => ({ t: getDictionary(lang) }) },
  "@/components/layout/ShowroomMotion": { useShowroomMotion: () => ({ reduced: true }) },
  "./Showroom": { ShowroomLabel: leaf("p") },
  "./cutout-files": cutoutFiles,
  "./showroom-copy": { showroomCopy },
  "./ShelfScrollbar": { ShelfScrollbar: nothing },
});

// ArrowSwap is stubbed, never loaded: another worker owns it.
const showroom = loadSource("src/components/home/Showroom.tsx", {
  "@/components/ui/ArrowSwap": { ArrowSwap: nothing },
  "@/lib/catalogue/category-order": { orderCategories },
  "@/lib/catalogue/category-labels": { categoryLabel },
  "next/image": { default: ({ src, alt }: { src: string; alt: string }) => React.createElement("img", { src, alt }) },
  "react-dom": { preload: () => undefined },
  "./LogoLoop": { LogoLoop: nothing },
  "./hero-cutouts": heroCutouts,
  "@/components/ui/LoadingLink": { default: leaf("a") },
  "@/components/ui/Icon": { Icon: nothing },
  "@/lib/catalogue/format": { productName },
  "@/lib/format": { formatPrice },
  "@/lib/i18n": { getDictionary, localePath },
  "./NeedMotif": { NeedMotif: nothing },
  "./NeedCarousel": { NeedCarousel: nothing },
  "./showroom-copy": { showroomCopy },
});

const orderReceived = (locale: Locale) => loadSource("src/components/checkout/OrderReceived.tsx", {
  react: { ...React, useLayoutEffect: () => undefined },
  "@/lib/commerce/state": { orderItemName },
  "@/components/ui/AnimatedList": {
    AnimatedList: ({ as, className, children }: { as?: string; className?: string; children?: React.ReactNode }) =>
      React.createElement(as ?? "div", { className }, children),
  },
  "@/components/ui/LoadingLink": { default: leaf("a") },
  "@/components/ui/Icon": { Icon: nothing },
  "@/components/ui/WhatsAppIcon": { WhatsAppIcon: nothing },
  "@/lib/format": { formatPrice },
  "@/lib/i18n": { fill },
  "@/lib/i18n/client": { useLocale: () => ({ locale, t: getDictionary(locale), path: (p: string) => localePath(locale, p) }) },
  "@/lib/ContactContext": { useWhatsAppLink: () => "https://wa.me/255700000000" },
});

describe.each(LOCALES)("rendered storefront money (%s)", locale => {
  const expectTzsOnly = (html: string, amounts: number[]) => {
    const text = visibleText(html);
    expect(html).not.toMatch(TSH); // attributes (aria-label, alt) included
    expect(text).toMatch(TZS_AMOUNT);
    for (const amount of amounts) expect(text).toContain(`TZS ${formatAmount(amount)}`);
  };

  it("product card (shop grid, related products)", () => {
    for (const product of products.slice(0, 4)) {
      const html = renderToStaticMarkup(React.createElement(productCard.ProductCard, { product, locale }));
      expectTzsOnly(html, [product.price]);
    }
  });

  it("home featured shelf", () => {
    const html = renderToStaticMarkup(React.createElement(featuredShelf.FeaturedShelf, { products, locale }));
    expectTzsOnly(html, products.map(p => p.price));
  });

  it("home hero stand list", () => {
    const html = renderToStaticMarkup(React.createElement(showroom.ShowroomHero, {
      locale, content: resolveContent(null, locale), products, categories: [], kitchenAvailable: false,
    }));
    const stands = products.filter(p => ["EP01-A02", "EP05-A03", "EP09-A07"].includes(p.sku));
    expect(stands).toHaveLength(3);
    expectTzsOnly(html, stands.map(p => p.price));
  });

  it("order receipt: lines, subtotal, delivery and total", () => {
    const html = renderToStaticMarkup(React.createElement(orderReceived(locale).OrderReceived, {
      name: "Fixture Shopper", phone: "+255 700 000 000",
      order: {
        orderNumber: "JU-TEST-0001", subtotalTzs: 162_500, deliveryFeeTzs: 4_000, totalTzs: 166_500,
        zoneName: "Sinza", address: "Fixture street", paymentPreference: "cash_on_delivery",
        items: [
          { sku: "EP01-A02", brandName: "Multix", name: "Multipurpose Detergent", variant: "Lemon Fresh", packSize: "5LT", quantity: 1, lineTotal: 34_000 },
          { sku: "EP05-A03", name: "Ozone", packSize: "1500ML", quantity: 1, lineTotal: 128_500 },
        ],
      },
    }));
    expect(visibleText(html)).toContain("Multix Multipurpose Detergent Lemon Fresh");
    const share = fill(getDictionary(locale).confirmation.shareMessage, { order: "JU-TEST-0001" });
    expect(html).toContain("https://wa.me/?text=" + encodeURIComponent(share));
    expectTzsOnly(html, [34_000, 128_500, 162_500, 4_000, 166_500]);
  });
});
