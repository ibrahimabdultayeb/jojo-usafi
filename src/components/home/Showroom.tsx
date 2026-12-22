import { ArrowSwap } from "@/components/ui/ArrowSwap";
import { StarBorder } from "@/components/ui/StarBorder";
import { orderCategories } from "@/lib/catalogue/category-order";
import { categoryLabel } from "@/lib/catalogue/category-labels";
import Image from "next/image";
import { preload } from "react-dom";
import { LogoLoop } from "./LogoLoop";
import { heroCutoutImage } from "./hero-cutouts";
import Link from "@/components/ui/LoadingLink";
import { Icon, type IconName } from "@/components/ui/Icon";
import { productName } from "@/lib/catalogue/format";
import type { Catalogue, Product } from "@/lib/catalogue/types";
import { formatPrice } from "@/lib/format";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import type { SiteContent } from "@/lib/site-content";
import { NeedMotif } from "./NeedMotif";
import { CategoryStrip } from "./CategoryStrip";
import { NeedCarousel } from "./NeedCarousel";
import { showroomCopy } from "./showroom-copy";

const showroomProducts = [
  { name: "multix", sku: "EP01-A02", image: "multix-5l", width: 737, height: 1179 },
  { name: "ozone", sku: "EP05-A03", image: "ozone-15l", width: 509, height: 1178 },
  { name: "softi", sku: "EP09-A07", image: "softi-500ml", width: 501, height: 1178 },
] as const;

const brandLogos = [
  ["multix", "Multix", 34], ["chap-chap", "Chap Chap", 48], ["ozone", "Ozone", 34],
  ["tashu", "Tashu", 32], ["quack", "Quack", 34], ["softi", "Softi", 36],
  ["win", "Win", 45], ["oxy", "Oxy", 41], ["krystal", "Krystal", 31],
  ["greez-off", "Greez Off", 31], ["zero-stain", "Zero Stain", 46],
  ["drainex", "Drainex", 31], ["flax", "Flax", 35], ["surfex", "Surfex", 32],
  ["zaptic", "Zaptic", 38], ["simba", "Simba", 40], ["soapy-soaker", "Soapy Soaker", 41],
  ["bubbles", "Bubbles", 36], ["wow", "Wow", 34], ["lumira", "Lumira", 29],
] as const;

const needTiles = [
  { slug: "laundry-care", theme: "laundry", label: "Ozone · Tashu" },
  { slug: null, theme: "kitchen", label: "Chap Chap" },
  { slug: "washroom-and-surface-care", theme: "washroom", label: "Quack · Zero Stain" },
  { slug: "housekeeping", theme: "housekeeping", label: "Flax · Multix" },
  { slug: "personal-care", theme: "personal", label: "Softi · Bubbles" },
] as const;

export function showroomAsset(name: string) {
  return `/showroom/${name}.webp`;
}

export function ShowroomLabel({ children }: { children: string }) {
  return <p className="showroom-label">{children}</p>;
}

