"use client";

import { useModalScrollLock } from "@/lib/a11y/use-modal-scroll-lock";
import { isTopModal } from "@/lib/a11y/scroll-lock";
import { AnimatePresence, motion } from "motion/react";
import { ADMIN_DURATION_MS, ADMIN_EASE, seconds } from "./motion/tokens";
import { shouldDismissSheet } from "./motion/feedback";
import { FeedbackContext } from "./motion/copy";
import "./motion/feedback-motion.css";
import { useContext, useId, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal, useFormStatus } from "react-dom";
import { Spinner } from "@/components/ui/Spinner";
import { AdminIcon, type AdminIconName } from "@/components/admin/kit/AdminIcon";
import { AdminState, AdminNotice } from "./AdminState";
import { useAdminLocaleValue as useLocale } from "@/components/admin/AdminLocale";

/**
 * The admin's small design system.
 *
 * Deliberately plainer than the storefront: bigger type, higher contrast, fewer
 * decorative flourishes. Every control is at least 44px tall because this is
 * operated one-handed on a phone, often standing up.
 */

/* ------------------------------------------------------------- surfaces */

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`admin-card ${className}`}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-base font-semibold text-slate-900">{children}</h2>
      {action}
    </div>
  );
}

export function StatTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card className="px-3 py-4 sm:px-4">
      <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-[-0.01em] text-slate-900 tabular-nums sm:text-2xl">{value}</p>
      {sub && <p className="mt-0.5 text-xs font-normal text-slate-500">{sub}</p>}
    </Card>
  );
}

/* --------------------------------------------------------------- badges */

const BADGE_TONES = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
  good: "bg-lime-50 text-lime-800 ring-lime-200",
  warn: "bg-amber-50 text-amber-800 ring-amber-200",
  bad: "bg-rose-50 text-rose-800 ring-rose-200",
  info: "bg-sky-50 text-sky-800 ring-sky-200",
} as const;

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: ReactNode;
  tone?: keyof typeof BADGE_TONES | string;
  className?: string;
}) {
  const style = tone in BADGE_TONES ? BADGE_TONES[tone as keyof typeof BADGE_TONES] : tone;
  return (
    <span
      className={`admin-badge inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ring-1 ring-inset ${style} ${className}`}
    >
      {children}
    </span>
  );
}

/* -------------------------------------------------------------- buttons */

const BUTTONS = {
  link: "admin-link-button",
  primary: "bg-slate-900 text-white hover:bg-brand-600",
  accent: "bg-brand-600 text-white hover:bg-brand-700",
  secondary: "border-2 border-slate-200 bg-white text-slate-900 hover:bg-slate-50",
  quiet: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  danger: "border-2 border-rose-200 bg-white text-rose-700 hover:bg-rose-50",
} as const;

type ButtonState = "idle" | "busy" | "done" | "failed";

// A save can leave the form pristine (disabled) while its button still has focus.
function useActionGuard(disabled?: boolean, busy?: boolean, action?: () => void) {
  const [focused, setFocused] = useState(false);
  const blocked = !!(busy || disabled);
  return {
    disabled: !!disabled && !focused && !busy,
    "aria-disabled": blocked || undefined,
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
    onClick(event: React.MouseEvent<HTMLButtonElement>) {
      if (blocked) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      action?.();
    },
  };
}

function useFeedback(state: ButtonState = "idle") {
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    setExpired(false);
    if (state !== "done" && state !== "failed") return;
    const timer = setTimeout(() => setExpired(true), ADMIN_DURATION_MS.done);
    return () => clearTimeout(timer);
  }, [state]);
  return expired && state !== "busy" ? "idle" : state;
}

