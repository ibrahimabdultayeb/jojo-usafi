"use client";

// Tilt adapted from DavidHDev/react-bits, src/ts-default/Components/Carousel/Carousel.tsx
// https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md
/* MIT + Commons Clause License Condition v1.0

Copyright (c) 2026 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, and distribute the Software **as part of an application, website, or product**, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

## Commons Clause Restriction

You may use this Software, including for any commercial purpose, **so long as you do not sell, sublicense, or redistribute the components themselves-whether alone, in a bundle, or as a ported version.**

The same restriction covers the React Bits tools (Background Studio, Texture Lab, Shape Magic, Center Stage, Sound Lab and any tools added later) and the sounds in the sound library. **You may not sell, sublicense, or redistribute the tools or the sounds themselves, or offer the tools or a substantially similar copy of them as a hosted service-whether alone, in a bundle, or as a ported version.**

What you make with the tools is yours to use. You can use exported code, images, videos, and audio files in any personal or commercial application, website, or product, including paid ones. **You may not sell or redistribute the exports on their own, either individually or as the product itself, such as a sound, texture, background, or template pack.**

## No Warranty

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE. */

import { Children, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useShowroomMotion } from "@/components/layout/ShowroomMotion";
import { useMobileNavigation } from "@/components/layout/useMobileNavigation";
import { Icon } from "@/components/ui/Icon";
import type { Locale } from "@/lib/i18n";
import { showroomCopy } from "./showroom-copy";
import "./need-carousel.css";

/** Halfway between two stops the next category becomes current. */
export function needIndex(progress: number, count: number) {
  return Math.round(Math.max(0, Math.min(1, progress)) * Math.max(0, count - 1));
}

function scrollRange(section: HTMLElement) {
  const pin = section.firstElementChild as HTMLElement;
  const distance = section.offsetHeight - pin.offsetHeight;
  if (distance <= 0) return null;
  const top = section.getBoundingClientRect().top - parseFloat(getComputedStyle(pin).top);
  return { top, distance };
}

/** Snapshot geometry while scrolling, before the next breakpoint or React update. */
export function needStop(section: HTMLElement) {
  const stage = section.querySelector<HTMLElement>(".need-stage");
  if (stage && stage.children.length > 1) {
    const step = stride(stage);
    if (step > 0) return Math.round(stage.scrollLeft / step) / (stage.children.length - 1);
    const range = scrollRange(section);
    if (range) return needIndex(-range.top / range.distance, stage.children.length) / (stage.children.length - 1);
  }
  const buttons = Array.from(section.querySelectorAll(".need-bars button"));
  const current = buttons.findIndex(b => b.hasAttribute("aria-current"));
  return current >= 0 && buttons.length > 1 ? current / (buttons.length - 1) : null;
}

export function restoreNeed(section: HTMLElement, stop: number) {
  const stage = section.querySelector<HTMLElement>(".need-stage");
  const mobile = matchMedia("(width < 1024px)").matches;
  if (stage && mobile) {
    const index = needIndex(stop, stage.children.length);
    slideTo(stage, index, "instant");
  }
  const range = mobile ? null : scrollRange(section);
  const top = range ? range.top + range.distance * stop : section.getBoundingClientRect().top - 64;
  window.scrollBy({ top, behavior: "instant" });
}

function stride(stage: HTMLElement) {
  const [first, second] = stage.children;
  return second ? second.getBoundingClientRect().left - first.getBoundingClientRect().left : 0;
}

function slideTo(stage: HTMLElement, index: number, behavior: ScrollBehavior) {
  stage.scrollTo({ left: stride(stage) * index, behavior });
}

