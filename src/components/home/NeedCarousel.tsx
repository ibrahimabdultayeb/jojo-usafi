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

import { Children, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import type { Locale } from "@/lib/i18n";
import { showroomCopy } from "./showroom-copy";
import "./need-carousel.css";

export function NeedCarousel({ children, intro, labels, locale }: {
  children: ReactNode;
  intro: ReactNode;
  labels: string[];
  locale: Locale;
}) {
  const copy = showroomCopy(locale);
  const count = labels.length;
  const [active, setActive] = useState(0);
  const deck = useRef<HTMLDivElement>(null);
  const position = (i: number) => copy.needPosition.replace("{n}", String(i + 1)).replace("{total}", String(count));
  function move(index: number) {
    if (index < 0 || index >= count) return;
    setActive(index);
  }

  return (
    <section className="showroom-needs" id="shop-by-need" aria-labelledby="showroom-needs-title">
      <div className="need-pin">
        <div className="showroom-wrap need-layout">
          <div className="need-intro">{intro}</div>
          <div className="need-deck" ref={deck} onKeyDown={event => {
            if (event.altKey || event.ctrlKey || event.metaKey) return;
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              move(active + (event.key === "ArrowLeft" ? -1 : 1));
            }
          }}>
            <div className="need-stage">
              {Children.map(children, (card, i) => (
                <div className="need-slide" role="group" aria-label={position(i)}
                  inert={i !== active} aria-hidden={i !== active}>
                  {card}
                </div>
              ))}
            </div>
            <div className="need-controls">
              <span aria-live="polite" aria-atomic="true">
                <span className="sr-only">{position(active)} · {labels[active]}</span>
                <span aria-hidden="true">{String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
              </span>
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
