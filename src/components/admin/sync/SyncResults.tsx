"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import { whenExactly } from "@/lib/admin/format";
import { syncHistoryAction, type HistoryEntry, type SyncActionResult } from "@/lib/sheets/actions";
import { Collapse } from "../motion/Collapse";
import { GlideIndicator } from "../motion/GlideIndicator";
import { ADMIN_DURATION_MS } from "../motion/tokens";
import "../settings/settings-motion.css";
import { BreakdownPanel } from "./BreakdownPanel";
import styles from "./breakdown.module.css";

/**
 * Opens with Collapse on the frame after it mounts. SyncResults is re-keyed for
 * every run, so a result that is present on mount would otherwise appear at full
 * height in one frame.
 */
function OpensIn({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return <Collapse open={open}>{children}</Collapse>;
}

export function SyncResults({ result, sw, setSw }: {
  result: SyncActionResult | null; sw: boolean; setSw: (value: boolean) => void;
}) {
  const [history, setHistory] = useState<{ entry: HistoryEntry | null; total: number; index: number }>();
  // What the history panel last showed, kept while it folds closed.
  const [shownHistory, setShownHistory] = useState(history);
  if (history && history !== shownHistory) setShownHistory(history);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  // True only while the language pill travels (see settings-motion.css).
  const [gliding, setGliding] = useState(false);
  useEffect(() => {
    if (!gliding) return;
    // Fallback in case the transition is interrupted and never reports its end.
    const timer = window.setTimeout(() => setGliding(false), ADMIN_DURATION_MS.slow + 120);
    return () => window.clearTimeout(timer);
  }, [gliding]);
  function language(next: boolean) {
    if (next === sw) return;
    // Less motion: no travel, the pressed colour simply switches.
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setGliding(true);
    setSw(next);
  }

  function load(index: number) {
    setError(false);
    start(async () => {
      try {
        const page = await syncHistoryAction(index);
        setHistory({ ...page, index });
      } catch {
        setHistory(undefined);
        setError(true);
      }
    });
  }

  return (
    <div lang={sw ? "sw" : "en"}>
      {/* The pressed language's highlight is one pill that glides between the two buttons. */}
      <div className={`${styles.controls} g2-glide-group`} data-gliding={gliding || undefined}
        onTransitionEnd={event => {
          if ((event.target as HTMLElement).classList.contains("admin-glide") && event.propertyName === "transform") setGliding(false);
        }}>
        <GlideIndicator active={sw ? "sw" : "en"} selector='button[aria-pressed="true"]'/>
        <button type="button" disabled={pending} aria-expanded={!!history}
          onClick={() => history ? setHistory(undefined) : load(0)}>
          {pending ? sw ? "Inapakia…" : "Loading…"
            : history ? sw ? "Funga historia" : "Close history"
            : sw ? "Historia ya ukaguzi na usawazishaji" : "Check and sync history"}
        </button>
        <button type="button" lang="en" aria-pressed={!sw} onClick={() => language(false)}>English</button>
        <button type="button" lang="sw" aria-pressed={sw} onClick={() => language(true)}>Kiswahili</button>
      </div>
      {error && <p role="alert" className={styles.history}>{sw ? "Historia haikupatikana. Jaribu tena." : "History could not be loaded. Try again."}</p>}
      <Collapse open={!!history}>
        {shownHistory && (
          <div className={styles.history} aria-busy={pending}>
            {shownHistory.entry ? <>
              <div className={styles.controls}>
                <button type="button" disabled={pending || !shownHistory.index} onClick={() => load(shownHistory.index - 1)}>{sw ? "Mpya zaidi" : "Newer"}</button>
                <span aria-live="polite">{shownHistory.index + 1} / {shownHistory.total} · {whenExactly(shownHistory.entry.at)}</span>
                <button type="button" disabled={pending || shownHistory.index + 1 >= shownHistory.total} onClick={() => load(shownHistory.index + 1)}>{sw ? "Za zamani" : "Older"}</button>
              </div>
              <BreakdownPanel key={shownHistory.entry.id} data={shownHistory.entry.breakdown} sw={sw} failed={shownHistory.entry.failed}/>
            </> : <p>{sw ? "Bado hakuna maelezo yaliyohifadhiwa." : "No saved breakdowns yet."}</p>}
          </div>
        )}
      </Collapse>
      {result?.breakdown && <OpensIn><BreakdownPanel data={result.breakdown} sw={sw} failed={!result.ok}/></OpensIn>}
    </div>
  );
}