export function NeedCarousel({ children, intro, labels, locale }: {
  children: ReactNode;
  intro: ReactNode;
  labels: string[];
  locale: Locale;
}) {
  const copy = showroomCopy(locale);
  const mobile = useMobileNavigation();
  const stage = useRef<HTMLDivElement>(null);
  const count = labels.length;
  const [active, setActive] = useState(0);
  const { reduced } = useShowroomMotion();
  const section = useRef<HTMLElement>(null);
  const deck = useRef<HTMLDivElement>(null);
  const position = (i: number) => copy.needPosition.replace("{n}", String(i + 1)).replace("{total}", String(count));
  useEffect(() => {
    const root = section.current;
    if (!root || mobile || reduced || count < 2) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const range = scrollRange(root);
      if (range) setActive(needIndex(-range.top / range.distance, count));
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(request);
    observer.observe(root);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    request();
    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [count, mobile, reduced]);

  // CSS snap positions follow a resize within mobile. On entering from the
  // desktop deck, align the native rail to the last selected slide.
  useEffect(() => {
    const rail = stage.current;
    if (!mobile || !rail) return;
    const selected = rail.querySelector("[data-active]");
    if (selected) slideTo(rail, [...rail.children].indexOf(selected), "instant");
    const update = () => {
      const step = stride(rail);
      if (step) setActive(Math.min(count - 1, Math.max(0, Math.round(rail.scrollLeft / step))));
    };
    rail.addEventListener("scroll", update, { passive: true });
    return () => rail.removeEventListener("scroll", update);
  }, [mobile, count]);

  function move(index: number) {
    if (index < 0 || index >= count) return;
    if (mobile && stage.current) return slideTo(stage.current, index, reduced ? "instant" : "smooth");
    const range = section.current && scrollRange(section.current);
    if (!range || reduced || count < 2) setActive(index);
    else window.scrollBy({ top: range.top + range.distance * index / (count - 1), behavior: "smooth" });
  }

  return (
    <section className="showroom-needs" ref={section} style={{ "--steps": count - 1 } as CSSProperties}
      data-pin={!mobile && !reduced && count > 1} id="shop-by-need" aria-labelledby={mobile ? "mobile-need-title" : "showroom-needs-title"}>
      <div className="need-pin">
        <div className="need-layout">
          <div className="need-intro">
            <div className="sr-only" aria-hidden={mobile}>{intro}</div>
            <div className="need-title">
              <h2 id="mobile-need-title">{copy.needs}</h2>
              <p>{copy.needsTitle.join(" ")}</p>
            </div>
          </div>
          <span className="sr-only" aria-live="polite" aria-atomic="true">
            {position(active)} · {labels[active]}
          </span>
          <div className="need-deck" ref={deck} onKeyDown={event => {
            if (event.altKey || event.ctrlKey || event.metaKey) return;
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              if ((event.target as HTMLElement).closest(".need-slide")) {
                deck.current?.querySelector<HTMLButtonElement>("[aria-current]")?.focus({ preventScroll: true });
              }
              move(active + (event.key === "ArrowLeft" ? -1 : 1));
            }
          }}>
            <div className="need-stage" ref={stage}>
              {Children.map(children, (card, i) => (
                <div className="need-slide" style={{ "--offset": Math.sign(i - active) } as CSSProperties}
                  role="group" aria-label={position(i)} data-active={i === active ? "" : undefined}
                  inert={!mobile && i !== active} aria-hidden={!mobile && i !== active}>
                  {card}
                </div>
              ))}
            </div>
            <div className="need-controls" hidden={count < 2}>
              {count > 1 && <>
                <div className="need-bars">
                  {labels.map((label, i) => (
                    <button key={label} type="button" aria-label={position(i) + " · " + label}
                      aria-current={i === active ? "true" : undefined} onClick={() => move(i)} />
                  ))}
                </div>
                <button type="button" aria-label={copy.needPrevious} aria-disabled={active === 0}
                  onClick={() => move(active - 1)}><Icon name="arrowLeft" /></button>
                <button type="button" aria-label={copy.needNext} aria-disabled={active === count - 1}
                  onClick={() => move(active + 1)}><Icon name="arrowRight" /></button>
              </>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
