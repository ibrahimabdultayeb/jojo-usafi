"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { keepOnRotation } from "@/lib/a11y/rotation";
import { needStop, restoreNeed } from "./NeedCarousel";
import { useMobileNavigation } from "@/components/layout/useMobileNavigation";
import { useShowroomMotion } from "@/components/layout/ShowroomMotion";

function keepHomePosition(root: HTMLElement) {
  const rail = root.querySelector<HTMLElement>(".showroom-shelf-rail");
  const sections = [...root.querySelectorAll<HTMLElement>(":scope > section")];
  const footer = document.querySelector("footer");
  if (footer) sections.push(footer);
  const needs = root.querySelector(".need-stage");
  return keepOnRotation(() => {
    if (!scrollY) return null;
    const readingLine = innerHeight * 0.36;
    // Below 1024 the visual order differs from the desktop slide sequence.
    const section = sections.find(node => {
      const { top, bottom } = node.getBoundingClientRect();
      return top <= readingLine && bottom > readingLine;
    });
    if (!section) return null;
    const rect = section.getBoundingClientRect();
    const fraction = (readingLine - rect.top) / rect.height;
    const card = rail && section.contains(rail)
      ? [...rail.children].find(el => el.getBoundingClientRect().left >= rail.getBoundingClientRect().left - 2)
      : null;
    const stop = section.id === "shop-by-need" ? needStop(section) : null;
    return { section, fraction, card, stop };
  }, ({ section, fraction, card, stop }) => {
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
  }, undefined, [rail, needs]);
}

/** Progressive enhancement: content is visible before hydration and without JS. */
export function HomeMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const mobile = useMobileNavigation();
  const { reduced, systemReduced } = useShowroomMotion();

  // The browser restores window.scrollY on Back, but both native rails
  // remount at zero. Keep their offsets on this history entry only.
  function rememberRails() {
    if (!mobile || !root.current) return;
    const shelf = root.current.querySelector(".showroom-shelf-rail")?.scrollLeft;
    const needs = root.current.querySelector(".need-stage")?.scrollLeft;
    history.replaceState({ ...history.state, homeRails: { shelf, needs } }, "");
  }

  useEffect(() => {
    const saved = history.state?.homeRails;
    if (!mobile || !saved || !root.current) return;
    const home = root.current;
    const frame = requestAnimationFrame(() => {
      home.querySelector(".showroom-shelf-rail")?.scrollTo({ left: saved.shelf, behavior: "instant" });
      home.querySelector(".need-stage")?.scrollTo({ left: saved.needs, behavior: "instant" });
      history.replaceState({ ...history.state, homeRails: undefined }, "");
    });
    return () => cancelAnimationFrame(frame);
  }, [mobile]);

  useEffect(() => {
    if (root.current) return keepHomePosition(root.current);
  }, []);
  useEffect(() => {
    const home = root.current;
    if (!home || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.setAttribute("data-in-view", "");
        observer.unobserve(target);
      }
    });
    home.querySelectorAll("[data-family], .need-slide, .showroom-brands, .surfex-buy")
      .forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const list = root.current?.querySelector<HTMLOListElement>(".showroom-order-steps");
    if (mobile || !list || reduced || systemReduced) return;
    const steps = Array.from(list.querySelectorAll("li"));
    const line = list.querySelector<HTMLElement>(".showroom-step-line i") ?? list;
    const VISIBLE_MARGIN = 24;
    const section = list.closest("section") ?? list;
    /*
     * 0% when the progress line's top edge enters the bottom of the viewport,
     * 100% when the section's bottom edge reaches the bottom of the viewport
     * (the blue closing band then starts just below). Measured live, so it holds
     * at any viewport size.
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
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(render); };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    render();
    const stop = () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) window.cancelAnimationFrame(frame);
      list.style.removeProperty("--order-progress");
    };
    return () => {
      stop();
      steps.forEach(step => {
        step.removeAttribute("data-upcoming");
        step.style.removeProperty("--fill");
      });
    };
  }, [mobile, reduced, systemReduced]);
  useEffect(() => {
    if (mobile || reduced || !root.current || !("IntersectionObserver" in window)) return;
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
  }, [mobile, reduced]);
  return (
    <div ref={root} className="showroom-home" onClickCapture={event => {
      if (event.target instanceof Element && event.target.closest(".showroom-shelf a, .need-slide a")) rememberRails();
    }}>
      {children}
    </div>
  );
}
