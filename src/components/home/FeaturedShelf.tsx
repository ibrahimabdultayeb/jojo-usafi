"use client";

import Link from "@/components/ui/LoadingLink";
import { useEffect, useMemo, useRef, useState } from "react";
import { AddToCartControl } from "@/components/product/AddToCartControl";
import { FamilyCard } from "@/components/product/FamilyCard";
import { groupFamilies } from "@/lib/catalogue/families";
import { Icon } from "@/components/ui/Icon";
import { productName } from "@/lib/catalogue/format";
import { displayProduct, type CardPack } from "@/lib/catalogue/shelf";
import { formatPrice } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { useShowroomMotion } from "@/components/layout/ShowroomMotion";
import { ShowroomLabel } from "./Showroom";
import { cutoutImage, shelfSizes } from "./cutout-files";
import { showroomCopy } from "./showroom-copy";
import { ShelfScrollbar } from "./ShelfScrollbar";

import { curatedProducts } from "./curated-products";

export function FeaturedShelf({ products, locale }: { products: CardPack[]; locale: Locale }) {
  const { t } = useLocale(locale);
  const copy = showroomCopy(locale);
  const rail = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const { reduced } = useShowroomMotion();
  const items = useMemo(() => {
    const sizes = products.map(displayProduct);
    const families = groupFamilies(sizes);
    return curatedProducts.flatMap(([sku, brand, image]) => {
      const product = sizes.find(candidate => candidate.sku === sku);
      const family = families.find(item => item.id === (product?.familyId || sku));
      return product && family ? [{ product, brand, image, family }] : [];
    });
  }, [products]);
  useEffect(() => {
    const element = rail.current;
    if (!element) return;
    const update = () => setEdges({ start: element.scrollLeft < 2, end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 2 });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element.addEventListener("scroll", update, { passive: true });
    return () => { observer.disconnect(); element.removeEventListener("scroll", update); };
  }, [items.length]);
  if (!items.length) return null;

  function scrollRail(direction: number) {
    if (!rail.current) return;
    rail.current.scrollBy({ left: direction * rail.current.clientWidth * 0.48, behavior: reduced ? "instant" : "smooth" });
  }

  return (
    <section className="showroom-shelf" id="featured-products">
      <div className="showroom-wrap">
        <header className="showroom-section-heading">
          <div><ShowroomLabel>{copy.featured}</ShowroomLabel><h2>{copy.featuredTitle}</h2></div>
          <Link href={localePath(locale, "/shop")} className="shop-btn shop-btn-third">
            {t.home.viewAll}<Icon name="arrowRight" />
          </Link>
          <div className="showroom-shelf-nav">
            <Link href={localePath(locale, "/shop")} className="showroom-text-link">
              {copy.browseAll}<Icon name="arrowUpRight" />
            </Link>
            <div className="showroom-shelf-buttons">
              <button type="button" disabled={edges.start} aria-label={copy.previous} onClick={() => scrollRail(-1)}><Icon name="arrowLeft" /></button>
              <button type="button" disabled={edges.end} aria-label={copy.more} onClick={() => scrollRail(1)}><Icon name="arrowRight" /></button>
            </div>
          </div>
        </header>
        <ul className="showroom-shelf-rail" ref={rail} tabIndex={0} aria-label={copy.featuredTitle}>
          {items.map(({ product, brand, image, family }) => {
            // Sized copies (cutout-files.ts) instead of the full original; same lazy fill image as before.
            const cutout = cutoutImage(image, shelfSizes(image));
            // "TZS 34,000" with the label in its own span, so laptops can draw it small (shop-tokens.css).
            const price = formatPrice(product.price), gap = price.indexOf(" ");
            return (
            <li className="showroom-shelf-card" key={product.sku}>
              <FamilyCard family={family} initialSku={product.sku} brandName={brand} locale={locale} density="regular" />
              <Link className="showroom-shelf-product" href={localePath(locale, `/product/${product.slug}`)}>
                <div className="showroom-shelf-image">
                  {/* eslint-disable-next-line @next/next/no-img-element -- image optimisation is off (next.config.ts); next/image would send the full original. */}
                  <img src={cutout.src} srcSet={cutout.srcSet} sizes={cutout.sizes} alt="" loading="lazy" decoding="async"
                    style={{ position: "absolute", height: "100%", width: "100%", left: 0, top: 0, right: 0, bottom: 0, color: "transparent" }} />
                </div>
                <span>{brand} <small>· {product.packSize}</small></span>
                <h3>{productName(product)}</h3>
              </Link>
              <div className="showroom-shelf-price">
                <strong className="price-figure"><span className="price-tzs">{price.slice(0, gap)}</span>{price.slice(gap)}</strong>
                <AddToCartControl product={product} />
              </div>
            </li>
            );
          })}
        </ul>
        <ShelfScrollbar target={rail} reduced={reduced} />
      </div>
    </section>
  );
}
