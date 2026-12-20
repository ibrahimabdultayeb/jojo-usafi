// Adapted from React Bits Status Mark by David Haz (https://reactbits.dev/micro/status-mark).
// See THIRD_PARTY_NOTICES.md. Kept: the 24-unit geometry, the idle dash ratio,
// the tick and cross paths drawn on, and the settle pop. Changed for the admin:
// states are CSS (kit.css) instead of a per-frame motion loop, so a list of
// chips costs nothing while idle; the glyph is always decorative (aria-hidden)
// and the chip's text carries the meaning.
import type { CSSProperties, ReactNode } from "react";
import { arcFor, TONE_GLYPH, type StatusGlyph, type StatusTone } from "./status";
import "./kit.css";

export type { StatusGlyph, StatusTone };

const CHECK = "M7.5 12.25 10.5 15.25 16.75 8.75";
const CROSS = "M8.5 8.5 15.5 15.5M15.5 8.5 8.5 15.5";

export function StatusMark({ glyph, progress, size = 16, className = "" }: {
  glyph: StatusGlyph;
  /** For "arc": 0–1 draws that share of the ring; leave out to spin (working, unknown length). */
  progress?: number;
  size?: number;
  className?: string;
}) {
  const { arc, spin } = arcFor(glyph, progress);
  return <svg className={`kit-mark ${className}`} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false"
    data-state={glyph} data-spin={spin || undefined} style={{ "--kit-arc": arc } as CSSProperties}>
    <circle className="kit-mark__base" cx="12" cy="12" r="9"/>
    <circle className="kit-mark__ring" cx="12" cy="12" r="9" strokeWidth="2" pathLength={100}/>
    <path className="kit-mark__tick" d={CHECK} strokeWidth="2" pathLength={1}/>
    <path className="kit-mark__cross" d={CROSS} strokeWidth="2" pathLength={1}/>
  </svg>;
}

/** A status pill: glyph + words. Tone sets colour; the text must say the status on its own. */
export function StatusChip({ tone = "neutral", glyph, progress, children, className = "" }: {
  tone?: StatusTone;
  glyph?: StatusGlyph;
  progress?: number;
  children: ReactNode;
  className?: string;
}) {
  return <span className={`kit-chip ${className}`} data-tone={tone}>
    <StatusMark glyph={glyph ?? TONE_GLYPH[tone]} progress={progress}/>
    <span>{children}</span>
  </span>;
}
