"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { afterFontsReady } from "@/components/ui/afterFontsReady";
import { fill } from "@/lib/i18n";
import { useToolbarCopy } from "./useAdminList";
import styles from "./Paging.module.css";

type Column<Row> = { id:string; title:string; total:number; rows:Row[] };

export function Board<Row>({columns, getKey, children, more, pending, label}: {
  columns:Column<Row>[]; getKey:(row:Row)=>string; children:(row:Row)=>ReactNode;
  more:(id:string)=>void; pending:boolean; label:string;
}) {
  const t = useToolbarCopy().adminToolbar;
  const track = useRef<HTMLDivElement>(null);
  const id = useId();
  const [index, setIndex] = useState(0);

  function go(i:number) {
    const node = track.current!;
    const target = node.children[i] as HTMLElement;
    node.scrollTo({left:target.offsetLeft - (node.firstElementChild as HTMLElement).offsetLeft,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
  }
  useLayoutEffect(() => {
    const node = track.current!;
    const position = new URL(location.href).searchParams.get("lane");
    const selected = Array.from(node.children).find(el => el.getAttribute("data-column") === position);
    if (selected instanceof HTMLElement) node.scrollLeft = selected.offsetLeft - (node.firstElementChild as HTMLElement).offsetLeft;
    function sync() {
      const first = node.children[0] as HTMLElement;
      if (!first || !node.clientWidth || node.closest("[inert]")) return;
      const step = ((node.children[1] as HTMLElement | undefined)?.offsetLeft ?? node.clientWidth) - first.offsetLeft;
      const i = Math.round(node.scrollLeft / step) || 0;
      setIndex(i);
      const url = new URL(location.href);
      if (i) url.searchParams.set("lane", node.children[i].getAttribute("data-column")!);
      else url.searchParams.delete("lane");
      if (url.href !== location.href) history.replaceState(null, "", url);
    }
    node.addEventListener("scroll", sync, { passive:true });
    if (selected) sync();
    const stop = afterFontsReady(sync);
    return () => {
      stop();
      node.removeEventListener("scroll", sync);
    };
  }, []);
  return <div className={styles.board}>
    <div className={styles.indicator}>
      <span aria-live="polite">{fill(t.column,{index:index+1,total:columns.length})}</span>
      {columns.map((column,i) => <button type="button" key={column.id} aria-label={column.title}
        aria-controls={id+i} aria-current={i===index} onClick={() => go(i)}><span/></button>)}
    </div>
    <div ref={track} className={styles.track} role="region" aria-label={label} tabIndex={0}
      style={{gridTemplateColumns:"repeat("+columns.length+",minmax(var(--lane),1fr))"}}>
      {columns.map(({id:key,title,rows,total},i) => <section key={key} data-column={key} id={id+i}
        aria-labelledby={id+"title"+i} className={styles.column}>
        <h3 id={id+"title"+i}>{title} <span>{total}</span></h3>
        <AnimatedList as="ul" navigation resetKey={String(rows.length)}>
          {rows.map(row => <li key={getKey(row)}>{children(row)}</li>)}
        </AnimatedList>
        <div role="status">
          {rows.length < total && <button className={styles.more} type="button" aria-disabled={pending}
            onClick={() => more(key)}>{fill(t.more,{n:total-rows.length})}</button>}
        </div>
      </section>)}
    </div>
  </div>;
}
