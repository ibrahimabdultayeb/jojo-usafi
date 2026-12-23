"use client";

import { useModalScrollLock } from "@/lib/a11y/use-modal-scroll-lock";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useSwipeClose } from "@/components/layout/useSwipeClose";
import { gsap } from "gsap";
import { containModal } from "@/lib/a11y/modal-focus";
import { useShowroomMotion } from "@/components/layout/ShowroomMotion";

/** Keeps the modal mounted through its exit. Native dialog provides focus trapping
 * and restores focus to the opener; page scroll stays locked until exit finishes. */
export function SlideOver({ open, onClose, label, closeLabel, restoreLanguage = false, children }: {
  open: boolean;
  onClose: () => void;
  label: string;
  closeLabel: string;
  restoreLanguage?: boolean;
  children: ReactNode;
}) {
  const swipe = useSwipeClose(onClose);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const backdropPress = useRef(false);
  const [mounted, setMounted] = useState(open);
  const [entered, setEntered] = useState(false);
  const motion = useShowroomMotion();
  const reduced = restoreLanguage || motion.reduced || motion.systemReduced;
  const present = open || (mounted && !reduced);

  useModalScrollLock(panelRef, present, onClose);

  // React Bits StaggeredMenu reveal. Keep the dialog and its focus targets mounted.
  useLayoutEffect(() => {
    if (!present || reduced || !panelRef.current) return;
    const panel = panelRef.current;
    const started = performance.now();
    const reveal = (items: Element[], offset: number) => gsap.from(items, {
      y: 26, opacity: 0, duration: 0.54, stagger: index => Math.min(offset + index, 6) * 0.08,
      delay: 0.37, ease: "power4.out", clearProps: "transform,opacity",
    });
    const first = Array.from(panel.querySelectorAll("[data-drawer-item]"));
    const context = gsap.context(() => { reveal(first, 0); }, panel);
    // When a cold cart chunk arrives during entry, join the existing stagger
    // at its current time. The native dialog, focus target and layers persist.
    const observer = new MutationObserver(() => {
      if (panel.querySelector("[data-loading-cart]")) return;
      observer.disconnect();
      const added = Array.from(panel.querySelectorAll("[data-drawer-item]")).filter(el => !first.includes(el));
      if (added.length) context.add(() => {
        reveal(added, first.length).totalTime((performance.now() - started) / 1000);
      });
    });
    if (panel.querySelector("[data-loading-cart]")) observer.observe(panel, { childList: true, subtree: true });
    return () => { observer.disconnect(); context.revert(); };
  }, [present, reduced]);

  useLayoutEffect(() => {
    if (!present) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    const selection = restoreLanguage ? dialog.querySelector<HTMLButtonElement>('button[aria-pressed="true"], [data-choose-language]') : null;
    const restoreFocus = containModal(dialog, selection ?? dialog.querySelector<HTMLButtonElement>(".slide-over-panel button"));
    selection?.scrollIntoView({ block: "nearest", behavior: "instant" });
    return () => {
      dialog.close();
      restoreFocus();
      // React removes the dialog before this dependency cleanup runs, so the
      // browser may already have cleared its native focus restoration target.
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [present, restoreLanguage]);

  useEffect(() => {
    if (!present) {
      setMounted(false);
      setEntered(false);
      return;
    }
    let first = 0;
    let second = 0;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    if (open) {
      // Only animated panels need to survive the close. A restored language
      // menu must not mount a second focus trap as its return flag clears.
      setMounted(!reduced);
      if (reduced) setEntered(true);
      else first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => setEntered(true));
      });
    } else {
      setEntered(false);
      // Also handles a close before the opening transition started and browsers
      // which omit transitionend when the document is backgrounded.
      timeout = setTimeout(() => setMounted(false), reduced ? 0 : 540);
    }
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      clearTimeout(timeout);
    };
  }, [open, present, reduced]);

  // A reversed entry can be shorter than the CSS duration. Wait for the actual
  // panel transition, including its delay, and cancel the reveal on close.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel || !open || !entered || reduced) return;
    let active = true;
    const transitions = panel.getAnimations().map(animation => animation.finished);
    void Promise.allSettled(transitions).then(() => {
      if (active) panel.dataset.settled = "true";
    });
    return () => {
      active = false;
      delete panel.dataset.settled;
    };
  }, [open, entered, reduced]);

  if (!present) return null;
  return (
    <dialog ref={dialogRef} className="slide-over" aria-label={label}
      data-entered={(open && (entered || reduced)) || undefined}
      data-layered={(!reduced) || undefined}
      data-instant={reduced || undefined}
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <button type="button" tabIndex={-1} className="slide-over-backdrop" aria-label={closeLabel}
        onPointerDown={(event) => {
          // The second press on the opener can hit the newly mounted backdrop.
          // Dismiss only a gesture that began here after the panel finished opening.
          backdropPress.current = event.button === 0 && event.target === event.currentTarget && open && entered
            && !panelRef.current?.getAnimations().some(animation => animation.playState === "running");
        }}
        onPointerCancel={() => { backdropPress.current = false; }}
        onClick={(event) => {
          const deliberate = backdropPress.current || (event.detail === 0 && open && entered
            && !panelRef.current?.getAnimations().some(animation => animation.playState === "running"));
          backdropPress.current = false;
          if (deliberate) onClose();
        }} />
      {!reduced && <>
        <div aria-hidden className="drawer-layer drawer-blue" />
        <div aria-hidden className="drawer-layer drawer-green" />
      </>}
      <div {...swipe} ref={panelRef} className="slide-over-panel"
        onTransitionEnd={(event) => {
          if (event.target === event.currentTarget && event.propertyName === "transform" && !open) setMounted(false);
        }}>
        {children}
      </div>
    </dialog>
  );
}
