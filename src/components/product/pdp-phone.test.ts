import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getDictionary } from "@/lib/i18n";

const root = join(__dirname, "../../..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("product page on phones and tablets (redesign approved 23 Dec 2026)", () => {
  it("the sticky Add bar appears only once the in-page Add has scrolled away above, on phones only", () => {
    const bar = read("src/components/product/PdpAddBar.tsx");
    // Claims the slot while shown, and keeps it while sliding away so the dock never overlaps it.
    expect(bar).toContain('useBottomBarSlot("pdp-add", show || (phone && leaving), BAR_HEIGHT)');
    expect(bar).toContain("const show = phone && rowAbove");
    // Below the screen does not count: only a row wholly above the header line.
    expect(bar).toContain("!entry.isIntersecting && entry.boundingClientRect.bottom <= top + 1");
    expect(bar).toContain("sm:hidden");
    expect(bar).toContain("IntersectionObserver");
    expect(bar).toContain("env(safe-area-inset-bottom)");
  });

  it("the bar shows this product's price, never the basket total; sold out stays disabled", () => {
    const bar = read("src/components/product/PdpAddBar.tsx");
    expect(bar).toContain("formatAmount(price)");
    expect(bar).not.toMatch(/subtotal|useCart\(/);
    expect(bar).not.toContain("truncate"); // names are never cut with "…"
    expect(bar).toContain("disabled={soldOut ? true : disabled || !hydrated}");
    const control = read("src/components/product/AddToCartControl.tsx");
    expect(control).toContain("soldOut");
    expect(control).toContain("count={count}");
  });

  it("every phone/tablet rule is scoped below the laptop breakpoint", () => {
    const view = read("src/views/ProductView.tsx");
    expect(view).toContain("max-sm:hidden"); // size thumbnails are hidden on upright phones only
    expect(view).toContain('data-pdp="media" className="lg:contents"'); // laptops keep their grid
    const css = read("src/components/product/pdp-mobile.css").replace(/\/\*[\s\S]*?\*\//g, "");
    // Every selector lives inside a media query (never a bare rule that could reach desktop)...
    const outsideMedia = css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "").trim();
    expect(outsideMedia).toBe("");
    // ...and every media query stops below 1024px.
    for (const query of css.match(/@media[^{]*/g) ?? []) expect(query).toMatch(/max-width: (1023|639)\.98px/);
  });

  it("zoom: labelled, opens enlarged on touch at every width, mouse laptops unchanged", () => {
    const zoom = read("src/components/product/PhotoZoom.tsx");
    expect(zoom).toContain("lg:hidden lg:pointer-coarse:block");
    expect(zoom).toContain("{t.product.zoomPhoto}");
    expect(zoom).toContain('usePanelHistory("photo", present, setOpen)'); // Back closes it
    expect(zoom).toContain("useModalScrollLock(dialog, present, close)"); // the page behind never scrolls
  });

  it("the price is shown once on phones and tablets; laptops keep TZS with each size (TZS-LABEL)", () => {
    const view = read("src/views/ProductView.tsx");
    expect(view).toContain('<span className="pdp-size-currency">{site.currency}</span> <span>{formatAmount(size.price)}</span>');
    expect(view).toContain('className="pdp-size-price text-xs font-bold text-slate-600 max-lg:hidden"');
    const css = read("src/components/product/pdp-mobile.css");
    expect(css).toMatch(/\.pdp-amount \{[^}]*white-space: nowrap/);
  });

  it("the internal item code is never shown on phones and tablets, but stays in the data", () => {
    const view = read("src/views/ProductView.tsx");
    expect(view).toContain("const shopperFacts = facts.filter(([label]) => label !== t.product.itemCode);");
    expect(view).toMatch(/\{shopperFacts\.map/);
    expect(read("src/lib/seo/product-page.ts")).toContain("sku");
  });

  it("swiping the photo changes size without a cross-fade or a jump; chips keep the cross-fade", () => {
    const gallery = read("src/components/product/PdpGallery.tsx");
    expect(gallery).toContain("go(slide.sku, slide.href, slide.image ? { ...slide.image, alt: slide.alt, fit: slide.fit } : null)");
    expect(gallery).toContain('className="pdp-gallery absolute inset-0"');
    // Vertical scrolling always stays the browser's.
    expect(read("src/components/product/pdp-mobile.css")).toMatch(/\.pdp-gallery \{[^}]*touch-action: pan-y/);
    const variants = read("src/components/product/ProductVariants.tsx");
    expect(variants).toContain("if (!note.swiped) glideToProductArea();");
    // Read now, cleared a tick later: a doubled effect (strict mode) still glides once.
    expect(variants).toContain("const clear = window.setTimeout(takeVariantSwitch, 0);");
    expect(read("src/components/product/variant-switch.ts")).toContain("swiped: from !== undefined");
  });

  it("a tapped size: the gentle scroll starts at the tap and the cross-fade waits until the photo is in view", () => {
    const variants = read("src/components/product/ProductVariants.tsx");
    expect(variants).toContain("if (swipedTo === undefined) glideToProductArea();");
    const glide = read("src/components/product/variant-switch.ts");
    expect(glide).toContain("Math.min(700, Math.max(380, Math.abs(distance) * 0.45))"); // the approved speed
    expect(glide).toContain('window.scrollTo({ top: target, behavior: "auto" })'); // reduced motion: instant
    const hero = read("src/components/product/ProductHeroPhoto.tsx");
    expect(hero).toContain("entry.intersectionRatio >= 0.5");
    expect(hero).toContain("setTimeout(() => setRevealed(true), 900)"); // never stuck
    expect(hero).toContain("motion-reduce:transition-none");
  });

  it("'Goes Well With' uses FamilyCard below 1024px (regular, swipe row); laptops keep today's cards", () => {
    expect(read("src/views/ProductView.tsx")).toContain("<PdpRelated groups={related}");
    const view = read("src/components/product/PdpRelated.tsx");
    expect(view).toContain('<ul data-pdp="rail" aria-label={t.product.goesWith} className="lg:hidden">');
    expect(view).toContain('density="regular"');
    expect(view).toMatch(/<div className="max-lg:hidden">\s*<ProductGrid products=\{related\}/);
    expect(read("src/components/product/pdp-mobile.css")).toMatch(/\[data-pdp="rail"\] \{[^}]*scroll-snap-type: x mandatory/);
  });

  it("new labels exist in English and Kiswahili", () => {
    for (const locale of ["en", "sw"] as const) {
      const product = getDictionary(locale).product;
      for (const key of ["zoomPhoto", "closePhoto", "backTo", "photoOf", "noDescription", "viewCart"] as const) expect(product[key].length).toBeGreaterThan(1);
      expect(product.photoOf).toContain("{n}");
      expect(product.photoOf).toContain("{total}");
    }
    expect(getDictionary("en").product.zoomPhoto).toBe("Zoom Photo");
  });
});
