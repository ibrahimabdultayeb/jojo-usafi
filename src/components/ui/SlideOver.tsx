"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { gsap } from "gsap";
import { containModal } from "@/lib/a11y/modal-focus";
import { useShowroomMotion } from "@/components/layout/ShowroomMotion";

/** Keeps the modal mounted through its exit. Native dialog provides focus trapping
 * and restores focus to the opener; page scroll stays locked until exit finishes. */
export function SlideOver({ open, onClose, label, closeLabel, narrow = false, staggered = false, children }: {
  open: boolean;
  onClose: () => void;
  label: string;
  closeLabel: string;
  narrow?: boolean;
  staggered?: boolean;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const backdropPress = useRef(false);
  const [mounted, setMounted] = useState(open);
  const [entered, setEntered] = useState(false);
  const motion = useShowroomMotion();
  const reduced = motion.reduced || motion.systemReduced;
  const present = open || (mounted && !reduced);

  // React Bits StaggeredMenu reveal. Keep the dialog and its focus targets mounted.
  useLayoutEffect(() => {
    if (!present || reduced || !staggered || !panelRef.current) return;
    const context = gsap.context(() => {
      gsap.from("[data-drawer-item]", {
        yPercent: 85, opacity: 0, duration: 0.38, stagger: 0.05,
        delay: 0.24, ease: "power4.out", clearProps: "transform,opacity",
      });
    }, panelRef);
    return () => context.revert();
  }, [present, reduced, staggered]);

  useLayoutEffect(() => {
    if (!present) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    // Focus the visible close control, rather than the non-tabbable backdrop.
    const restoreFocus = containModal(dialog, dialog.querySelector<HTMLButtonElement>(".slide-over-panel button"));
    return () => {
      dialog.close();
      restoreFocus();
      document.body.style.overflow = previous;
      // React removes the dialog before this dependency cleanup runs, so the
      // browser may already have cleared its native focus restoration target.
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [present]);

  useEffect(() => {
    if (!present) return;
    let first = 0;
    let second = 0;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    if (open) {
      setMounted(true);
      if (reduced) setEntered(true);
      else first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => setEntered(true));
      });
    } else {
      setEntered(false);
      // Also handles a close before the opening transition started and browsers
      // which omit transitionend when the document is backgrounded.
      timeout = setTimeout(() => setMounted(false), reduced ? 0 : 400);
    }
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      clearTimeout(timeout);
    };
  }, [open, present, reduced]);

  if (!present) return null;
  return (
    <dialog ref={dialogRef} className="slide-over" aria-label={label}
      data-entered={(open && (entered || reduced)) || undefined}
      data-layered={(staggered && !reduced) || undefined}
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
      {staggered && !reduced && <>
        <div aria-hidden className="drawer-layer drawer-blue" />
        <div aria-hidden className="drawer-layer drawer-green" />
      </>}
      <div ref={panelRef} className={`slide-over-panel${narrow ? " slide-over-panel-narrow" : ""}`}
        onTransitionEnd={(event) => {
          if (event.target === event.currentTarget && event.propertyName === "transform" && !open) setMounted(false);
        }}>
        {children}
      </div>
    </dialog>
  );
}
