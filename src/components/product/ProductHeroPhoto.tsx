"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { InlineLoader } from "@/components/ui/Loader";
import { peekVariantSwitch, setCurrentHero, type HeroPic } from "./variant-switch";

/**
 * The large product-page photograph. After a size switch the new page starts with the
 * PREVIOUS photo still showing, loads the new one behind it, shows a centred loader if
 * that takes more than a moment, then cross-fades to it. The frame never changes size.
 * On a normal page load there is simply the photo. Reduced motion: instant swap.
 */
export function ProductHeroPhoto({ image, alt, soldOutLabel, className = "" }: {
  image: { src: string; width: number; height: number } | null;
  alt: string;
  soldOutLabel?: string;
  className?: string;
}) {
  const target: HeroPic | null = image ? { ...image, alt } : null;
  const [shown, setShown] = useState<HeroPic | null>(() => {
    const note = peekVariantSwitch();
    return note?.from && target && note.from.src !== target.src ? note.from : target;
  });
  const [ready, setReady] = useState(false);
  const [slow, setSlow] = useState(false);
  const incoming = target && shown && target.src !== shown.src ? target : null;

  useEffect(() => { setCurrentHero(incoming ?? shown); }, [incoming, shown]);

  useEffect(() => {
    if (!incoming || ready) return;
    const timer = setTimeout(() => setSlow(true), 160);
    return () => clearTimeout(timer);
  }, [incoming, ready]);

  useEffect(() => {
    if (!incoming || !ready) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-showroom-reduced");
    const timer = setTimeout(() => { setShown(incoming); setReady(false); setSlow(false); }, reduced ? 0 : 340);
    return () => clearTimeout(timer);
  }, [incoming, ready]);

  const layer = "absolute inset-0 h-full w-full object-contain p-6 md:p-10";
  const sizes = "(min-width: 1024px) 560px, 100vw";
  return (
    <div className={`relative aspect-square w-full overflow-hidden bg-white ${className}`}>
      {shown ? (
        <Image key={shown.src} src={shown.src} alt={shown.alt} width={shown.width} height={shown.height}
          sizes={sizes} quality={90} priority className={layer} />
      ) : <div aria-hidden className="absolute inset-0 bg-slate-100" />}
      {incoming && (
        <Image key={incoming.src} src={incoming.src} alt={incoming.alt} width={incoming.width} height={incoming.height}
          sizes={sizes} quality={90} priority
          onLoad={() => setReady(true)} onError={() => setReady(true)}
          className={`${layer} transition-opacity duration-300 ease-out motion-reduce:transition-none ${ready ? "opacity-100" : "opacity-0"}`} />
      )}
      {incoming && slow && !ready && (
        <span aria-hidden data-testid="hero-loader" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <InlineLoader size="large" />
        </span>
      )}
      {soldOutLabel && <span className="sr-only">{soldOutLabel}</span>}
    </div>
  );
}
