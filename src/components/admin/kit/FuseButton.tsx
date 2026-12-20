"use client";

// Adapted from React Bits Fuse Button (David Haz). See THIRD_PARTY_NOTICES.md.
import { useId, useState } from "react";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { useCountdown } from "./useCountdown";
import "./feedback-buttons.css";
import "./fuse.css";

export interface FuseButtonProps {
  label: string;
  timeLeft: (seconds: number) => string;
  undone: string;
  expired: string;
  durationMs?: number;
  onUndo: () => void;
  onExpire: () => void;
}

/** Mount when the reversible action starts. Use a new key for each action. */
export function FuseButton({ label, timeLeft, undone, expired, durationMs = 5000, onUndo, onExpire }: FuseButtonProps) {
  const description = useId();
  const [duration] = useState(Number.isFinite(durationMs) && durationMs > 0 ? durationMs : 5000);
  const [result, setResult] = useState<"undone" | "expired" | null>(null);
  const { events, paused, seconds, finish } = useCountdown(duration, () => {
    setResult("expired");
    onExpire();
  }, { announce: true, suspended: !!result });

  function undo() {
    finish(() => {
      setResult("undone");
      onUndo();
    });
  }

  const status = result === "expired" ? expired : result === "undone" ? undone : timeLeft(seconds);
  return <>
    <button {...events} type="button" className="admin-undo"
      aria-disabled={!!result || undefined} aria-describedby={result ? undefined : description}
      aria-keyshortcuts={result ? undefined : "Escape"} onClick={undo}
      onKeyDown={event => {
        if (event.key !== "Escape" || result) return;
        event.preventDefault();
        event.stopPropagation();
        undo();
      }}>
      <AdminIcon name={result ? "success" : "undo"} />
      {result ? status : label}
      {!result && <>
        <span aria-hidden="true" className="admin-undo-time">{status}</span>
        <span aria-hidden="true" className="admin-fuse" style={{
          animationDuration: duration + "ms", animationPlayState: paused ? "paused" : "running",
        }}/>
      </>}
    </button>
    <span id={description} className="sr-only" role="status" aria-live="polite" aria-atomic="true">{status}</span>
  </>;
}
