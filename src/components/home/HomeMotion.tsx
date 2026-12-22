"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { keepOnRotation } from "@/lib/a11y/rotation";
import { needStop, restoreNeed } from "./NeedCarousel";
import { useShowroomMotion } from "@/components/layout/ShowroomMotion";

function keepHomePosition(root: HTMLElement) {
  const rail = root.querySelector<HTMLElement>(".showroom-shelf-rail");
  const sections = [...root.querySelectorAll<HTMLElement>(":scope > section")];
  const footer = document.querySelector("footer");
  if (footer) sections.push(footer);
  let stop: number | null = null;
  return keepOnRotation(() => {
    if (!scrollY) return null;
    const readingLine = innerHeight * 0.36;
    const section = sections.find(node => node.getBoundingClientRect().bottom > readingLine);
    if (!section) return null;
    const rect = section.getBoundingClientRect();
    const fraction = (readingLine - rect.top) / rect.height;
    const card = rail && section.contains(rail)
      ? [...rail.children].find(el => el.getBoundingClientRect().left >= rail.getBoundingClientRect().left - 2)
      : null;
    return { section, fraction, card };
  }, ({ section, fraction, card }) => {
    if (stop !== null) return restoreNeed(section, stop);
    if (card && rail) {
      const first = rail.firstElementChild!;
      const left = card.getBoundingClientRect().left - first.getBoundingClientRect().left;
      rail.scrollTo({ left, behavior: "instant" });
      const top = rail.getBoundingClientRect().top - Math.max(72, (innerHeight - rail.offsetHeight) / 2);
      window.scrollBy({ top, behavior: "instant" });
      return;
    }
    const rect = section.getBoundingClientRect();
    window.scrollBy({ top: rect.top + fraction * rect.height - innerHeight * 0.36, behavior: "instant" });
  }, ({ section }) => {
    stop = section.id === "shop-by-need" ? needStop(section) : null;
  }, rail);
}

/** Progressive enhancement: content is visible before hydration and without JS. */
export function HomeMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const { reduced, systemReduced } = useShowroomMotion();
  useEffect(() => {
    if (root.current) return keepHomePosition(root.current);
  }, []);
  useEffect(() => {
    const list = root.current?.querySelector<HTMLOListElement>(".showroom-order-steps");
    if (!list || reduced || systemReduced) return;
    const steps = Array.from(list.querySelectorAll("li"));
    // The PAINTED track (the 2px bar, horizontal on desktop, vertical on phones), not its taller wrapper.
    const line = list.querySelector<HTMLElement>(".showroom-step-line i") ?? list;
    const VISIBLE_MARGIN = 24;
    const section = list.closest("section") ?? list;
    /*
     * 0% when the progress line's top edge enters the bottom of the viewport,
     * 100% when the section's bottom edge reaches the bottom of the viewport
     * (the blue closing band then starts just below). Measured live, so it holds
     * at any viewport size and when the layout stacks on phones.
     */
    let frame = 0;
    const render = () => {
      frame = 0;
      const height = window.innerHeight;
      const lineTop = line.getBoundingClientRect().top;
      const distance = Math.max(1, section.getBoundingClientRect().bottom - lineTop - VISIBLE_MARGIN);
      const raw = Math.min(1, Math.max(0, (height - VISIBLE_MARGIN - lineTop) / distance));
      // Snap the first and last half-percent so sub-pixel scroll positions cannot show a sliver of fill early or leave the last step unlit.
      const progress = raw > 0.995 ? 1 : raw < 0.005 ? 0 : raw;
      const position = progress * (steps.length - 1);
      steps.forEach((step, index) => {
        step.toggleAttribute("data-upcoming", position < index || progress === 0);
        step.style.setProperty("--fill", String(Math.min(1, Math.max(0, position - index))));
      });
      list.style.setProperty("--order-progress", progress.toFixed(4));
      // Phone stepper: the step whose text is shown. A tap pins a step until scrolling moves on.
      const derived = Math.min(steps.length - 1, Math.floor(position + 1e-6));
      derivedIndex = derived;
      if (pin !== null && pin.base !== derived) pin = null;
      const current = pin ? pin.index : derived;
      steps.forEach((step, index) => step.toggleAttribute("data-current", index === current));
    };
    let pin: { index: number; base: number } | null = null;
    let derivedIndex = 0;
    const onTap = (event: Event) => {
      const item = (event.target as HTMLElement).closest("li");
      const index = item ? steps.indexOf(item) : -1;
      if (index < 0 || !(event.target as HTMLElement).closest(".showroom-step-icon, .showroom-step-line")) return;
      pin = { index, base: derivedIndex };
      steps.forEach((step, i) => step.toggleAttribute("data-current", i === index));
    };
    list.addEventListener("click", onTap);
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(render); };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    render();
    const stop = () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) window.cancelAnimationFrame(frame);
      list.style.removeProperty("--order-progress");
      list.removeEventListener("click", onTap);
    };
    return () => {
      stop();
      steps.forEach((step, index) => {
        step.toggleAttribute("data-current", index === 0);
        step.removeAttribute("data-upcoming");
        step.style.removeProperty("--fill");
      });
    };
  }, [reduced, systemReduced]);
  useEffect(() => {
    if (reduced || !root.current || !("IntersectionObserver" in window)) return;
    const sections = Array.from(root.current.querySelectorAll<HTMLElement>(":scope > section:not(.showroom-hero):not(.showroom-brands) > .showroom-wrap"));
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) {
        (entry.target as HTMLElement).dataset.reveal = "visible";
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -24px 0px", threshold: 0 });
    for (const section of sections) {
      if (section.getBoundingClientRect().top >= window.innerHeight) {
        section.dataset.reveal = "pending";
        observer.observe(section);
      }
    }
    return () => {
      observer.disconnect();
      sections.forEach((section) => delete section.dataset.reveal);
    };
  }, [reduced]);
  return (
    <div ref={root} className="showroom-home" onFocusCapture={event => {
      const link = event.target;
      if (link.matches(".showroom-chips a:focus-visible")) {
        link.scrollIntoView({ block: "nearest", inline: "center", behavior: "instant" });
      }
    }}>
      {children}
    </div>
  );
}