function Feedback({ state }: { state: ButtonState }) {
  const copy = useContext(FeedbackContext);
  const result = state === "done" || state === "failed";
  return <>
    <AnimatePresence initial={false}>
      {state !== "idle" && <motion.span key={state} aria-hidden="true" className="admin-button-progress"
        initial={{ opacity: 0, scale: result ? 0.8 : 1 }} animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0 }} transition={{ duration: seconds(ADMIN_DURATION_MS.quick), ease: ADMIN_EASE.out }}>
        {result ? <AdminIcon name={state === "done" ? "success" : "error"} /> : <Spinner size="medium"/>}
      </motion.span>}
    </AnimatePresence>
    <span className="sr-only" aria-live="polite">{result ? copy[state] : ""}</span>
  </>;
}

interface ButtonProps {
  /** Safe primary destination for arrow navigation in an AnimatedList. */
  listOpener?: boolean;
  ref?: React.Ref<HTMLButtonElement>;
  children: ReactNode;
  onClick?: () => void;
  variant?: keyof typeof BUTTONS;
  icon?: AdminIconName;
  full?: boolean;
  disabled?: boolean;
  busy?: boolean;
  state?: ButtonState;
  type?: "button" | "submit";
  className?: string;
  title?: string;
}

export function Button({
  ref,
  listOpener,
  children,
  onClick,
  variant = "primary",
  icon,
  full,
  disabled,
  busy,
  state,
  type = "button",
  className = "",
  title,
}: ButtonProps) {
  const form = useFormStatus();
  busy = busy || (type === "submit" && form.pending);
  busy = busy || state === "busy";
  const labelId = useId();
  const feedback = useFeedback(busy ? "busy" : state);
  return (
    <button ref={ref} data-list-open={listOpener || undefined} aria-labelledby={labelId} data-feedback={feedback}
      type={type}
      {...useActionGuard(disabled, busy, onClick)}
      aria-busy={busy}
      title={title}
      className={variant === "link" ? "admin-link-button relative" : `admin-button admin-button-${variant} inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 ${
        BUTTONS[variant]
      } ${full ? "w-full" : ""} ${className}`}
    >
      <span id={labelId} className="admin-button-content">{icon && <AdminIcon name={icon} className="shrink-0" size={16} />}{children}</span>
      <Feedback state={feedback}/>
    </button>
  );
}

/** The one obvious thing to do next. Deliberately the biggest control on screen. */
export function PrimaryAction({
  children,
  onClick,
  icon,
  disabled,
  busy,
  state,
}: {
  children: ReactNode;
  onClick?: () => void;
  icon?: AdminIconName;
  disabled?: boolean;
  busy?: boolean;
  state?: ButtonState;
}) {
  busy = busy || state === "busy";
  const labelId = useId();
  const feedback = useFeedback(busy ? "busy" : state);
  return (
    <button aria-labelledby={labelId} data-feedback={feedback}
      type="button"
      {...useActionGuard(disabled, busy, onClick)}
      aria-busy={busy}
      className="admin-primary-action flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 text-base font-medium text-white shadow-sm transition-colors hover:bg-brand-700 disabled:pointer-events-none disabled:opacity-40"
    >
      <span id={labelId} className="admin-button-content">{icon && <AdminIcon name={icon} />}{children}</span>
      <Feedback state={feedback}/>
    </button>
  );
}

/* --------------------------------------------------------------- inputs */

