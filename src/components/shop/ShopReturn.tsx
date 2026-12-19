"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";

type Visit = { list: string; product: string; y: number };
let lastVisit: Visit | undefined;
let returning: Visit | undefined;

function currentList() {
  return location.pathname + location.search;
}

/** Record only same-tab product visits, before Next changes the URL or scrolls. */
export function ShopResults({ children }: { children: ReactNode }) {
  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const visit: Visit | undefined = returning ?? history.state?.shopVisit;
    lastVisit = undefined;
    if (returning?.list === currentList()) {
      history.replaceState({ ...history.state, shopVisit: returning }, "");
    }
    returning = undefined;
    if (!visit || visit.list !== currentList() || !Number.isFinite(visit.y)) return;

    // Wait for the actual grid to mount, then run after the router's focus handling.
    const frame = requestAnimationFrame(() => {
      window.scrollTo({ top: visit.y, behavior: "instant" });
      const link = Array.from(grid.current?.querySelectorAll<HTMLAnchorElement>("a.product-card-title-link") ?? [])
        .find(item => item.pathname === visit.product);
      link?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return <div ref={grid} onClickCapture={event => {
    if (event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    const link = event.target instanceof Element && event.target.closest("a");
    if (!(link instanceof HTMLAnchorElement) || !link.pathname.includes("/product/")) return;
    lastVisit = { list: currentList(), product: link.pathname, y: window.scrollY };
    history.replaceState({ ...history.state, shopVisit: lastVisit }, "");
  }}>{children}</div>;
}

/** A direct product visit still gets the ordinary localised Shop link. */
export function ShopReturnLink({ href, ...props }: ComponentProps<typeof NextLink>) {
  const pathname = usePathname();
  const [visit, setVisit] = useState<Visit>();
  useLayoutEffect(() => {
    // Bind the source list to this product entry, so later direct visits do
    // not inherit an old search. Forward navigation can reuse the entry.
    const source: Visit | undefined = lastVisit ?? history.state?.shopSource;
    lastVisit = undefined;
    if (source?.product !== pathname || source.list.split("?")[0] !== href) {
      setVisit(undefined);
      return;
    }
    history.replaceState({ ...history.state, shopSource: source }, "");
    setVisit(source);
  }, [href, pathname]);
  return <NextLink {...props} href={visit?.list ?? href} onNavigate={() => { returning = visit; }} />;
}
