"use client";

import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SectionLoader } from "@/components/ui/Loader";
import type { Locale } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { fitPageSize, shopHref, type PerPage, type ShopQuery } from "@/lib/catalogue/shop-address";
import { bands, laptopQuery, remember, type Preferences } from "./preferences";
import { PageSize, Pager, Range, RowPicker, type Position } from "./Controls";
import { ResultsTransition } from "./ResultsTransition";
import { afterPageUnlock } from "@/lib/a11y/scroll-lock";
import { OfflineAction } from "./layout";
import { useReadingPlace } from "./rotation";
import { shopViewport } from "./viewport";
import styles from "./paging.module.css";

/** After landing, never leave the page title sliced by, or showing through,
 * a sticky bar (the frosted header, and on laptops the category row above it).
 * Show it whole instead, as long as the results row stays on screen. */
function revealTitle(row: HTMLElement) {
  const title = row.closest(".shop-shell")?.querySelector<HTMLElement>(".shop-title");
  if (!title?.offsetHeight) return;
  const start = window.scrollY;
  for (let attempt = 0; attempt < 3; attempt++) {
    const box = title.getBoundingClientRect();
    if (box.bottom <= 0) return; // already scrolled fully off the screen
    let cover = 0;
    for (const bar of shopViewport().bars) {
      const style = getComputedStyle(bar);
      if (bar.dataset.qa === "mobile-dock" || bar.contains(title) || style.visibility === "hidden"
        || (style.position !== "sticky" && style.position !== "fixed")) continue;
      const rect = bar.getBoundingClientRect();
      // A hidden phone header slides back when paging upwards: use its resting place.
      const top = bar.classList.contains("showroom-header") ? parseFloat(style.top) || 0 : rect.top;
      if (rect.height && top + rect.height > box.top + 0.5 && top < box.bottom) cover = Math.max(cover, top + rect.height);
    }
    if (!cover) break;
    window.scrollBy({ top: box.top - cover - 8, behavior: "instant" });
  }
  // Ending between the top and the point where the header sticks would leave a
  // sliver of the strip above it (e.g. the laptop announcement): show the top.
  const header = document.querySelector<HTMLElement>(".showroom-header");
  if (header && header.getBoundingClientRect().top > 0.5 && window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
  const { bottom } = row.getBoundingClientRect();
  if (bottom > Math.min(innerHeight, shopViewport().bottom)) window.scrollTo({ top: start, behavior: "instant" });
}

export function ShopPaging({ locale, position, preferences, children }: {
  locale: Locale;
  position: Position;
  preferences: Preferences;
  children: ReactNode;
}) {
  const t = useLocale(locale).t.shop.paging;
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [savedRows, setRows] = useState(preferences.rows);
  const [pending, start] = useTransition();
  const [defaultPer, setDefaultPer] = useState(preferences.defaultPer);
  const top = useRef<HTMLDivElement>(null);
  const landing = useRef<"top" | "bottom" | null>(null);
  const { page, pages, from, to, total, perPage } = position;
  const offline = useContext(OfflineAction);
  const reading = useReadingPlace(top, from, perPage);
  // Back/forward can restore a server slice from before a density change.
  // Keep its columns compatible until the next request uses the saved choice.
  const rows = useMemo(() => {
    if (perPage !== fitPageSize(perPage, false)) return { ...savedRows, laptop: 5 };
    if (preferences.defaultPer === 24 && savedRows.laptop === 5) return { ...savedRows, laptop: 4 };
    return savedRows;
  }, [perPage, preferences.defaultPer, savedRows]);
  const current = new URLSearchParams(params.toString());
  // An explicit shared size wins over a different device preference, even
  // when that size happens to be the breakpoint default.
  const omitPer = preferences.remembered && preferences.remembered !== defaultPer ? undefined : defaultPer;
  const href = (change: ShopQuery) => shopHref(path, current, position, omitPer, change);
  const filters = new URLSearchParams(current);
  filters.delete("page");
  filters.delete("per");

  // Browsers without viewport hints: CSS reserves the grid while the server
  // corrects a missing/stale width cookie. Never infer laptop from user agent.
  useLayoutEffect(() => {
    const media = matchMedia(laptopQuery);
    function sync() {
      const per = media.matches ? 24 : 12;
      setDefaultPer(per);
      const stored = remember("wide", media.matches ? "1" : "0");
      const size = fitPageSize(preferences.automatic ? per : perPage, media.matches && rows.laptop === 5);
      if (size !== perPage) {
        const query = new URLSearchParams(location.search);
        const index = reading.current?.index ?? Math.max(0, from - 1);
        const target = Math.floor(index / size) + 1;
        if (!stored || query.has("per")) query.set("per", String(size));
        if (target > 1) query.set("page", String(target));
        else query.delete("page");
        const url = path + (query.size ? "?" + query : "");
        if (url === path + location.search) router.refresh();
        else router.replace(url, { scroll: false });
      }
    }
    sync();
    let live = true;
    const resize = () => afterPageUnlock(() => requestAnimationFrame(() => { if (live) sync(); }));
    media.addEventListener("change", resize);
    return () => { live = false; media.removeEventListener("change", resize); };
  }, [path, preferences.automatic, perPage, rows.laptop, router, from, reading]);

  // Landing moves focus to the results row so screen readers announce the
  // new range. Its ring is for keyboard use only: WebKit also draws it when
  // script moves focus after a tap.
  const pointer = useRef(false);
  useEffect(() => {
    const press = () => { pointer.current = true; };
    const key = (event: KeyboardEvent) => { if (!event.metaKey && !event.ctrlKey && !event.altKey) pointer.current = false; };
    window.addEventListener("pointerdown", press, { capture: true, passive: true });
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("keydown", key, true);
    };
  }, []);

  useLayoutEffect(() => {
    if (pending || !landing.current) return;
    const node = top.current!;
    if (landing.current === "bottom" || document.activeElement?.getAttribute("aria-disabled") === "true") {
      node.toggleAttribute("data-pointer", pointer.current);
      node.focus({ preventScroll: true });
    }
    const y = node.getBoundingClientRect().top;
    const ceiling = shopViewport().landing;
    if (landing.current === "bottom" || y < ceiling) {
      // Keep the existing scroll margin and page padding, but never land
      // behind a sticky bar, even after filters wrap onto a second line.
      const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const margin = parseFloat(getComputedStyle(node).scrollMarginTop) || 0;
      window.scrollBy({ top: y - Math.max(ceiling + 12, padding + margin), behavior: "instant" });
    }
    revealTitle(node);
    landing.current = null;
  }, [page, pending]);

  function go(url: string, bottom: boolean) {
    if (!navigator.onLine && offline) return offline(() => go(url, bottom));
    landing.current = bottom ? "bottom" : "top";
    start(() => router.push(url, { scroll: false }));
  }
  function resize(n: PerPage) {
    if (!navigator.onLine && offline) return offline(() => resize(n));
    const saved = remember("per", String(fitPageSize(n, false)));
    const url = shopHref(path, current, position, saved ? defaultPer : undefined, { perPage: n });
    start(() => {
      if (url === path + location.search) router.refresh();
      else router.push(url, { scroll: false });
    });
  }
  function changeRows(next: typeof rows) {
    const size = fitPageSize(perPage, matchMedia(laptopQuery).matches && next.laptop === 5);
    if (size !== perPage && !navigator.onLine && offline) return offline(() => changeRows(next));
    remember("rows", bands.map(band => next[band]).join(""));
    if (size === perPage) return setRows(next);
    // Commit new columns and their server slice together, including on slow connections.
    const url = href({ perPage: size });
    start(() => {
      setRows(next);
      if (url === path + location.search) router.refresh();
      else router.replace(url, { scroll: false });
    });
  }
  const pager = { position, t, pending, href: (n: number) => href({ page: n }), onPage: go };
  const summary = `${from}–${to} ${t.of} ${total}. ${t.page} ${page} ${t.of} ${pages}.`;
  return <section className={styles.results} aria-label={t.results}
    data-default={preferences.automatic || rows.laptop === 5 ? preferences.defaultPer : undefined}>
    <div className={styles.sizing}><SectionLoader label={t.loading} /></div>
    {!!total && <div className={styles.tools} ref={top} tabIndex={-1} role="group" aria-label={summary}
      onBlur={event => event.currentTarget.removeAttribute("data-pointer")}
      onKeyDown={event => event.currentTarget.removeAttribute("data-pointer")}>
      <span role="status" aria-atomic="true">
        <span className="sr-only">{pending ? t.loading : summary}</span>
        <span aria-hidden="true"><Range position={position} t={t} pending={pending} /></span>
      </span>
      <PageSize position={position} t={t} onChange={resize} />
      <RowPicker rows={rows} t={t} onChange={changeRows} />
      <Pager compact {...pager} />
    </div>}
    <div aria-busy={pending}>
      <ResultsTransition rows={rows} page={page} perPage={perPage} filterKey={filters.toString()}>
        {children}
      </ResultsTransition>
    </div>
    <Pager {...pager} />
  </section>;
}