export function Field({
  label,
  hint,
  children,
  locked,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  locked?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-900">
        {label}
        {locked && (
          <Badge tone="neutral">
            <AdminIcon name="lock" className="mr-1" size={16} />
            Locked
          </Badge>
        )}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-xs font-normal text-slate-500">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base font-medium text-slate-900 placeholder:font-medium placeholder:text-slate-400 focus:border-brand-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400";

/** A switch, not a checkbox: easier to hit and easier to read at a glance. */
export function Toggle({
  label,
  hint,
  checked,
  onChange,
  disabled,
  busy,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      {...useActionGuard(disabled, busy, () => onChange(!checked))}
      aria-busy={busy}
      className="flex min-h-14 w-full items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 text-left transition-colors hover:bg-slate-50 disabled:opacity-40"
    >
      <span className="min-w-0">
        <span className="block text-sm font-medium text-slate-900">{label}</span>
        {hint && <span className="block text-xs font-normal text-slate-500">{hint}</span>}
      </span>
      <span className="admin-toggle-control relative">{busy && <span className="admin-button-progress"><Spinner size="medium"/></span>}<span
        className={`relative h-7 w-12 ${busy ? "opacity-0" : ""} shrink-0 rounded-full transition-colors ${checked ? "bg-brand-600" : "bg-slate-300"}`}
      >
        <span
          className={`admin-switch-thumb absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow`}
        />
      </span></span>
    </button>
  );
}

/* ------------------------------------------------------------ overlays */

/**
 * Bottom sheet on phones, centred dialog from 820px up. Sits on z-60, the modal
 * layer of the floating-layer contract in `globals.css`.
 */
/** Keep a conditionally mounted form alive just long enough to finish its exit. */
export function useSheetPresence(open: boolean) {
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) { setMounted(true); return; }
    const timer = setTimeout(() => setMounted(false), ADMIN_DURATION_MS.exit);
    return () => clearTimeout(timer);
  }, [open]);
  return open || mounted;
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  busy = false,
  keepMounted = false,
  error,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  busy?: boolean;
  keepMounted?: boolean;
  error?: string | null;
}) {
  const present = useSheetPresence(open);
  const [hasOpened, setHasOpened] = useState(open);
  useEffect(() => { if (open) setHasOpened(true); }, [open]);
  const dialog = useRef<HTMLDivElement>(null);
  useModalScrollLock(dialog, present, onClose);
  const drag = useRef<{ id: number; start: number; time: number } | null>(null);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);

  function release(dismiss: boolean) {
    drag.current = null;
    setDragging(false);
    if (!dismiss || busy) setOffset(0);
    if (dismiss && !busy) { onClose(); }
  }
  useEffect(() => {
    if (open) setOffset(0);
    if (!busy && present) return;
    drag.current = null;
    setDragging(false);
    setOffset(0);
  }, [busy, present, open]);
  const close = useRef(onClose);
  const working = useRef(busy);
  const closeLabel = useLocale().t.admin.shared.close;
  const controls = useRef<HTMLFieldSetElement>(null);
  const focusedControl = useRef<HTMLElement | null>(null);
  const wasBusy = useRef(false);
  useEffect(() => { close.current = onClose; working.current = busy; }, [onClose, busy]);
  useEffect(() => {
    if (!present) return;
    // Keep the active action focusable. Lock other controls, including paste and touch input.
    const locked = busy ? Array.from(controls.current?.querySelectorAll<HTMLElement>(
      "input,select,textarea,button,a[href],[contenteditable]"
    ) ?? []).filter(node => !node.inert && !(node === document.activeElement && node.matches("[data-feedback]"))) : [];
    locked.forEach(node => { node.inert = true; });
    if (busy && !dialog.current?.contains(document.activeElement)) dialog.current?.focus({ preventScroll: true });
    else if (!busy && wasBusy.current && document.activeElement === dialog.current) focusedControl.current?.focus({ preventScroll: true });
    wasBusy.current = busy;
    return () => locked.forEach(node => { node.inert = false; });
  }, [busy, present]);
  useEffect(() => {
    if (!present) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusable = () => Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]') ?? []).filter(el => !el.closest("[inert]") && el.getClientRects().length > 0);
    (focusable()[0] ?? dialog.current)?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (!dialog.current || !isTopModal(dialog.current)) return;
      if (e.key === "Escape") { e.preventDefault(); if (!working.current) close.current(); }
      if (e.key === "Tab") {
        const nodes = focusable(), first = nodes[0], last = nodes.at(-1);
        if (!first) { e.preventDefault(); dialog.current?.focus(); }
        else if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog.current || !dialog.current?.contains(document.activeElement))) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && (document.activeElement === last || !dialog.current?.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [present]);

  if ((!present && !(keepMounted && hasOpened)) || typeof document === "undefined") return null;

  return createPortal(
    <div data-state={open ? "open" : "closing"} style={!present ? { display: "none" } : undefined} inert={!present || undefined} className="admin-workspace admin-dialog-overlay fixed inset-0 z-60 flex items-end justify-center min-[820px]:items-center">
      <button
        type="button"
        aria-label={closeLabel}
        onClick={onClose}
        disabled={busy}
        aria-busy={busy || undefined}
        tabIndex={-1}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
      />
      <div
        ref={dialog}
        data-dragging={dragging || undefined}
        style={{ translate: offset && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "0 " + offset + "px" : undefined }}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        aria-busy={busy || undefined}
        onFocusCapture={event => { if (event.target !== event.currentTarget) focusedControl.current = event.target as HTMLElement; }}
        className="admin-dialog relative max-h-[90svh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl min-[820px]:max-w-[520px] min-[820px]:rounded-3xl min-[820px]:pb-5"
      >
        <div aria-hidden="true" className="admin-sheet-grip"
          onPointerDown={event => {
            if (busy || !open || !event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { id: event.pointerId, start: event.clientY, time: event.timeStamp };
            setDragging(true);
          }}
          onPointerMove={event => {
            if (drag.current?.id === event.pointerId) setOffset(Math.max(0, event.clientY - drag.current.start));
          }}
          onPointerUp={event => {
            if (drag.current?.id !== event.pointerId) return;
            const distance = event.clientY - drag.current.start;
            const elapsed = Math.max(1, event.timeStamp - drag.current.time);
            release(shouldDismissSheet(distance, elapsed, dialog.current?.offsetHeight ?? 0));
          }}
          onLostPointerCapture={() => { if (drag.current) release(false); }}
          onPointerCancel={() => release(false)}/>
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            disabled={busy}
            className="-mt-1 -mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <AdminIcon name="close" />
          </button>
        </div>
        <fieldset ref={controls} aria-disabled={busy || undefined} className="min-w-0"
          onClickCapture={busy ? event => { event.preventDefault(); event.stopPropagation(); } : undefined}
          onKeyDownCapture={busy ? event => {
            if (event.key !== "Tab" && event.key !== "Escape") { event.preventDefault(); event.stopPropagation(); }
          } : undefined}
          onSubmitCapture={busy ? event => { event.preventDefault(); event.stopPropagation(); } : undefined}>{children}</fieldset>
        {error && <div className="mt-4"><AdminNotice>{error}</AdminNotice></div>}
      </div>
    </div>, document.body
  );
}

