"use client";

import Image from "next/image";
import Link from "@/components/ui/LoadingLink";
import { useEffect, useRef, useState, type FocusEvent } from "react";
import { AddToCartControl } from "@/components/product/AddToCartControl";
import { Icon } from "@/components/ui/Icon";
import { productName } from "@/lib/catalogue/format";
import type { Product } from "@/lib/catalogue/types";
import { formatPrice } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n";
import { useShowroomMotion } from "@/components/layout/ShowroomMotion";
import { ShowroomLabel, showroomAsset } from "./Showroom";
import { showroomCopy } from "./showroom-copy";

const curatedProducts = [
  ["EP01-A02", "Multix", "multix-5l"],
  ["EP05-A03", "Ozone", "ozone-15l"],
  ["EP09-A07", "Softi", "softi-500ml"],
  ["EP02-B06", "Chap Chap", "chap-chap-750ml"],
  ["EP04-A06", "Quack", "quack-750ml"],
  ["EP06-A03", "Tashu", "tashu-15l"],
] as const;

/** After the last product is reached the section stays pinned for this share of the viewport height. */
const HOLD_RATIO = 0.35;

/**
 * The featured shelf.
 *
 * Normal motion: the section is PINNED (a sticky panel inside a taller wrapper)
 * and vertical page scrolling is mapped to horizontal movement of the row, one
 * transform per frame. At the end it holds briefly, then the page scrolls on.
 * Reduced motion: no pinning — an ordinary horizontal row with previous/next
 * buttons. Either way the shelf's own scrollbar is hidden.
 */
export function FeaturedShelf({ products, locale }: { products: Product[]; locale: Locale }) {
  const copy = showroomCopy(locale);
  const rail = useRef<HTMLUListElement>(null);
  const clip = useRef<HTMLDivElement>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const travelRef = useRef(0);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [pinned, setPinned] = useState(false);
  const { reduced } = useShowroomMotion();
  const items = curatedProducts.flatMap(([sku, brand, image]) => {
    const product = products.find((candidate) => candidate.sku === sku);
    return product ? [{ product, brand, image }] : [];
  });

  // Reduced-motion row: native horizontal scroll with edge-aware buttons.
  useEffect(() => {
    const element = rail.current;
    if (!element || pinned) return;
    const update = () => setEdges({ start: element.scrollLeft < 2, end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 2 });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element.addEventListener("scroll", update, { passive: true });
    return () => { observer.disconnect(); element.removeEventListener("scroll", update); };
  }, [items.length, pinned]);

  useEffect(() => { setPinned(!reduced); }, [reduced]);

  // Pinned mode: size the wrapper, then map page scroll to horizontal movement.
  useEffect(() => {
    const outer = wrapper.current;
    const viewport = clip.current;
    const track = rail.current;
    if (!pinned || !outer || !viewport || !track) return;
    let frame = 0;
    const measure = () => {
      const sticky = outer.firstElementChild as HTMLElement;
      const travel = Math.max(0, track.scrollWidth - viewport.clientWidth);
      travelRef.current = travel;
      outer.style.height = travel > 0 ? `${sticky.offsetHeight + travel + window.innerHeight * HOLD_RATIO}px` : "";
    };
    const render = () => {
      frame = 0;
      const travel = travelRef.current;
      // Movement starts when the sticky panel actually pins (its top offset), not when the wrapper touches the viewport top.
      const pinTop = parseFloat(window.getComputedStyle(outer.firstElementChild as Element).top) || 0;
      const scrolled = Math.min(travel, Math.max(0, pinTop - outer.getBoundingClientRect().top));
      track.style.transform = `translate3d(${-scrolled}px,0,0)`;
      setEdges((current) => {
        const next = { start: scrolled < 2, end: scrolled >= travel - 2 };
        return current.start === next.start && current.end === next.end ? current : next;
      });
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(render); };
    const resized = () => { measure(); schedule(); };
    measure();
    render();
    const observer = new ResizeObserver(resized);
    observer.observe(track);
    observer.observe(viewport);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", resized);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", resized);
      if (frame) window.cancelAnimationFrame(frame);
      outer.style.height = "";
      track.style.transform = "";
    };
  }, [pinned, items.length]);

  if (!items.length) return null;

  function scrollRail(direction: number) {
    if (!rail.current) return;
    rail.current.scrollBy({ left: direction * rail.current.clientWidth * 0.48, behavior: reduced ? "instant" : "smooth" });
  }

  // Keyboard: tabbing to a card moves the page scroll so that card is in view.
  function reveal(event: FocusEvent<HTMLUListElement>) {
    const card = (event.target as HTMLElement).closest("li");
    const outer = wrapper.current;
    const viewport = clip.current;
    if (!pinned || !card || !outer || !viewport) return;
    viewport.scrollLeft = 0;
    const travel = travelRef.current;
    const want = Math.min(travel, Math.max(0, card.offsetLeft + card.offsetWidth - viewport.clientWidth + 16));
    const base = window.scrollY + outer.getBoundingClientRect().top;
    window.scrollTo({ top: base + want, behavior: "instant" });
  }

  return (
    <section className="showroom-shelf" id="featured-products" data-pinned={pinned || undefined}>
      <div className="showroom-shelf-pin" ref={wrapper}>
        <div className="showroom-shelf-sticky">
          <div className="showroom-wrap">
            <header className="showroom-section-heading">
              <div><ShowroomLabel>{copy.featured}</ShowroomLabel><h2>{copy.featuredTitle}</h2></div>
              <div className="showroom-shelf-nav">
                <Link href={localePath(locale, "/shop")} className="showroom-text-link">
                  {copy.browseAll}<Icon name="arrowUpRight" />
                </Link>
                {!pinned && (
                  <div className="showroom-shelf-buttons">
                    <button type="button" disabled={edges.start} aria-label={copy.previous} onClick={() => scrollRail(-1)}><Icon name="arrowLeft" /></button>
                    <button type="button" disabled={edges.end} aria-label={copy.more} onClick={() => scrollRail(1)}><Icon name="arrowRight" /></button>
                  </div>
                )}
              </div>
            </header>
            <div className="showroom-shelf-clip" ref={clip}>
              <ul className="showroom-shelf-rail" ref={rail} onFocusCapture={reveal}>
                {items.map(({ product, brand, image }) => (
                  <li className="showroom-shelf-card" key={product.sku}>
                    <Link className="showroom-shelf-product" href={localePath(locale, `/product/${product.slug}`)}>
                      <div className="showroom-shelf-image">
                        <Image src={showroomAsset(image)} fill sizes="(max-width: 639px) 196px, 240px" alt="" />
                      </div>
                      <span>{brand} <small>· {product.packSize}</small></span>
                      <h3>{productName(product)}</h3>
                    </Link>
                    <div className="showroom-shelf-price">
                      <strong>{formatPrice(product.price)}</strong>
                      <AddToCartControl product={product} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
