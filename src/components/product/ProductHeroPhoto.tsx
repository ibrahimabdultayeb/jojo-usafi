"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import { InlineLoader } from "@/components/ui/Loader";
import { peekVariantSwitch, setCurrentHero, type HeroPic } from "./variant-switch";

/**
 * Measured pack placement as CSS variables. Only the phone/tablet rules in pdp-mobile.css
 * read them, so laptops keep today's padded, contained photo.
 */
export const packFitStyle = (fit?: HeroPic["fit"]) =>
  (fit ? { "--pf-w": fit.width, "--pf-t": fit.translate } : undefined) as CSSProperties | undefined;

// Match the height of the gallery's measured frame in pdp-mobile.css. The
// browser needs enough pixels for the enlarged original, including its margins.
export function heroImageSizes(fit?: HeroPic["fit"]) {
  if (!fit) return "(min-width: 1024px) 560px, (min-width: 640px) 46vw, 100vw";
  const ratio = Math.ceil(fit.scale * 900) / 1000;
  return [
    "(min-width: 1024px) 560px",
    `(orientation: landscape) and (max-height: 500px) calc(max(160px, 100svh - 188px) * ${ratio})`,
    `(min-width: 640px) calc((clamp(320px, 50vw, 440px) - 20px) * ${ratio})`,
    Math.ceil(320 * ratio) + "px",
  ].join(", ");
}

/**
 * The large product-page photograph.
 *
 * The frame is NEVER empty. Photos are kept as a small stack, oldest first; the
 * oldest is always fully opaque. A newer photo is mounted on top at opacity 0 and
 * only becomes visible once it has loaded - cross-faded normally, instantly under
 * reduced motion. The photo underneath is removed only AFTER the new one is fully
 * visible, and the new photo's element is never re-created (no remount, so no
 * decode gap). If the new photo takes more than ~150 ms the loader is shown,
 * centred, over the old photo. A photo that fails to load says so in words.
 */
export function ProductHeroPhoto({ image, alt, fit, soldOutLabel, missingLabel, onFail, className = "" }: {
  image: { src: string; width: number; height: number } | null;
  alt: string;
  fit?: HeroPic["fit"];
  soldOutLabel?: string;
  missingLabel?: string;
  /** Told when the current photo could not load (the gallery then offers no zoom). */
  onFail?: () => void;
  className?: string;
}) {
  const target: HeroPic | null = image ? { ...image, alt, fit } : null;
  const [stack, setStack] = useState<HeroPic[]>(() => {
    const note = peekVariantSwitch();
    if (!target) return [];
    return note?.from && note.from.src !== target.src ? [note.from, target] : [target];
  });
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(new Set());
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
  const [slow, setSlow] = useState(false);

  // A different photo arrived (e.g. another size): add it on top, keep at most 3 layers.
  const top = stack[stack.length - 1];
  if (target && top && target.src !== top.src) {
    setStack(stack.some(p => p.src === target.src) ? stack : [...stack.slice(-2), target]);
    setSlow(false);
  } else if (target && top && target.alt !== top.alt) {
    setStack([...stack.slice(0, -1), target]);
  }

  // After a tapped size the gentle scroll is bringing the photo back into view: the new
  // photo waits until at least half of it is visible (at most 0.9s), then cross-fades, so
  // the fade is seen rather than finishing off screen. Once shown, it stays shown.
  const root = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(false);
  const layered = stack.length > 1;
  useEffect(() => {
    if (revealed || !layered) return;
    const el = root.current;
    if (!el) { setRevealed(true); return; }
    const observer = new IntersectionObserver(([entry]) => { if (entry.intersectionRatio >= 0.5) setRevealed(true); }, { threshold: [0, 0.5] });
    observer.observe(el);
    const cap = setTimeout(() => setRevealed(true), 900);
    return () => { observer.disconnect(); clearTimeout(cap); };
  }, [revealed, layered]);

  const newest = stack[stack.length - 1];
  const newestLoaded = !!newest && (stack.length === 1 || loaded.has(newest.src));
  const newestShown = newestLoaded && (stack.length === 1 || revealed);
  const markLoaded = useCallback((src: string) => setLoaded(prev => (prev.has(src) ? prev : new Set(prev).add(src))), []);
  const markFailed = useCallback((src: string) => { markLoaded(src); setFailed(prev => (prev.has(src) ? prev : new Set(prev).add(src))); }, [markLoaded]);

  useEffect(() => { setCurrentHero(newest ?? null); }, [newest]);

  useEffect(() => {
    if (!newest || newestLoaded) return;
    const timer = setTimeout(() => setSlow(true), 150);
    return () => clearTimeout(timer);
  }, [newest, newestLoaded]);

  // Once the newest photo is fully visible, drop the ones beneath it (it stays mounted).
  useEffect(() => {
    if (stack.length < 2 || !newestShown) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-showroom-reduced");
    const timer = setTimeout(() => { setStack(current => current.slice(-1)); setSlow(false); }, reduced ? 60 : 360);
    return () => clearTimeout(timer);
  }, [stack.length, newestShown]);

  const layer = "pdp-pack absolute inset-0 h-full w-full object-contain p-6 md:p-10";
  const missing = !target || (!!newest && failed.has(newest.src));
  const hasImage = !!target;
  useEffect(() => { if (missing && hasImage) onFail?.(); }, [missing, hasImage, onFail]);
  return (
    <div ref={root} data-pdp="hero" className={`relative aspect-square w-full overflow-hidden bg-white ${className}`}>
      {stack.length === 0 && <div aria-hidden className="absolute inset-0 bg-slate-100" />}
      {stack.map((pic, index) => {
        const visible = index === 0 || (loaded.has(pic.src) && revealed);
        return (
          <Image key={pic.src} src={pic.src} alt={pic.alt} width={pic.width} height={pic.height}
            sizes={heroImageSizes(pic.fit)} quality={90} priority
            ref={(img: HTMLImageElement | null) => { if (img && img.complete && img.naturalWidth > 0) markLoaded(pic.src); }}
            onLoad={() => markLoaded(pic.src)} onError={() => markFailed(pic.src)}
            aria-hidden={index !== stack.length - 1 || undefined}
            style={packFitStyle(pic.fit)}
            className={`${layer} transition-opacity duration-300 ease-out motion-reduce:transition-none ${visible && !failed.has(pic.src) ? "opacity-100" : "opacity-0"}`} />
        );
      })}
      {missing && missingLabel && (
        <span data-pdp="missing" className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-50 text-sm font-semibold text-slate-600">
          <Icon name="image" className="size-8" />
          {missingLabel}
        </span>
      )}
      {slow && !newestLoaded && (
        <span aria-hidden data-testid="hero-loader" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <InlineLoader size="large" />
        </span>
      )}
      {soldOutLabel && <span className="sr-only">{soldOutLabel}</span>}
    </div>
  );
}
