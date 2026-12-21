"use client";
import { AnimatePresence, usePresence } from "motion/react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { afterFontsReady } from "@/components/ui/afterFontsReady";
import { fill } from "@/lib/i18n";
import { AdminIcon } from "../kit/AdminIcon";
import { pageLinks, pageRange } from "./model";
import { type AdminList, useToolbarCopy } from "./useAdminList";
import styles from "./Paging.module.css";

export function NumberedPager({list, total, page}: { list:AdminList; total:number; page:number }) {
  const t = useToolbarCopy().adminToolbar;
  const { from, to, pages } = pageRange(total,page,list.per);
  function jump(n: number) {
    if (n !== page && n > 0 && n <= pages) list.change({page:String(n)});
  }
  function links(compact: boolean) {
    return <div className={compact ? styles.compact : styles.wide}>
      {pageLinks(page,pages,compact).map((n,i) => n === null
        ? <span aria-hidden key={"gap"+i}>…</span>
        : <button key={n} type="button" onClick={() => jump(n)}
          aria-label={t.page + " " + n} aria-current={n===page ? "page" : undefined}>{n}</button>)}
    </div>;
  }
  return <nav className={styles.pager} aria-label={t.page} data-pager="">
    <span role="status" aria-atomic="true">{fill(t.showing,{from,to,total})}</span>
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
