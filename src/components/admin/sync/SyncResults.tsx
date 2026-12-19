"use client";

import { useState, useTransition } from "react";
import { whenExactly } from "@/lib/admin/format";
import { syncHistoryAction, type HistoryEntry, type SyncActionResult } from "@/lib/sheets/actions";
import { BreakdownPanel } from "./BreakdownPanel";
import styles from "./breakdown.module.css";

export function SyncResults({ result, sw, setSw }: {
  result: SyncActionResult | null; sw: boolean; setSw: (value: boolean) => void;
}) {
  const [history, setHistory] = useState<{ entry: HistoryEntry | null; total: number; index: number }>();
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();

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
        <button type="button" lang="en" aria-pressed={!sw} onClick={() => setSw(false)}>English</button>
        <button type="button" lang="sw" aria-pressed={sw} onClick={() => setSw(true)}>Kiswahili</button>
      </div>
      {error && <p role="alert" className={styles.history}>{sw ? "Historia haikupatikana. Jaribu tena." : "History could not be loaded. Try again."}</p>}
      {history && (
        <div className={styles.history} aria-busy={pending}>
          {history.entry ? <>
            <div className={styles.controls}>
              <button type="button" disabled={pending || !history.index} onClick={() => load(history.index - 1)}>{sw ? "Mpya zaidi" : "Newer"}</button>
              <span aria-live="polite">{history.index + 1} / {history.total} · {whenExactly(history.entry.at)}</span>
              <button type="button" disabled={pending || history.index + 1 >= history.total} onClick={() => load(history.index + 1)}>{sw ? "Za zamani" : "Older"}</button>
            </div>
            <BreakdownPanel key={history.entry.id} data={history.entry.breakdown} sw={sw} failed={history.entry.failed}/>
          </> : <p>{sw ? "Bado hakuna maelezo yaliyohifadhiwa." : "No saved breakdowns yet."}</p>}
        </div>
      )}
      {result?.breakdown && <BreakdownPanel data={result.breakdown} sw={sw} failed={!result.ok}/>}
    </div>
  );
}
