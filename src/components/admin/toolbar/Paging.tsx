"use client";
import { AnimatePresence, usePresence } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { afterFontsReady } from "@/components/ui/afterFontsReady";
import { fill } from "@/lib/i18n";
import { AdminIcon } from "../kit/AdminIcon";
import { pageLinks, pageRange, showBottomPager, type PageResult } from "./model";
import { type AdminList, useToolbarCopy } from "./useAdminList";
import styles from "./Paging.module.css";

type PageData = {
  key: string;
  per: AdminList["per"];
  view: AdminList["view"];
  result: PageResult<unknown>;
};

export type PagedResultsProps = {
  list: AdminList;
  data: PageData | undefined;
  pending: boolean;
  toolbar: ReactNode;
  boardSummary?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
};

// Keep the footer in the same measured, fading layer as its rows. Only the
// rows decide whether a short page overflows, so the footer cannot toggle itself.
function PagedRows({ count, children, footer }: { count: number; children: ReactNode; footer: ReactNode }) {
  const rows = useRef<HTMLDivElement>(null);
  const [tall, setTall] = useState(false);
  useLayoutEffect(() => {
    if (!count || count > 10) return;
    const node = rows.current!;
    const measure = () => setTall(node.getBoundingClientRect().height > window.innerHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [count]);
  return <>
    <div ref={rows} data-page-rows="">{children}</div>
    {showBottomPager(count, tall) && <div className={styles.footer}>{footer}</div>}
  </>;
}

export function PagedResults({ list, data, pending, toolbar, boardSummary, error, children }: PagedResultsProps) {
  const t = useToolbarCopy().adminToolbar;
  const card = useRef<HTMLDivElement>(null);
  const returnTo = useRef<string | null>(null);
  const page = data?.view === "list" ? data.result : null;

  function go(n: number, position: "top" | "bottom") {
    list.change({ page: String(n) });
    returnTo.current = position === "bottom" ? new URLSearchParams(location.search).toString() : null;
  }

  // A short last page can clamp the document scroll offset before the
  // browser even starts scrolling. Preserve its scroll range, out of flow.
  useLayoutEffect(() => {
    if (returnTo.current !== list.resetKey) {
      returnTo.current = null;
      return;
    }
    const node = card.current!;
    const distance = Math.ceil(window.innerHeight - node.getBoundingClientRect().top);
    node.dataset.pageReturn = "";
    node.style.setProperty("--page-travel", distance + "px");
    return () => { node.style.removeProperty("--page-travel"); };
  }, [list.resetKey]);

  // Only a committed response changes page. Keep the landing space on a
  // short page until the next response too, including during a top request.
  useLayoutEffect(() => {
    const node = card.current!;
    const fromBottom = returnTo.current !== null;
    returnTo.current = null;
    if (!fromBottom || !page || error) {
      delete node.dataset.pageReturn;
      node.style.removeProperty("--page-travel");
      return;
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const release = () => { node.style.removeProperty("--page-travel"); };
    node.focus({ preventScroll: true });
    node.scrollIntoView({ block: "start", behavior: reduced ? "instant" : "smooth" });
    if (reduced) { release(); return; }
    window.addEventListener("scrollend", release, { once: true });
    const fallback = window.setTimeout(release, 2000);
    return () => {
      window.removeEventListener("scrollend", release);
      window.clearTimeout(fallback);
    };
  }, [page, error]);

  function pager(position: "top" | "bottom") {
    return data && page && <NumberedPager list={{...list, per:data.per}} total={page.total} page={page.page}
      position={position} onPage={go}/>;
  }

  return <div className={"admin-card " + styles.results} ref={card} tabIndex={-1} role="region" aria-label={t.results}>
    <div className={styles.controls}>
      {toolbar}
      <div data-page-bar="" aria-busy={pending}>
        {page ? pager("top") : <div className={styles.total} role="status">{boardSummary}</div>}
      </div>
    </div>
    <div aria-busy={pending} data-results="">
      {error || (data && <PageTransition identity={data.key}>
        {page ? <PagedRows count={page.rows.length} footer={pager("bottom")}>{children}</PagedRows> : children}
      </PageTransition>)}
    </div>
  </div>;
}

export function NumberedPager({ list, total, page, position = "top", onPage }: {
  list: AdminList; total: number; page: number; position?: "top" | "bottom";
  onPage?: (page: number, position: "top" | "bottom") => void;
}) {
  const t = useToolbarCopy().adminToolbar;
  const { from, to, pages } = pageRange(total,page,list.per);
  function jump(n: number) {
    if (n === page || n < 1 || n > pages) return;
    if (onPage) onPage(n, position);
    else list.change({page:String(n)});
  }
  function links(compact: boolean) {
    return <div className={compact ? styles.compact : styles.wide}>
      {pageLinks(page,pages,compact).map((n,i) => n === null
        ? <span aria-hidden key={"gap"+i}>…</span>
        : <button key={n} type="button" onClick={() => jump(n)}
          aria-label={t.page + " " + n} aria-current={n===page ? "page" : undefined}>{n}</button>)}
    </div>;
  }
  return <nav className={styles.pager} aria-label={position === "top" ? t.pagesTop : t.pagesBottom} data-pager={position}>
    <span role={position === "top" ? "status" : undefined} aria-atomic="true">{fill(t.showing,{from,to,total})}</span>
    <div className={styles.links}>
      <button type="button" aria-label={t.prev} aria-disabled={page<=1} onClick={() => jump(page-1)}>
        <AdminIcon name="chevronLeft" size={16}/><span>{t.prev}</span>
      </button>
      {links(false)}{links(true)}
      <button type="button" aria-label={t.next} aria-disabled={page>=pages} onClick={() => jump(page+1)}>
        <span>{t.next}</span><AdminIcon name="chevronRight" size={16}/>
      </button>
    </div>
  </nav>;
}

// Run both Web Animations in the same layout phase. A slow render must
// never consume the exit before the incoming page has started painting.
function Layer({children}: {children:ReactNode}) {
  const [present, remove] = usePresence();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fade = ref.current!.animate([{opacity:present ? 0 : 1},{opacity:present ? 1 : 0}],
      { duration:reduced ? 100 : 180, fill:"both" });
    if (!present) fade.onfinish = () => remove?.();
    return () => fade.cancel();
  }, [present,remove]);
  return <div ref={ref} inert={!present} data-active={present}>{children}</div>;
}

// A separate height animation leaves the toolbar, nav and text unscaled.
export function PageTransition({children, identity}: {children:ReactNode; identity:string}) {

  const container = useRef<HTMLDivElement>(null);
  const height = useRef<number>(0);
  const animation = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const node = container.current!;
    const current = node.querySelector<HTMLElement>('[data-active=true]')!;
    function measure() {
      const next = current.getBoundingClientRect().height;
      const from = animation.current?.playState === "running" ? node.getBoundingClientRect().height : height.current;
      if (from && next !== height.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        animation.current?.cancel();
        animation.current = node.animate([{height:from+"px"},{height:next+"px"}],{duration:200,easing:"ease-out"});
      }
      height.current = next;
    }
    measure();
    const stop = afterFontsReady(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(current);
    return () => { stop(); observer.disconnect(); };
  }, [identity]);
  return <div ref={container} className={styles.frame} data-page-frame="">
    <AnimatePresence>
      <Layer key={identity}>{children}</Layer>
    </AnimatePresence>
  </div>;
}