export function ShowroomHero({ locale, content, products, categories, kitchenAvailable }: {
  categories: Catalogue["categories"];
  kitchenAvailable: boolean;
  locale: Locale;
  content: SiteContent;
  products: Product[];
}) {
  const copy = showroomCopy(locale);
  const shop = localePath(locale, "/shop");
  const proof = getDictionary(locale).hero;
  const links = categories
    .filter(c => c.slug !== "vehicle-care" || products.some(p => p.categoryId === c.id))
    .map(c => ({ key: c.slug, label: categoryLabel(c, locale), query: "category=" + c.slug }));
  if (kitchenAvailable) {
    links.push({ key: "kitchen", label: copy.categories[1][0], query: "need=kitchen" });
  }
  const stands = showroomProducts.flatMap((item) => {
    const product = products.find((candidate) => candidate.sku === item.sku);
    return product ? [{ ...item, product }] : [];
  });
  const customHref = content.heroCtaHref;
  const shopHref = customHref?.startsWith("/") && !customHref.startsWith("//")
    ? localePath(locale, customHref)
    : customHref?.startsWith("https://") || customHref?.startsWith("#") ? customHref : shop;

  return (
    <section className="showroom-hero" aria-labelledby="showroom-hero-title">
      <div className="showroom-scene">
        <div className="showroom-scene-edge showroom-scene-edge-left" aria-hidden="true" />
        <div className="showroom-scene-edge showroom-scene-edge-right" aria-hidden="true" />
        <div className="showroom-canvas">
          <picture>
            <source srcSet="/showroom/showroom-panorama.avif" type="image/avif" />
            <Image className="showroom-backdrop" src={showroomAsset("showroom-panorama")} alt="" fill
            sizes="(max-width: 327px) 720px, (max-width: 639px) 220vw, (max-width: 899px) 200vw, (max-width: 1199px) 1800px, (max-width: 1279px) 2197px, (max-width: 1679px) 172vw, 2883px" loading="eager" fetchPriority="high" />
          </picture>
          {["one", "two", "three", "four"].map((position) => (
            <span className={`showroom-bubble showroom-bubble-${position}`} aria-hidden="true" key={position} />
          ))}
          {stands.map(({ name, image, width, height, product }) => {
            // Sized copies (hero-cutouts.ts): each screen downloads only what its slot needs.
            // Preloaded with the same srcset, as `priority` did for the single original.
            const cutout = heroCutoutImage(image);
            preload(cutout.src, { as: "image", imageSrcSet: cutout.srcSet, imageSizes: cutout.sizes, fetchPriority: "high" });
            return (
              <Link key={name} className={`group showroom-stand-product showroom-stand-${name}`}
                href={localePath(locale, `/product/${product.slug}`)}
                aria-label={`${copy.viewProduct} · ${productName(product)} · ${product.packSize}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- image optimisation is off (next.config.ts); next/image would send the full original. */}
                <img src={cutout.src} srcSet={cutout.srcSet} sizes={cutout.sizes} width={width} height={height} alt=""
                  decoding="async" fetchPriority="high" style={{ color: "transparent" }} />
                <span className="showroom-stand-cue" aria-hidden="true">
                  <span>{copy.viewProduct}</span><ArrowSwap />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
      <div className="showroom-hero-overlay">
        <div className="showroom-wrap">
          <div className="showroom-hero-copy">
            <ShowroomLabel>{copy.heroLabel}</ShowroomLabel>
            <h1 id="showroom-hero-title">
              {content.heroHeading ?? <>{copy.heroLines[0]}{" "}<br />{copy.heroLines[1]}<br /><span>{copy.heroLines[2]}</span></>}
            </h1>
            <p className="showroom-hero-lede">{content.heroSub ?? copy.heroBody}</p>
            <div className="showroom-actions">
              <StarBorder as={Link} className="showroom-button" href={shopHref}>
                {content.heroCtaLabel ?? copy.shopAll}<Icon name="arrowRight" />
              </StarBorder>
              <Link className="showroom-text-link" href={content.sections.categories ? "#shop-by-need" : shop}>
                {copy.browseCategories}<Icon name="arrowUpRight" />
              </Link>
            </div>
            <CategoryStrip label={copy.browseCategories} more={copy.moreCategories} start={copy.firstCategories}>
              <a href={content.sections.categories ? "#shop-by-need" : shop}>{copy.allCategories}</a>
              {orderCategories(links, link => link.key, content.categoryOrder).map(link => (
                <Link key={link.key} href={`${shop}?${link.query}`} prefetch={false}>{link.label}</Link>
              ))}
            </CategoryStrip>
            <ul className="showroom-proof">
              <li>{proof.proofPay}</li>
              <li>{proof.proofGenuine}</li>
              <li>{proof.proofDelivered}</li>
            </ul>
            {stands.length > 0 && (
              <div className="showroom-stand-list">
                <div className="showroom-stand-label">{copy.onStand}</div>
                {stands.map(({ product }) => (
                  <Link href={localePath(locale, `/product/${product.slug}`)} key={product.sku}>
                    <span>{productName(product)} <small>· {product.packSize}</small></span>
                    <strong>{formatPrice(product.price)}</strong><Icon name="arrowRight" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function BrandMarquee({ locale, brands }: { locale: Locale; brands: Catalogue["brands"] }) {
  const copy = showroomCopy(locale);
  const logos = brandLogos.filter(([slug]) => brands.some((brand) => brand.slug === slug));
  if (!logos.length) return null;
  return <LogoLoop heading={copy.brandFamily}
    logos={logos.map(([slug, name, height]) => ({ slug, name, height,
      src: showroomAsset(slug), href: `${localePath(locale, "/shop")}?brand=${slug}` }))} />;
}

export function ShopByNeed({ locale, categories, order, kitchenAvailable = true }: {
  locale: Locale;
  categories: Catalogue["categories"];
  order: readonly string[] | null;
  /**
   * `hasKitchenCollection(catalogue)` from `@/lib/catalogue/collections`. The caller
   * computes it: this module is also bundled for the browser (FeaturedShelf
   * imports from it), so it must not read the catalogue itself. Omitted = shown,
   * which is the behaviour before CONTENT-02.
   */
  kitchenAvailable?: boolean;
}) {
  const copy = showroomCopy(locale);
  const shop = localePath(locale, "/shop");
  const available = needTiles.map((tile, index) => ({ ...tile, index, category: categories.find(category => category.slug === tile.slug) }))
    .filter((tile) => tile.slug === null ? kitchenAvailable : !!tile.category);
  const visible = orderCategories(available, tile => tile.slug ?? "kitchen", order);

  if (!visible.length) {
    return (
      <section className="showroom-needs" id="shop-by-need" aria-labelledby="showroom-needs-title">
        <div className="showroom-wrap need-pin">
          <h2 id="showroom-needs-title">{copy.needs}</h2>
          <Link className="showroom-text-link" href={shop}>{copy.shopAll}<Icon name="arrowRight" /></Link>
        </div>
      </section>
    );
  }
  return (
    <NeedCarousel locale={locale} labels={visible.map(({ index }) => copy.categories[index][0])}
      intro={<>
        <ShowroomLabel>{copy.needs}</ShowroomLabel>
        <h2 id="showroom-needs-title">{copy.needsTitle[0]}{" "}<br />{copy.needsTitle[1]}</h2>
        <p>{copy.needsBody}</p>
      </>}>
      {visible.map(({ slug, theme, label, index, category }, i) => (
        <Link key={theme} className={`need-card need-${theme}`}
          href={slug ? `${shop}?category=${slug}` : `${shop}?need=kitchen`}>
          <div className="need-copy">
            <span className="need-heading" aria-hidden="true">
              <span>{copy.needs}</span>
              <span>{String(i + 1).padStart(2, "0")} / {String(visible.length).padStart(2, "0")}</span>
            </span>
            <span className="need-category">{category ? categoryLabel(category, locale) : copy.categories[1][0]}</span>
            <h3>{copy.categories[index][1]}</h3>
            <p>{label}</p>
            <span className="need-cta group">{copy.categories[index][2]}<ArrowSwap horizontal /></span>
          </div>
          <div className="need-picture">
            <NeedMotif theme={theme} />
            <picture>
              <source media="(max-width: 767px)" srcSet={showroomAsset(`needs/${theme}-720`)} />
              <Image src={showroomAsset(`needs/${theme}`)} alt="" width={1440} height={847} unoptimized />
            </picture>
          </div>
        </Link>
      ))}
    </NeedCarousel>
  );
}

const stepIcons: IconName[] = ["store", "cart", "check", "truck", "wallet"];

export function OrderingJourney({ locale }: { locale: Locale }) {
  const copy = showroomCopy(locale);
  return (
    <section className="showroom-ordering" id="how-ordering-works">
      <div className="showroom-wrap">
        <header className="showroom-section-heading">
          <div><ShowroomLabel>{copy.ordering}</ShowroomLabel><h2>{copy.orderingTitle}</h2></div>
        </header>
        <ol className="showroom-order-steps">
          {copy.steps.map(([title, body], index) => (
            <li key={title} data-current={index === 0 ? "" : undefined}>
              <span className="showroom-step-icon"><Icon name={stepIcons[index]} /></span>
              <span aria-hidden="true" className="showroom-step-line"><i /></span>
              <div className="showroom-step-text">
                <span className="showroom-step-number">{copy.stepLabel} {String(index + 1).padStart(2, "0")}</span>
                <h3>{title}</h3><p>{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function ClosingShowroom({ locale }: { locale: Locale }) {
  const copy = showroomCopy(locale);
  return (
    <section className="showroom-closing">
      <div className="showroom-wrap">
        <ShowroomLabel>{copy.closeLabel}</ShowroomLabel>
        <h2>{copy.closeTitle[0]}<br /><span>{copy.closeTitle[1]}</span></h2>
        <p>{copy.closeBody}</p>
        <div className="showroom-actions">
          <Link className="showroom-button showroom-button-white" href={localePath(locale, "/shop")}>
            {copy.shopAll}<Icon name="arrowRight" />
          </Link>
          <Link className="showroom-text-link" href={localePath(locale, "/track-order")}>
            {copy.trackOrder}<Icon name="truck" />
          </Link>
        </div>
      </div>
    </section>
  );
}
