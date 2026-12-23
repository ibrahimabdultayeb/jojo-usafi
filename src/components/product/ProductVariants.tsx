"use client";

import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useOptimistic, useTransition, type CSSProperties, type ReactNode, type MouseEvent } from "react";
import { glideToProductArea, markVariantSwitch, peekVariantSwitch, takeVariantSwitch, type HeroPic } from "./variant-switch";

type Go = (sku: string, href: string, swipedTo?: HeroPic | null) => void;
const VariantContext = createContext<{ active: string; go: Go }>({ active: "", go: () => {} });

/**
 * Size switching. Links stay real links (open in a new tab, SEO, no-JS) but a plain
 * click navigates inside a transition: the current page stays on screen until the
 * sibling product is ready (no skeleton, no overlay), the selected-size outline moves
 * at once (optimistic), the router's instant scroll-to-top is switched off, and the
 * gentle scroll to the photo starts at the tap. Sibling links are prefetched by next/link.
 * A swipe on the phone photo calls the same `go`, passing the photo it already shows.
 */
export function VariantProvider({ activeSku, children }: { activeSku: string; children: ReactNode }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [active, setActive] = useOptimistic(activeSku);
  const go: Go = (sku, href, swipedTo) => {
    markVariantSwitch(swipedTo);
    // A tapped size: start the gentle scroll to the photo now, while the size loads, so the
    // cross-fade (which waits until the photo is in view) is seen. A swipe is already there.
    if (swipedTo === undefined) glideToProductArea();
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
 * After a size switch, on the new page. The glide normally started at the tap already
 * (`go`); this only starts it if nothing did (it is a no-op while one runs or when the
 * photo is in view). The note is read here and cleared a moment later, so an effect that
 * React runs twice (development's strict mode) still behaves once.
 */
export function VariantScroll() {
  useEffect(() => {
    const note = peekVariantSwitch();
    if (!note) return;
    const clear = window.setTimeout(takeVariantSwitch, 0);
    // A swipe happens on the photo itself, so it is already in view: never move the page.
    if (!note.swiped) glideToProductArea();
    return () => clearTimeout(clear);
  }, []);
  return null;
}
