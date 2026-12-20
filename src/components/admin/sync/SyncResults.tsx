"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import { whenExactly } from "@/lib/admin/format";
import { syncHistoryAction, type HistoryEntry, type SyncActionResult } from "@/lib/sheets/actions";
import { Collapse } from "../motion/Collapse";
import { Segment } from "../kit/Segment";
import { getDictionary } from "@/lib/i18n";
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
  const language = getDictionary(sw ? "sw" : "en").language;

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
      <div className={styles.controls}>
        <button type="button" disabled={pending} aria-expanded={!!history}
          onClick={() => history ? setHistory(undefined) : load(0)}>
          {pending ? sw ? "Inapakia…" : "Loading…"
            : history ? sw ? "Funga historia" : "Close history"
            : sw ? "Historia ya ukaguzi na usawazishaji" : "Check and sync history"}
        </button>
        <Segment label={language.switchLabel} value={sw ? "sw" : "en"} onChange={value => setSw(value === "sw")}
          items={[
            { value: "en", label: <span lang="en">{getDictionary("en").language.nativeName}</span> },
            { value: "sw", label: <span lang="sw">{getDictionary("sw").language.nativeName}</span> },
          ]}/>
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
