"use client";

import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useOptimistic, useTransition, type CSSProperties, type ReactNode, type MouseEvent } from "react";
import { markVariantSwitch, peekVariantSwitch, takeVariantSwitch, type HeroPic } from "./variant-switch";

type Go = (sku: string, href: string, swipedTo?: HeroPic | null) => void;
const VariantContext = createContext<{ active: string; go: Go }>({ active: "", go: () => {} });

/**
 * Size switching. Links stay real links (open in a new tab, SEO, no-JS) but a plain
 * click navigates inside a transition: the current page stays on screen until the
 * sibling product is ready (no skeleton, no overlay), the selected-size outline moves
 * at once (optimistic), the router's instant scroll-to-top is switched off, and
 * `VariantScroll` glides up on the new page. Sibling links are prefetched by next/link.
 * A swipe on the phone photo calls the same `go`, passing the photo it already shows.
 */
export function VariantProvider({ activeSku, children }: { activeSku: string; children: ReactNode }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [active, setActive] = useOptimistic(activeSku);
  const go: Go = (sku, href, swipedTo) => {
    markVariantSwitch(swipedTo);
    start(() => { setActive(sku); router.push(href, { scroll: false }); });
  };
  return <VariantContext.Provider value={{ active, go }}>{children}</VariantContext.Provider>;
}

/** The size the page is on, or the one being switched to (optimistic), and the switcher. */
export const useVariant = () => useContext(VariantContext);

export function VariantLink({ sku, href, className, activeClassName, inactiveClassName, style, children, ...rest }: {
  sku: string; href: string; className: string; activeClassName: string; inactiveClassName: string; style?: CSSProperties; children: ReactNode; "aria-label"?: string;
}) {
  const { active, go } = useContext(VariantContext);
  const current = active === sku;
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (current) return;
    go(sku, href);
  }
  return (
    <NextLink href={href} scroll={false} onClick={onClick} aria-current={current ? "true" : undefined} style={style}
      className={`${className} ${current ? activeClassName : inactiveClassName}`} {...rest}>
      {children}
    </NextLink>
  );
}

/**
 * After a size switch: if the top of the product area has scrolled out of view, glide back up to it.
 * The note is read here and cleared a moment later, so an effect that React runs twice
 * (development's strict mode) still glides once instead of cancelling itself.
 */
export function VariantScroll() {
  useEffect(() => {
    const note = peekVariantSwitch();
    if (!note) return;
    const clear = window.setTimeout(takeVariantSwitch, 0);
    // A swipe happens on the photo itself, so it is already in view: never move the page.
    if (note.swiped) return () => clearTimeout(clear);
    const area = document.querySelector<HTMLElement>("[data-pdp=area]");
    if (!area) return () => clearTimeout(clear);
    const header = document.querySelector<HTMLElement>("header");
    const offset = (header ? header.getBoundingClientRect().height : 80) + 12;
    const top = area.getBoundingClientRect().top + window.scrollY - offset;
    if (window.scrollY <= top + 4) return () => clearTimeout(clear);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-showroom-reduced");
    const target = Math.max(0, top);
    if (reduced) { window.scrollTo({ top: target, behavior: "auto" }); return () => clearTimeout(clear); }
    // Our own eased glide (same speed curve in every browser); any wheel/touch/key press stops it.
    const from = window.scrollY, distance = target - from;
    const duration = Math.min(700, Math.max(380, Math.abs(distance) * 0.45));
    const start = performance.now();
    let frame = 0, live = true;
    const stop = () => { live = false; cancelAnimationFrame(frame); cleanup(); };
    const cleanup = () => ["wheel", "touchstart", "keydown", "mousedown"].forEach(type => window.removeEventListener(type, stop));
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(type => window.addEventListener(type, stop, { passive: true, once: true }));
    const step = (now: number) => {
      if (!live) return;
      const p = Math.min(1, (now - start) / duration);
      const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      window.scrollTo(0, from + distance * eased);
      if (p < 1) frame = requestAnimationFrame(step); else cleanup();
    };
    frame = requestAnimationFrame(step);
    return () => { clearTimeout(clear); live = false; cancelAnimationFrame(frame); cleanup(); };
  }, []);
  return null;
}
