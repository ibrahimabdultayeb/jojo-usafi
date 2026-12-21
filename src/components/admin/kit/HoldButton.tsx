"use client";

// Adapted from React Bits Hold Button (David Haz). See THIRD_PARTY_NOTICES.md.
import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { Spinner } from "@/components/ui/Spinner";
import { createHold, HOLD_MS, type HoldPhase } from "./hold";
import "./feedback-buttons.css";

export interface HoldButtonProps {
  hint: string;
  instruction: string;
  confirmed: string;
  failed: string;
  disabled?: boolean;
  /** Resolve on success, reject on failure. Give each new action its own key. */
  onConfirm: () => void | Promise<void>;
}

export function HoldButton({ hint, instruction, confirmed, failed, disabled, onConfirm }: HoldButtonProps) {
  const description = useId();
  const [phase, setPhase] = useState<HoldPhase>("idle");
  const confirm = useRef(onConfirm);
  const [hold] = useState(() => createHold(setPhase, () => confirm.current()));
  const bounds = useRef<DOMRect | null>(null);
  const busy = phase === "pending";
  const done = phase === "confirmed";
  const locked = disabled || busy || done;

  useLayoutEffect(() => {
    confirm.current = onConfirm;
    if (disabled) hold.release();
  }, [disabled, hold, onConfirm]);

  useLayoutEffect(() => {
    const cancel = () => hold.release();
    const visibility = () => { if (document.hidden) cancel(); };
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", visibility);
      cancel();
    };
  }, [hold]);

  return <>
    <button type="button" className="admin-hold" data-phase={phase}
      disabled={disabled} aria-busy={busy || undefined} aria-disabled={busy || done || undefined}
      aria-label={done ? confirmed : phase === "failed" ? failed : hint}
      aria-describedby={done || busy ? undefined : description}
      onPointerDown={event => {
        if (locked || !event.isPrimary || event.button !== 0) return;
        const button = event.currentTarget;
        if (!hold.begin(event.pointerId)) return;
        bounds.current = button.getBoundingClientRect();
        button.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const rect = bounds.current;
        if (!rect || phase !== "holding") return;
        if (event.clientX < rect.left - 10 || event.clientX > rect.right + 10 ||
            event.clientY < rect.top - 10 || event.clientY > rect.bottom + 10) {
          hold.release(event.pointerId);
        }
      }}
      onPointerUp={event => hold.release(event.pointerId)}
      onPointerCancel={event => hold.release(event.pointerId)}
      onLostPointerCapture={event => hold.release(event.pointerId)}
      onBlur={() => hold.release()}
      onContextMenu={event => event.preventDefault()}
      onKeyDown={event => {
        if (!locked && hold.keyDown(event.key, event.repeat)) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      onKeyUp={event => {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          hold.release(event.key);
        }
      }}>
      <span aria-hidden="true" className="admin-hold-fill"
        style={{ "--hold-time": HOLD_MS + "ms" } as CSSProperties} />
      <span aria-hidden="true" className="admin-hold-label" data-show={phase === "idle" || phase === "holding"}>
        <AdminIcon name="hold" />{hint}
      </span>
      <span aria-hidden="true" className="admin-hold-label" data-show={done}>
        <AdminIcon name="success" />{confirmed}
      </span>
      <span aria-hidden="true" className="admin-hold-label" data-show={phase === "failed"}>
        <AdminIcon name="error" />{failed}
      </span>
      {busy && <span className="admin-hold-label" data-show><Spinner size="medium"/></span>}
    </button>
    <span id={description} hidden>{instruction}</span>
    <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {busy || done ? confirmed : phase === "failed" ? failed : ""}
    </span>
  </>;
}
