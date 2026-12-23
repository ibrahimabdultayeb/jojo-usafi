"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";

/** Use the server-rendered filters as the signal that results are ready.
 * On Back the URL can change a whole request before the new grid arrives. */
export function useShopPosition(filters: string, page: number, perPage: number, loading: boolean) {
  // Next replaces the history state when a width correction refreshes
  // this same URL. Reattach the entry after the new slice is painted.
  const list = filters + "/" + page + "/" + perPage;
  const offsets = useRef(new Map<number, number>());
  const previous = useRef(filters);
  const destination = useRef<{ list: string; id: number } | undefined>(undefined);
  useLayoutEffect(() => {
    // Next may replace this state while fetching the destination. Preserve
    // its identity without changing the browser's scroll restoration policy.
    function onPop(event: PopStateEvent) {
      destination.current = event.state?.shopEntry;
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useLayoutEffect(() => {
    if (loading) return;
    const entry = destination.current ?? history.state?.shopEntry;
    const id = entry?.list === list ? entry.id : performance.now();
    const saved = offsets.current.get(id);
    const changed = previous.current !== filters;
    const remember = () => {
      if (history.state?.shopEntry?.id === id) offsets.current.set(id, scrollY);
    };
    // Stop native smooth history scrolling immediately. Check once after
    // the brand row and back-to-top control have reached their final sizes.
    let timer = 0;
    const interrupt = () => clearTimeout(timer);
    const frame = requestAnimationFrame(() => {
      destination.current = undefined;
      previous.current = filters;
      history.replaceState({ ...history.state, shopEntry: { list, id } }, "");
      if (saved !== undefined) {
        const restore = () => window.scrollTo({ top: saved, behavior: "instant" });
        restore();
        timer = window.setTimeout(() => {
          if (scrollY !== saved && history.state?.shopEntry?.id === id) restore();
        }, 100);
        window.addEventListener("pointerdown", interrupt, { once: true });
        window.addEventListener("wheel", interrupt, { once: true, passive: true });
        window.addEventListener("keydown", interrupt, { once: true });
      } else if (changed) {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
      remember();
      window.addEventListener("scroll", remember, { passive: true });
    });
    return () => {
      cancelAnimationFrame(frame);
      interrupt();
      window.removeEventListener("pointerdown", interrupt);
      window.removeEventListener("wheel", interrupt);
      window.removeEventListener("keydown", interrupt);
      window.removeEventListener("scroll", remember);
    };
  }, [filters, list, loading]);
}

type Visit = { family?: string; list: string; product: string; y: number };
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
      const link = Array.from(grid.current?.querySelectorAll<HTMLAnchorElement>("[data-family] a[aria-label]:not([aria-hidden])") ?? [])
        .find(item => item.pathname === visit.product ||
          (visit.family && item.closest<HTMLElement>("[data-family]")?.dataset.family === visit.family));
      link?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return <div ref={grid} onClickCapture={event => {
    if (event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    const link = event.target instanceof Element && event.target.closest("a");
    if (!(link instanceof HTMLAnchorElement) || !link.pathname.includes("/product/")) return;
    lastVisit = { family: link.closest<HTMLElement>("[data-family]")?.dataset.family, list: currentList(), product: link.pathname, y: window.scrollY };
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
