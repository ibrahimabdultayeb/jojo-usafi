"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { cartQuantityLimit } from "@/lib/cart-lines";
import { formatPrice } from "@/lib/format";
import { fill } from "@/lib/i18n";
import { PhotoZoom } from "./PhotoZoom";
import { ProductHeroPhoto, heroImageSizes, packFitStyle } from "./ProductHeroPhoto";
import { useVariant } from "./ProductVariants";
import type { HeroPic } from "./variant-switch";

export interface GallerySlide {
  sku: string;
  href: string;
  size: string;
  price: number;
  stockQty: number;
  inStock: boolean;
  image: { src: string; width: number; height: number } | null;
  alt: string;
  fit?: HeroPic["fit"];
}

const PHONE_TABLET = "(max-width: 1023.98px)";
/** Same curve and length as the slide in pdp-mobile.css. */
const SLIDE_MS = 320;

/**
 * The product photo. Below 1024px it is a row of one photo per size: swipe sideways to
 * see the next size, and the page moves to that size once the photo has settled (the
 * photo it shows is handed over, so nothing cross-fades or jumps). Tapping a size chip
 * or thumbnail keeps the approved cross-fade (`ProductHeroPhoto`). Vertical scrolling is
 * always the browser's (touch-action: pan-y). Laptops show only the current size's photo,
 * exactly as before. Reduced motion: the photo changes without sliding.
 */
