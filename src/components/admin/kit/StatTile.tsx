"use client";

// The card shell is adapted from React Bits Spotlight Card by David Haz
// (https://reactbits.dev/components/spotlight-card). See THIRD_PARTY_NOTICES.md.
// Kept: a soft light that follows the pointer and catches the card's edge.
// Changed for the admin: edge only (no fill, grain or ambient loop), listeners on
// the card itself (no window-wide tracking or proximity), one position read when
// the pointer enters, and nothing on touch or with reduced motion.
import { memo, useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Counter } from "./Counter";
import { changeTone, spotPosition, type StatChange } from "./stat";
import "./kit.css";

export type { StatChange };

export interface StatTileProps {
  label: string;
  /** Optional explanation behind an info button; `hintLabel` names that button, e.g. "About Revenue collected". */
  hint?: ReactNode;
  hintLabel?: string;
  /** `null` shows "—" (no data). */
  value: number | null;
  format?: (value: number) => string;
  /** Visible unit before the figure, e.g. "TSh"; also spoken before it. */
  prefix?: string;
  /** Spoken after the figure, e.g. "per cent". */
  srSuffix?: string;
  /** Spoken instead of "—" when there's no value, e.g. "No data yet". */
  emptyLabel?: string;
  change?: StatChange;
  /** Small chart, about 112 × 28 px. Decorative unless it carries its own label. */
  sparkline?: ReactNode;
  /** One short line, e.g. "Previous · 3". */
  footnote?: ReactNode;
  loading?: boolean;
  /** Spoken while loading, e.g. "Loading". */
  loadingLabel?: string;
  className?: string;
}

const ARROWS = {
  up: "M6 9.5V2.5M2.75 5.75 6 2.5l3.25 3.25",
  down: "M6 2.5v7M2.75 6.25 6 9.5l3.25-3.25",
  flat: "M2.5 6h7",
};

export const StatTile = memo(function StatTile({ label, hint, hintLabel, value, format, prefix, srSuffix, emptyLabel, change, sparkline,
  footnote, loading = false, loadingLabel, className = "" }: StatTileProps) {
  const labelId = useId();
  const card = useRef<HTMLElement>(null);
  const rect = useRef<DOMRect | null>(null);
  const frame = useRef(0);
  const hasValue = value !== null && Number.isFinite(value);

  const lit = useRef(false);
  const forget = useRef(() => { rect.current = null; });
  useEffect(() => {
    const drop = forget.current;
    return () => { cancelAnimationFrame(frame.current); removeEventListener("scroll", drop, true); };
  }, []);
  const lightable = (event: PointerEvent) => event.pointerType !== "touch" &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches && matchMedia("(hover: hover)").matches;
  function enter(event: PointerEvent<HTMLElement>) {
    if (!lightable(event)) return;
    lit.current = true;
    event.currentTarget.dataset.lit = "";
    // A scroll moves the card under a resting pointer: re-read once on the next move.
    addEventListener("scroll", forget.current, { capture: true, passive: true });
    place(event);
  }
  function place(event: PointerEvent<HTMLElement>) {
    const el = card.current;
    if (!el || !lit.current) return;
    rect.current ??= el.getBoundingClientRect(); // one layout read per hover (and per scroll)
    const { x, y } = spotPosition(event.clientX, event.clientY, rect.current);
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => { el.style.setProperty("--kit-x", x); el.style.setProperty("--kit-y", y); });
  }
  function leave(event: PointerEvent<HTMLElement>) {
    lit.current = false;
    rect.current = null;
    removeEventListener("scroll", forget.current, true);
    delete event.currentTarget.dataset.lit;
  }

  return <article ref={card} className={`kit-stat kit-spot ${className}`} aria-labelledby={labelId} aria-busy={loading || undefined}
    onPointerEnter={enter} onPointerMove={place} onPointerLeave={leave}>
    <span className="kit-spot__edge" aria-hidden="true"/>
    <div className="kit-stat__head">
      <h3 id={labelId} className="kit-stat__label">{label}</h3>
      {hint && <Hint label={hintLabel ?? label}>{hint}</Hint>}
    </div>
    <div className="kit-stat__value">
      {loading ? <><span className="kit-stat__skeleton kit-stat__skeleton--figure" aria-hidden="true"/>
        {loadingLabel && <span className="kit-sr">{loadingLabel}</span>}</>
        : <>{prefix && hasValue && <span className="kit-stat__unit" aria-hidden="true">{prefix}</span>}
          <Counter className={`kit-figure${hasValue ? "" : " kit-stat__empty"}`} value={hasValue ? value : null} format={format}
            srPrefix={prefix} srSuffix={srSuffix} emptyLabel={emptyLabel}/></>}
    </div>
    <div className="kit-stat__meta">
      {!loading && hasValue && change && <ChangeBadge change={change}/>}
      {!loading && sparkline && <span className="kit-stat__spark">{sparkline}</span>}
    </div>
    <p className="kit-stat__foot">
      {loading ? <span className="kit-stat__skeleton" aria-hidden="true"/> : footnote}
    </p>
  </article>;
});

export function ChangeBadge({ change }: { change: StatChange }) {
  return <span className="kit-change" data-tone={changeTone(change)} data-direction={change.direction}>
    <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ARROWS[change.direction]}/>
    </svg>
    <span aria-hidden={change.srLabel ? true : undefined}>{change.label}</span>
    {change.srLabel && <span className="kit-sr">{change.srLabel}</span>}
  </span>;
}

function Hint({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: Event) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  return <span ref={root} className="kit-hint" onKeyDown={event => { if (event.key === "Escape" && open) { event.stopPropagation(); setOpen(false); } }}>
    <button type="button" className="kit-hint__button" aria-label={label} aria-expanded={open} aria-controls={id}
      onClick={() => setOpen(value => !value)}>
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
        <circle cx="8" cy="8" r="6.25"/><path d="M8 7.25v3.5M8 5.1v.01"/>
      </svg>
    </button>
    <span id={id} role="note" className="kit-hint__bubble" hidden={!open}>{children}</span>
  </span>;
}
