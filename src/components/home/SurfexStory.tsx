"use client";

import Link from "@/components/ui/LoadingLink";
import { useEffect, useRef, useState } from "react";
import { useMobileNavigation } from "@/components/layout/useMobileNavigation";
import { useShowroomMotion } from "@/components/layout/ShowroomMotion";
import Image from "next/image";
import { AddToCartControl } from "@/components/product/AddToCartControl";
import { Price } from "@/components/product/Price";
import { displayProduct, type CardPack } from "@/lib/catalogue/shelf";
import { Icon } from "@/components/ui/Icon";
import { localePath, type Locale } from "@/lib/i18n";
import { ShowroomLabel, showroomAsset } from "./Showroom";
import { showroomCopy } from "./showroom-copy";
import { SurfexPlayer } from "./SurfexPlayer";

// The supplied demonstration has one H.264 stream, no audio or captions.
const demonstration = { src: "/showroom/surfex-demo.mp4", hasAudio: false };

export function SurfexStory({ locale, slug, name, packSize, product }: {
  locale: Locale; slug: string; name?: string; packSize?: string; product?: CardPack;
}) {
  const copy = showroomCopy(locale);
  const mobile = useMobileNavigation();
  const { reduced } = useShowroomMotion();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [canScrub, setCanScrub] = useState(false);
  const [nearby, setNearby] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px) and (min-height: 610px)");
    const update = () => setCanScrub(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const scrub = canScrub && !reduced;
  useEffect(() => {
    if (!section.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNearby(true);
        observer.disconnect();
      }
    }, { rootMargin: "300px" });
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const feature = section.current;
    const panel = stage.current;
    const clip = video.current;
    if (!scrub || !feature || !panel || !clip) return;
    clip.pause();
    let frame = 0;
    function renderFrame() {
      frame = 0;
      if (!feature || !panel || !clip || !Number.isFinite(clip.duration) || clip.seeking) return;
      const bounds = feature.getBoundingClientRect();
      if (bounds.bottom < 0 || bounds.top > window.innerHeight) return;
      const top = parseFloat(window.getComputedStyle(panel).top) || 0;
      const travel = Math.max(1, bounds.height - panel.offsetHeight);
      const progress = Math.min(1, Math.max(0, (top - bounds.top) / (travel * 0.88)));
      const target = progress * Math.max(0, clip.duration - 0.04);
      if (Math.abs(clip.currentTime - target) > 0.04) clip.currentTime = target;
    }
    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(renderFrame);
    }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    clip.addEventListener("loadedmetadata", schedule);
    clip.addEventListener("seeked", schedule);
    schedule();
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      clip.removeEventListener("loadedmetadata", schedule);
      clip.removeEventListener("seeked", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [scrub, nearby]);

  return (
    <section className="showroom-surfex" aria-labelledby="showroom-surfex-title" ref={section} data-scroll-video={scrub || undefined}>
      <div className="showroom-surfex-stage" ref={stage}>
        <div className="showroom-surfex-layout">
          <div>
            <ShowroomLabel>{copy.inAction}</ShowroomLabel>
            <h2 id="showroom-surfex-title">{copy.surfexTitle}</h2>
            <p>{copy.surfexBody}</p><p>{copy.surfexScroll}</p>
            <div className="showroom-actions">
              <Link className="showroom-button showroom-button-white" href={localePath(locale, `/product/${slug}`)}>
                {copy.viewSurfex}<Icon name="arrowRight" />
              </Link>
              <Link className="showroom-text-link" href={`${localePath(locale, "/shop")}?category=housekeeping`}>
                {copy.surfaceCare}
              </Link>
            </div>
          </div>
          <figure>
            {mobile ? (
              <SurfexPlayer clip={demonstration} locale={locale} poster={nearby ? showroomAsset("surfex-poster") : undefined} />
            ) : (
              <video ref={video} preload={nearby && scrub ? "auto" : "none"} poster={nearby ? showroomAsset("surfex-poster") : undefined}
                src={demonstration.src} muted playsInline controls={!scrub} aria-label={copy.surfexVideo} />
            )}
            {name && packSize ? <figcaption>{name} <span>· {packSize}</span></figcaption> : null}
          </figure>
          {product && (
            <div className="surfex-buy">
              <Link href={localePath(locale, `/product/${slug}`)} prefetch={false}>
                {product.image && <Image src={product.image.src} width={44} height={56} alt="" />}
                <span>{name}<small>{packSize}</small></span>
              </Link>
              <div>
                <Price amount={product.price} />
                <AddToCartControl product={displayProduct(product)} />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