export function PdpGallery({ slides, activeSku, label, photoOf, soldOutLabel, missingLabel, heroClassName }: {
  slides: GallerySlide[];
  activeSku: string;
  label: string;
  /** "Photo {n} Of {total}" */
  photoOf: string;
  soldOutLabel: string;
  missingLabel: string;
  heroClassName: string;
}) {
  const { go } = useVariant();
  const activeIndex = Math.max(0, slides.findIndex(s => s.sku === activeSku));
  const [shown, setShown] = useState({ active: activeIndex, index: activeIndex });
  if (shown.active !== activeIndex) setShown({ active: activeIndex, index: activeIndex });
  const index = shown.index;
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [near, setNear] = useState(false);
  const [broken, setBroken] = useState<ReadonlySet<string>>(new Set());
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef({ id: -1, x0: 0, y0: 0, axis: "" as "" | "x" | "y", lastX: 0, lastT: 0, v: 0 });
  const suppressClick = useRef(false);
  const pending = useRef(0);

  // Phones and tablets fetch the other sizes' photos straight away (quietly), so a swipe
  // never shows an empty slide. Laptops never show them, so they never download them.
  useEffect(() => { if (slides.length > 1 && matchMedia(PHONE_TABLET).matches) setNear(true); }, [slides.length]);
  useEffect(() => () => clearTimeout(pending.current), []);

  const currentSku = slides[activeIndex]?.sku;
  const markCurrentBroken = useCallback(() => {
    if (currentSku) setBroken(prev => (prev.has(currentSku) ? prev : new Set(prev).add(currentSku)));
  }, [currentSku]);

  const swipeable = slides.length > 1;
  const last = slides.length - 1;

  function reset() {
    drag.current.id = -1;
    setDragging(false);
    setDx(0);
  }
  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    suppressClick.current = false;
    if (!swipeable || !event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    if (!matchMedia(PHONE_TABLET).matches) return;
    drag.current = { id: event.pointerId, x0: event.clientX, y0: event.clientY, axis: "", lastX: event.clientX, lastT: event.timeStamp, v: 0 };
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (d.id !== event.pointerId) return;
    const mx = event.clientX - d.x0, my = event.clientY - d.y0;
    if (!d.axis) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      d.axis = Math.abs(mx) > Math.abs(my) ? "x" : "y";
      if (d.axis === "y") { d.id = -1; return; }
      clearTimeout(pending.current);
      setDragging(true);
      try { root.current?.setPointerCapture(event.pointerId); } catch { /* touch is already captured */ }
    }
    const dt = event.timeStamp - d.lastT;
    if (dt > 0) d.v = (event.clientX - d.lastX) / dt;
    d.lastX = event.clientX;
    d.lastT = event.timeStamp;
    // Past the first or last size the photo follows the finger at a third of the distance.
    const pastEdge = (index === 0 && mx > 0) || (index === last && mx < 0);
    setDx(pastEdge ? mx / 3 : mx);
  }
  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (d.id !== event.pointerId) return;
    const horizontal = d.axis === "x";
    const mx = event.clientX - d.x0;
    reset();
    if (!horizontal) return;
    suppressClick.current = true;
    const width = root.current?.clientWidth ?? 1;
    let next = index;
    if (mx < -width * 0.18 || d.v < -0.35) next = Math.min(last, index + 1);
    else if (mx > width * 0.18 || d.v > 0.35) next = Math.max(0, index - 1);
    if (next === index) return;
    setShown(current => ({ ...current, index: next }));
    // Move to that size's page once the slide has settled, so the new page starts exactly here.
    const slide = slides[next];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-showroom-reduced");
    pending.current = window.setTimeout(() => {
      go(slide.sku, slide.href, slide.image ? { ...slide.image, alt: slide.alt, fit: slide.fit } : null);
    }, reduced ? 0 : SLIDE_MS);
  }

  const visible = slides[index] ?? slides[activeIndex];
  // Nothing to enlarge when the photo is missing or failed to load.
  const zoomImage = broken.has(visible.sku) ? null : visible.image;
  const trackStyle = { "--i": index, "--dx": `${dx}px` } as CSSProperties;

  return (
    <div ref={root} data-pdp="gallery" aria-roledescription="carousel" aria-label={label}
      className="pdp-gallery absolute inset-0"
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={reset}
      onClickCapture={event => { if (suppressClick.current) { suppressClick.current = false; event.preventDefault(); event.stopPropagation(); } }}>
      <div className="pdp-track h-full" data-dragging={dragging} style={trackStyle}>
        {slides.map((slide, i) => {
          const current = i === activeIndex;
          const soldOut = !cartQuantityLimit(slide);
          return (
            <div key={slide.sku} data-pdp="slide" data-current={current}
              role="group" aria-roledescription="slide" aria-hidden={i !== index || undefined}
              aria-label={`${fill(photoOf, { n: i + 1, total: slides.length })} · ${slide.size} · ${formatPrice(slide.price)}${soldOut && !current ? " · " + soldOutLabel : ""}`}
              className={`pdp-slide relative h-full ${current ? "" : "lg:hidden"}`}>
              {current ? (
                <ProductHeroPhoto image={slide.image} alt={slide.alt} fit={slide.fit} soldOutLabel={soldOut ? soldOutLabel : undefined}
                  missingLabel={missingLabel} onFail={markCurrentBroken} className={heroClassName} />
              ) : (
                <div data-pdp="hero" className={`relative aspect-square w-full overflow-hidden bg-white ${heroClassName}`}>
                  {slide.image && !broken.has(slide.sku) ? (
                    <Image src={slide.image.src} alt={slide.alt} width={slide.image.width} height={slide.image.height}
                      sizes={heroImageSizes(slide.fit)} quality={90} loading={near ? "eager" : "lazy"} fetchPriority="low" draggable={false}
                      onError={() => setBroken(prev => new Set(prev).add(slide.sku))}
                      style={packFitStyle(slide.fit)}
                      className="pdp-pack absolute inset-0 h-full w-full object-contain p-6 md:p-10" />
                  ) : (
                    <span data-pdp="missing" className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-50 text-sm font-semibold text-slate-600">
                      <Icon name="image" className="size-8" />
                      {missingLabel}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <PhotoZoom image={zoomImage} alt={visible.alt} />
      {swipeable && (
        <div aria-hidden className="pdp-dots lg:hidden">
          {slides.map((slide, i) => <i key={slide.sku} data-on={i === index} />)}
        </div>
      )}
    </div>
  );
}
