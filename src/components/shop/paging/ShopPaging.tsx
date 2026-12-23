"use client";

import { useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { getDictionary, type Locale } from "@/lib/i18n";
import { shopHref, type PerPage, type ShopQuery } from "@/lib/catalogue/shop-address";
import { bands, laptopQuery, remember, type Preferences } from "./preferences";
import { PageSize, Pager, Range, RowPicker, type Position } from "./Controls";
import { ResultsTransition } from "./ResultsTransition";
import styles from "./paging.module.css";

export function ShopPaging({ locale, position, preferences, children, narrowPhoneMax = 3 }: {
  locale: Locale;
  position: Position;
  preferences: Preferences;
  children: ReactNode;
  /** Limit the smallest phones (<360px) without losing the wider saved choice. */
  narrowPhoneMax?: 2 | 3;
}) {
  const t = getDictionary(locale).shop.paging;
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [rows, setRows] = useState(preferences.rows);
  const [pending, start] = useTransition();
  const [defaultPer, setDefaultPer] = useState(preferences.defaultPer);
  const top = useRef<HTMLDivElement>(null);
  const landing = useRef<"top" | "bottom" | null>(null);
  const { page, pages, from, to, total, perPage } = position;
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
      if (preferences.automatic && per !== perPage) {
        if (stored) router.refresh();
        else {
          const query = new URLSearchParams(location.search);
          query.set("per", String(per));
          router.replace(path + "?" + query, { scroll: false });
        }
      }
    }
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [path, preferences.automatic, perPage, router]);

  useLayoutEffect(() => {
    if (pending || !landing.current) return;
    const node = top.current!;
    if (landing.current === "bottom" || document.activeElement?.getAttribute("aria-disabled") === "true") {
      node.focus({ preventScroll: true });
    }
    if (landing.current === "bottom" || node.getBoundingClientRect().top < 0)
      node.scrollIntoView({ block: "start", behavior: "instant" });
    landing.current = null;
  }, [page, pending]);

  function go(url: string, bottom: boolean) {
    landing.current = bottom ? "bottom" : "top";
    start(() => router.push(url, { scroll: false }));
  }
  function resize(n: PerPage) {
    const saved = remember("per", String(n));
    const url = shopHref(path, current, position, saved ? defaultPer : undefined, { perPage: n });
    start(() => {
      if (url === path + location.search) router.refresh();
      else router.push(url, { scroll: false });
    });
  }
  const pager = { position, t, href: (n: number) => href({ page: n }), onPage: go };
  const summary = `${from}–${to} ${t.of} ${total}. ${t.page} ${page} ${t.of} ${pages}.`;
  return <section className={styles.results} aria-label={t.results}
    data-narrow-max={narrowPhoneMax} data-default={preferences.automatic ? perPage : undefined}>
    <p role="status" className={styles.sizing}>{t.loading}</p>
    <div className={styles.tools} ref={top} tabIndex={-1} role="group" aria-label={summary}>
      <span role="status" aria-atomic="true">
        <span className="sr-only">{pending ? t.loading : summary}</span>
        <span aria-hidden="true"><Range position={position} t={t} /></span>
      </span>
      <PageSize position={position} t={t} onChange={resize} />
      <RowPicker narrowPhoneMax={narrowPhoneMax} rows={rows} t={t} onChange={next => {
        remember("rows", bands.map(band => next[band]).join(""));
        setRows(next);
      }} />
      <Pager compact {...pager} />
    </div>
    <div aria-busy={pending} className={styles.body}>
      <ResultsTransition rows={rows} page={page} perPage={perPage} filterKey={filters.toString()}>
        {children}
      </ResultsTransition>
    </div>
    <Pager {...pager} />
  </section>;
}
