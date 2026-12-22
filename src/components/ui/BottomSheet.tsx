"use client";

import { useModalScrollLock } from "@/lib/a11y/use-modal-scroll-lock";
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import "./BottomSheet.css";

type Props = {
  open: boolean;
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
};

/** Native modal semantics keep the rest of the document inert, including the dock. */
export function BottomSheet({ open, title, closeLabel, onClose, children, footer }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const drag = useRef<number | null>(null);
  const id = useId();
  const [mounted, setMounted] = useState(open);
  useModalScrollLock(ref, open || mounted, onClose);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (!open) {
      if (!dialog.open) return;
      dialog.removeAttribute("data-entered");
      const delay = parseFloat(getComputedStyle(dialog).transitionDuration) * 1000;
      const timer = setTimeout(() => {
        dialog.close();
        setMounted(false);
      }, delay);
      return () => clearTimeout(timer);
    }
    setMounted(true);
    if (!dialog.open) dialog.showModal();
    dialog.querySelector("button")?.focus({ preventScroll: true });
    dialog.querySelector(".overflow-y-auto")?.scrollTo(0, 0);
    dialog.getBoundingClientRect();
    dialog.setAttribute("data-entered", "");
  }, [open]);

  return (
    <dialog ref={ref} aria-labelledby={id} className="bottom-sheet"
      onKeyDown={event => {
        if (event.key !== "Tab") return;
        // Native dialogs isolate the page but Tab can still reach browser chrome.
        const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
          "button, input, select, textarea, a[href], [tabindex]"
        )).filter(el => el.tabIndex >= 0 && !el.matches(":disabled") && el.getClientRects().length);
        const first = controls[0];
        const last = controls.at(-1);
        if (event.target === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
      }}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}>
      <div className="flex max-h-[88svh] flex-col">
        <header className="relative flex h-14 shrink-0 touch-none items-center justify-between border-b border-slate-200 px-4 pt-2"
          onPointerDown={event => {
            if (!event.isPrimary || (event.target as Element).closest("button")) return;
            drag.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerCancel={() => { drag.current = null; }}
          onPointerUp={event => {
            if (drag.current !== null && event.clientY - drag.current >= 80) onClose();
            drag.current = null;
          }}>
          <span className="absolute top-1 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full bg-slate-400" />
          <h2 id={id} className="font-display text-lg font-bold">{title}</h2>
          <button type="button" aria-label={closeLabel} onClick={onClose} className="grid size-11 place-items-center rounded-full">
            <Icon name="close" className="size-5" />
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain p-4">{children}</div>
        <div className="flex shrink-0 items-center gap-3 border-t border-slate-200 p-4 pb-[max(16px,env(safe-area-inset-bottom))]">{footer}</div>
      </div>
    </dialog>
  );
}