/* --------------------------------------------------------------- states */

export function EmptyState({ title, body, icon = "package", fillPage = true, action }: { title: string; body: string; icon?: AdminIconName; fillPage?: boolean; action?: ReactNode }) {
  return <AdminState title={title} body={body} icon={icon} fillPage={fillPage} action={action}/>;
}

/**
 * Honest save feedback.
 *
 * `saved` means the database said yes, and nothing else. It deliberately does
 * not say "Synced": no Google Sheet write-back exists yet, and a badge claiming
 * one would be the dashboard lying about where the truth is.
 */
export function SaveState({
  state,
}: {
  state: "idle" | "saving" | "saved" | "pending" | "failed";
}) {
  const t = useLocale().t.admin.shared;
  const map = {
    saving: { tone: "info" as const, icon: "pending" as const, text: t.saving },
    saved: { tone: "good" as const, icon: "success" as const, text: t.saved },
    pending: { tone: "warn" as const, icon: "pending" as const, text: t.syncPending },
    failed: { tone: "bad" as const, icon: "error" as const, text: t.notSaved },
  };
  const { tone, icon, text } = map[state === "idle" ? "saved" : state];
  return (
    <span className="admin-save-state" role="status" aria-live="polite" data-state={state}>
      <AnimatePresence initial={false}>
        {state !== "idle" && <motion.span key={state} className="admin-save-layer"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: seconds(ADMIN_DURATION_MS.quick), ease: ADMIN_EASE.out }}>
          <Badge tone={tone}>
          {state === "saving" ? <Spinner className="mr-1" /> : <AdminIcon name={icon} className="mr-1" size={16} />}
          {text}
        </Badge></motion.span>}
      </AnimatePresence>
    </span>
  );
}
