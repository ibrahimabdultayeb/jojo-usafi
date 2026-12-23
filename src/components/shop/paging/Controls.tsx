"use client";

import { useLayoutEffect, useRef, type ReactNode, type MouseEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import GlideSelect from "@/components/ui/GlideSelect";
import { fill, type Dictionary } from "@/lib/i18n";
import { pageLinks, type pageRange } from "@/lib/pagination";
import { perPageOptions, readPerPage, type PerPage } from "@/lib/catalogue/shop-address";
import { bands, choices, type Rows } from "./preferences";
import { easing, fade, reducedMotion } from "./motion";
import styles from "./paging.module.css";

type Copy = Dictionary["shop"]["paging"];
export type Position = ReturnType<typeof pageRange> & { perPage: PerPage };
type Props = { t: Copy; position: Position };

// Only the visible digits animate. The stable live region announces one phrase.
function Roll({ value }: { value: number }) {
  const previous = useRef(value);
  const current = useRef<HTMLSpanElement>(null);
  const outgoing = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = value;
    if (before === value) return;
    const node = current.current!;
    if (reducedMotion()) {
      const animation = fade(node);
      return () => animation.cancel();
    }
    const old = outgoing.current!;
    old.textContent = String(before);
    const sign = Math.sign(value - before);
    const options = { duration: 460, easing };
    const enter = node.animate([{ transform: `translateY(${sign * 100}%)`, opacity: 0 },
      { transform: "none", opacity: 1 }], options);
    const exit = old.animate([{ opacity: 1, transform: "none" },
      { opacity: 0, transform: `translateY(${sign * -100}%)` }], options);
    const width = node.parentElement!.animate([
      { width: String(before).length + "ch" }, { width: String(value).length + "ch" },
    ], options);
    exit.onfinish = () => { old.textContent = ""; };
    return () => { enter.cancel(); exit.cancel(); width.cancel(); old.textContent = ""; };
  }, [value]);
  return <b className={styles.roll}>
    <span ref={current}>{value}</span><span ref={outgoing} aria-hidden="true" />
  </b>;
}

export function Range({ position: { from, to, total }, t }: Props) {
  return <span className={styles.range}>
    <Roll value={from} />–<Roll value={to} /> {t.of} <Roll value={total} />
  </span>;
}

// The active button owns the pill so it's positioned in the initial HTML.
function Track({ active, children, compact }: { active: number; children: ReactNode; compact?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const previous = useRef<number | null>(null);
  useLayoutEffect(() => {
    const pill = track.current!.querySelector<HTMLElement>("[data-pill]")!;
    const left = pill.parentElement!.offsetLeft;
    const before = previous.current;
    previous.current = left;
    if (before === null) return;
    const animation = reducedMotion() ? fade(pill) : pill.animate([
      { transform: `translateX(${before - left}px)` }, { transform: "none" },
    ], { duration: 380, easing });
    return () => animation.cancel();
  }, [active]);
  return <div className={styles.track} ref={track} data-compact={compact}>{children}</div>;
}

function Columns({ n }: { n: number }) {
  const width = (20 - 2 * (n - 1)) / n;
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    {Array.from({ length: n * 2 }, (_, i) =>
      <rect key={i} x={2 + (i % n) * (width + 2)} y={i < n ? 3 : 13} width={width} height="8" rx="1.6" />)}
  </svg>;
}

export function RowPicker({ rows, t, onChange }: {
  rows: Rows; t: Copy; onChange: (rows: Rows) => void;
}) {
  return <div className={styles.density} role="group" aria-label={t.perRow}>
    {bands.map(band => <div key={band} data-band={band}>
      <Track active={rows[band]}>
        {choices[band].map(n => <button type="button" key={n} aria-label={fill(t.rowSize, { n })}
          aria-pressed={rows[band] === n} onClick={() => {
            if (rows[band] !== n) onChange({ ...rows, [band]: n });
          }}>
          {rows[band] === n && <span data-pill="" />}<Columns n={n} />
        </button>)}
      </Track>
    </div>)}
  </div>;
}

export function PageSize({ position, t, onChange }: Props & { onChange: (n: PerPage) => void }) {
  return <GlideSelect size="shop" className={styles.select} value={String(position.perPage)}
    options={perPageOptions.map(n => ({ value: String(n), label: fill(t.pageSize, { n }) }))}
    ariaLabel={t.perPage} onChange={value => {
      const per = readPerPage(value);
      if (per) onChange(per);
    }} />;
}

type PagerProps = Props & {
  compact?: boolean;
  href: (page: number) => string;
  onPage: (url: string, bottom: boolean) => void;
};

export function Pager({ position, t, compact = false, href, onPage }: PagerProps) {
  const { page, pages } = position;
  if (pages < 2) return null;
  function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (!event.currentTarget.hasAttribute("aria-current")) {
      onPage(event.currentTarget.getAttribute("href")!, !compact);
    }
  }
  function step(forward: boolean) {
    const n = page + (forward ? 1 : -1);
    const disabled = n < 1 || n > pages;
    return <a className={styles.step} href={disabled ? undefined : href(n)}
      onClick={disabled ? undefined : follow} role="link" aria-disabled={disabled || undefined}
      aria-label={forward ? t.nextPage : t.previousPage} rel={forward ? "next" : "prev"}>
      {!forward && <Icon name="chevronRight" width="20" height="20" style={{ transform: "rotate(180deg)" }} />}
      {!compact && <span>{forward ? t.next : t.prev}</span>}
      {forward && <Icon name="chevronRight" width="20" height="20" />}
    </a>;
  }
  function numbers(narrow: boolean) {
    return <Track active={page} compact={narrow}>
      {pageLinks(page, pages, narrow).map((n, i) => n === null
        ? <span className={styles.gap} aria-hidden="true" key={"gap" + i}>…</span>
        : <a key={n} href={href(n)} onClick={follow}
          aria-current={page === n ? "page" : undefined} aria-label={t.page + " " + n}>
          {page === n && <span data-pill="" />}{n}
        </a>)}
    </Track>;
  }
  return <nav className={compact ? styles.mini : styles.full}
    aria-label={compact ? t.top : t.bottom} data-pages={pages}>
    {step(false)}
    {compact ? <span className={styles.counter}>
      <span>{t.page} </span><Roll value={page} /> / {pages}
    </span> : <>{numbers(false)}{numbers(true)}</>}
    {step(true)}
    {!compact && <Range position={position} t={t} />}
  </nav>;
}
