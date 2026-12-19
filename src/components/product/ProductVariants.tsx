"use client";

import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useOptimistic, useTransition, type ReactNode, type MouseEvent } from "react";
import { markVariantSwitch, takeVariantSwitch } from "./variant-switch";

const VariantContext = createContext<{ active: string; go: (sku: string, href: string) => void }>({ active: "", go: () => {} });

/**
 * Size switching. Links stay real links (open in a new tab, SEO, no-JS) but a plain
 * click navigates inside a transition: the current page stays on screen until the
 * sibling product is ready (no skeleton, no overlay), the selected-size outline moves
 * at once (optimistic), the router's instant scroll-to-top is switched off, and
 * `VariantScroll` glides up on the new page. Sibling links are prefetched by next/link.
 */
export function VariantProvider({ activeSku, children }: { activeSku: string; children: ReactNode }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [active, setActive] = useOptimistic(activeSku);
  function go(sku: string, href: string) {
    markVariantSwitch();
    start(() => { setActive(sku); router.push(href, { scroll: false }); });
  }
  return <VariantContext.Provider value={{ active, go }}>{children}</VariantContext.Provider>;
}

export function VariantLink({ sku, href, className, activeClassName, inactiveClassName, children, ...rest }: {
  sku: string; href: string; className: string; activeClassName: string; inactiveClassName: string; children: ReactNode; "aria-label"?: string;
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
    <NextLink href={href} scroll={false} onClick={onClick} aria-current={current ? "true" : undefined}
      className={`${className} ${current ? activeClassName : inactiveClassName}`} {...rest}>
      {children}
    </NextLink>
  );
}

/** After a size switch: if the top of the product area has scrolled out of view, glide back up to it. */
export function VariantScroll() {
  useEffect(() => {
    if (!takeVariantSwitch()) return;
    const area = document.querySelector<HTMLElement>("[data-pdp=area]");
    if (!area) return;
    const header = document.querySelector<HTMLElement>("header");
    const offset = (header ? header.getBoundingClientRect().height : 80) + 12;
    const top = area.getBoundingClientRect().top + window.scrollY - offset;
    if (window.scrollY <= top + 4) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-showroom-reduced");
    window.scrollTo({ top: Math.max(0, top), behavior: reduced ? "auto" : "smooth" });
  }, []);
  return null;
}
