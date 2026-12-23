"use client";

import { useLayoutEffect, useRef, type ReactNode, type MouseEvent } from "react";
import { InlineLoader } from "@/components/ui/Loader";
import { Icon } from "@/components/ui/Icon";
import GlideSelect from "@/components/ui/GlideSelect";
import { fill, type Dictionary } from "@/lib/i18n";
import { pageLinks, type pageRange } from "@/lib/pagination";
import { pageSizes, readPerPage, type PerPage } from "@/lib/catalogue/shop-address";
import { bands, choices, type Rows } from "./preferences";
import { easing, fade, reducedMotion } from "./motion";
import { shopViewport } from "./viewport";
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
      { width: old.getBoundingClientRect().width + "px" }, { width: node.getBoundingClientRect().width + "px" },
    ], options);
    exit.onfinish = () => { old.textContent = ""; };
    return () => { enter.cancel(); exit.cancel(); width.cancel(); old.textContent = ""; };
  }, [value]);
  return <b className={styles.roll}>
    <span ref={current}>{value}</span><span ref={outgoing} aria-hidden="true" />
  </b>;
}

export function Range({ position: { from, to, total }, t, pending }: Props & { pending: boolean }) {
  return <span className={styles.range} data-pending={pending || undefined} data-digits={String(from).length + String(to).length + String(total).length}>
    <Roll value={from} /><span>–</span><Roll value={to} />
    <span>{t.of}</span>
    <Roll value={total} />
    {pending && <InlineLoader className={styles.progress} />}
  </span>;
}

// The active button owns the pill so it's positioned in the initial HTML.
function Track({ active, children, compact }: { active: number; children: ReactNode; compact?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const previous = useRef<number | null>(null);
  useLayoutEffect(() => {
    const pill = track.current!.querySelector<HTMLElement>("[data-pill]")!;
    // A breakpoint can reveal a different set of links. Keep the next
    // animation's origin current even if this track started out hidden.
    const observer = new ResizeObserver(() => { previous.current = pill.parentElement?.offsetLeft ?? null; });
    observer.observe(track.current!);
    const left = pill.parentElement!.offsetLeft;
    const before = previous.current;
    previous.current = left;
    if (before === null || !pill.offsetWidth) return () => observer.disconnect();
    const animation = reducedMotion() ? fade(pill) : pill.animate([
      { transform: `translateX(${before - left}px)` }, { transform: "none" },
    ], { duration: 380, easing });
    return () => { observer.disconnect(); animation.cancel(); };
  }, [active]);
  return <div className={styles.track} ref={track} data-compact={compact}>{children}</div>;
}

function Columns({ n }: { n: number }) {
  // Identical outside bounds and stroke for the list and all four grid icons.
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <rect x="2" y="3" width="20" height="18" rx="2.5" />
    <path d="M2 12h20" />
    {Array.from({ length: n - 1 }, (_, i) => {
      const x = 2 + (i + 1) * 20 / n;
      return <line key={i} x1={x} x2={x} y1="3" y2="21" />;
    })}
  </svg>;
}

export function RowPicker({ rows, t, onChange }: {
  rows: Rows; t: Copy; onChange: (rows: Rows) => void;
}) {
  function group(band: keyof Rows, narrow = false) {
    const active = narrow ? Math.min(2, rows.phone) : rows[band];
    const key = narrow ? "narrow" : band;
    return <div key={key} data-band={key}>
      <Track active={active}>
        {choices[band].filter(n => !narrow || n <= 2).map(n =>
          <button type="button" key={n} aria-label={fill(t.rowSize, { n })}
            aria-pressed={active === n} onClick={() => {
              if (active !== n) onChange({ ...rows, [band]: n });
            }}>
            {active === n && <span data-pill="" />}<Columns n={n} />
          </button>)}
      </Track>
    </div>;
  }
  return <div className={styles.density} role="group" aria-label={t.perRow}>
    {group("phone", true)}
    {bands.map(band => group(band))}
  </div>;
}

export function PageSize({ position, t, onChange }: Props & { onChange: (n: PerPage) => void }) {
  const wording = (n: number) => fill(t.pageSize, { n });
  return <GlideSelect animateOptions size="shop" menuBounds={shopViewport} className={styles.select} value={String(position.perPage)}
    options={pageSizes(position.perPage).map(n => ({
      value: String(n), textValue: wording(n),
      label: <><span className={styles.short}>{n}</span><span className={styles.wording}>{wording(n)}</span></>,
    }))}
    ariaLabel={t.perPage + ", " + wording(position.perPage)} onChange={value => {
      const per = readPerPage(value);
      if (per) onChange(per);
    }} />;
}

let numberMetrics: CanvasRenderingContext2D | null = null;

// A centred text advance still leaves the ink of e.g. “1” off-centre.
// Measure the font at 10× to avoid integer rounding at the native size.
// SVG keeps a fractional baseline and remains readable without scripting.
function PageNumber({ value }: { value: number }) {
  const ref = useRef<SVGTextElement>(null);
  useLayoutEffect(() => {
    const text = ref.current!;
    const context = numberMetrics ??= document.createElement("canvas").getContext("2d");
    if (!context) return;
    const centre = () => {
      const style = getComputedStyle(text);
      context.font = style.fontWeight + " 160px " + style.fontFamily;
      context.textAlign = "center";
      const ink = context.measureText(String(value));
      text.setAttribute("x", String(22 + (ink.actualBoundingBoxLeft - ink.actualBoundingBoxRight) / 20));
      text.setAttribute("y", String(22 + (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 20));
    };
    centre();
    document.fonts.addEventListener("loadingdone", centre);
    return () => document.fonts.removeEventListener("loadingdone", centre);
  }, [value]);
  return <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
    <text ref={ref} x="22" y="27.75" textAnchor="middle" fill="currentColor"
      fontSize="16" textRendering="geometricPrecision">{value}</text>
  </svg>;
}

// Three numbers plus two gaps leave room for both 44px arrows at 320px.
function phonePages(page: number, pages: number) {
  if (pages <= 4) return pageLinks(page, pages);
  const middle = Math.min(pages - 1, Math.max(2, page));
  return [1, ...(middle > 2 ? [null] : []), middle, ...(middle < pages - 1 ? [null] : []), pages];
}

type PagerProps = Props & {
  compact?: boolean;
  pending: boolean;
  href: (page: number) => string;
  onPage: (url: string, bottom: boolean) => void;
};

export function Pager({ position, t, pending, compact = false, href, onPage }: PagerProps) {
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
      <Icon name="chevronRight" width="20" height="20" style={forward ? undefined : { transform: "rotate(180deg)" }} />
    </a>;
  }
  function numbers(narrow: boolean) {
    const links = narrow ? phonePages(page, pages) : pageLinks(page, pages);
    return <Track active={page} compact={narrow}>
      {links.map((n, i) => n === null
        ? <span className={styles.gap} aria-hidden="true" key={"gap" + i}>…</span>
        : <a key={n} href={href(n)} onClick={follow}
          aria-current={page === n ? "page" : undefined} aria-label={t.page + " " + n}>
          {page === n && <span data-pill="" />}<PageNumber value={n} />
        </a>)}
    </Track>;
  }
  return <nav className={compact ? styles.mini : styles.full}
    aria-label={compact ? t.top : t.bottom} data-pages={pages}>
    {!compact && <Range position={position} t={t} pending={pending} />}
    {step(false)}
    {compact ? <span className={styles.counter}>
      <span>{t.page} </span><Roll value={page} /> / <Roll value={pages} />
    </span> : <>{numbers(false)}{numbers(true)}</>}
    {step(true)}
  </nav>;
}
