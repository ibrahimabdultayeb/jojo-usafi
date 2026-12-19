"use client";

import Link from "@/components/ui/LoadingLink";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useShowroomMotion } from "@/components/layout/ShowroomMotion";
import { Icon } from "@/components/ui/Icon";
import { localePath, type Locale } from "@/lib/i18n";
import { ShowroomLabel, showroomAsset } from "./Showroom";
import { showroomCopy } from "./showroom-copy";

/** Page scroll (in viewport heights) that plays the clip, then the extra hold with the text on screen. */
const SCRUB_VH = 0.85;
const HOLD_VH = 0.55;

/**
 * "See Surfex in action."
 *
 * Wide screens, normal motion: the section is pinned. Scrolling plays the clip
 * (the "swipe"); when it reaches the end the centred text fades in over the
 * dimmed video and the section stays pinned for a hold before the page moves on.
 *
 * Click, tap, Enter or Space on the video (or the Expand button) makes it fill
 * the whole section and play normally with native controls; Escape or the Close
 * button puts it back. Narrow, short or reduced-motion screens never pin or
 * scrub: the clip is an ordinary video with controls and the text is always shown.
 */
export function SurfexStory({ locale, slug, name, packSize }: { locale: Locale; slug: string; name?: string; packSize?: string }) {
  const copy = showroomCopy(locale);
  const { reduced } = useShowroomMotion();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [nearby, setNearby] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [finished, setFinished] = useState(false);

  const scrub = !reduced;
  // Text rules: always visible when not pinned (nothing to wait for); otherwise only at the end.
  const showText = !scrub || finished;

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

  const collapse = useCallback(() => {
    if (stage.current) stage.current.style.minHeight = "";
    setExpanded(false);
    video.current?.pause();
  }, []);

  function expand() {
    // The expanded video is taken out of flow to fill the section; hold the section at its current size so it cannot collapse around it.
    if (stage.current) stage.current.style.minHeight = `${stage.current.offsetHeight}px`;
    setExpanded(true);
    setFinished(false);
    const clip = video.current;
    if (clip) {
      if (clip.ended || clip.currentTime >= clip.duration - 0.1) clip.currentTime = 0;
      void clip.play().catch(() => {});
    }
  }

  useEffect(() => {
    if (!expanded) return;
    const onKey = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") collapse(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded, collapse]);

  // Scroll scrubbing: transform-free, only the clip's time changes.
  useEffect(() => {
    const feature = section.current;
    const panel = stage.current;
    const clip = video.current;
    if (!scrub || expanded || !feature || !panel || !clip) return;
    clip.pause();
    let frame = 0;
    function renderFrame() {
      frame = 0;
      if (!feature || !panel || !clip) return;
      const bounds = feature.getBoundingClientRect();
      if (bounds.bottom < 0 || bounds.top > window.innerHeight) return;
      // Distances come from the layout itself (svh-based), not from innerHeight, so a collapsing mobile address bar cannot move the finish line.
      const travel = Math.max(1, feature.offsetHeight - panel.offsetHeight);
      const scrubDistance = travel * (SCRUB_VH / (SCRUB_VH + HOLD_VH));
      const top = parseFloat(window.getComputedStyle(panel).top) || 0;
      const progress = Math.min(1, Math.max(0, (top - bounds.top) / scrubDistance));
      setFinished((current) => (current ? progress > 0.94 : progress >= 0.995));
      if (!Number.isFinite(clip.duration) || clip.seeking) return;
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
  }, [scrub, nearby, expanded]);

  function onVideoKey(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      expand();
    }
  }

  const clickToExpand = scrub && !expanded;

  return (
    <section
      className="showroom-surfex"
      aria-labelledby="showroom-surfex-title"
      ref={section}
      data-scroll-video={scrub || undefined}
      data-expanded={expanded || undefined}
      data-finished={finished || undefined}
      style={scrub ? { height: `calc(100svh - var(--showroom-nav-height) + ${Math.round((SCRUB_VH + HOLD_VH) * 100)}svh)` } : undefined}
    >
      <div className="showroom-surfex-stage" ref={stage}>
        <div className="showroom-surfex-frame">
        <figure
          className="showroom-surfex-media"
          onClick={clickToExpand ? expand : undefined}
          onKeyDown={clickToExpand ? onVideoKey : undefined}
          role={clickToExpand ? "button" : undefined}
          tabIndex={clickToExpand ? 0 : undefined}
          aria-label={clickToExpand ? `${copy.expandVideo}: ${copy.surfexVideo}` : undefined}
        >
          <video ref={video} preload={nearby ? (scrub ? "auto" : "metadata") : "none"} poster={showroomAsset("surfex-poster")}
            src="/showroom/surfex-demo.mp4" muted playsInline controls={!scrub || expanded}
            onEnded={() => setFinished(true)}
            aria-label={clickToExpand ? undefined : copy.surfexVideo} />
          {name && packSize && !expanded ? <figcaption>{name} <span>· {packSize}</span></figcaption> : null}
        </figure>
        <button type="button" className="showroom-surfex-toggle" onClick={expanded ? collapse : expand} aria-pressed={expanded}>
          <Icon name={expanded ? "close" : "arrowUpRight"} />{expanded ? copy.closeVideo : copy.expandVideo}
        </button>
        </div>
        <div className="showroom-surfex-copy" data-visible={showText && !(expanded && !finished) ? "true" : "false"}>
          <ShowroomLabel>{copy.inAction}</ShowroomLabel>
          <h2 id="showroom-surfex-title">{copy.surfexTitle}</h2>
          <p>{copy.surfexBody}</p>
          <div className="showroom-actions">
            <Link className="showroom-button showroom-button-white" href={localePath(locale, `/product/${slug}`)}>
              {copy.viewSurfex}<Icon name="arrowRight" />
            </Link>
            <Link className="showroom-text-link" href={`${localePath(locale, "/shop")}?category=housekeeping`}>
              {copy.surfaceCare}
            </Link>
          </div>
        </div>
        {scrub && !finished && !expanded ? <p className="showroom-surfex-hint">{copy.surfexScroll}</p> : null}
      </div>
    </section>
  );
}
