"use client";

import { usePanelHistory } from "@/lib/a11y/panel-history";
import { useModalScrollLock } from "@/lib/a11y/use-modal-scroll-lock";
import { containModal } from "@/lib/a11y/modal-focus";
import Image from "next/image";
import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/Icon";
import { useLocale } from "@/lib/i18n/client";

type View = { s: number; x: number; y: number };
const MAX_SCALE = 5;

/**
 * Phones, tablets and every touch screen (the button is `lg:hidden` for mouse laptops only):
 * tap the product photo, or its "Zoom Photo" label, to open it full screen. Pinch to zoom,
 * drag to pan, double-tap toggles 2.5x. Close with the 44 px button, Escape or the phone's
 * Back button. Reduced motion: no transitions. The page behind never scrolls.
 */
export function PhotoZoom({ image, alt }: { image: { src: string; width: number; height: number } | null; alt: string }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>({ s: 1, x: 0, y: 0 });
  const [animate, setAnimate] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ startDist: 0, startScale: 1, startView: { s: 1, x: 0, y: 0 }, startMid: { x: 0, y: 0 }, lastTap: 0, lastTapAt: { x: 0, y: 0 }, moved: false });

  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-showroom-reduced");

  const close = useCallback(() => setOpen(false), []);

  const present = open && !!image;
  usePanelHistory("photo", present, setOpen);
  useModalScrollLock(dialog, present, close);
  useLayoutEffect(() => {
    if (!present || !dialog.current) return;
    const restore = containModal(dialog.current, closeButton.current);
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { event.stopPropagation(); close(); } };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      restore();
    };
  }, [present, close]);

  if (!image) return null;

  const clamp = (v: View): View => {
    const box = stage.current?.getBoundingClientRect();
    if (!box || v.s <= 1) return { s: 1, x: 0, y: 0 };
    const mx = ((v.s - 1) * box.width) / 2, my = ((v.s - 1) * box.height) / 2;
    return { s: Math.min(MAX_SCALE, v.s), x: Math.max(-mx, Math.min(mx, v.x)), y: Math.max(-my, Math.min(my, v.y)) };
  };
  const dist = () => { const [a, b] = [...pointers.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const mid = () => { const [a, b] = [...pointers.current.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };

  function down(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    setAnimate(false);
    const g = gesture.current;
    g.startView = view;
    g.moved = false;
    if (pointers.current.size === 2) { g.startDist = dist(); g.startScale = view.s; g.startMid = mid(); }
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const p = pointers.current.get(event.pointerId);
    if (!p) return;
    const g = gesture.current;
    const dx = event.clientX - p.x, dy = event.clientY - p.y;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const scale = Math.max(1, Math.min(MAX_SCALE, (g.startScale * dist()) / g.startDist));
      const m = mid();
      g.moved = true;
      setView(clamp({ s: scale, x: g.startView.x + (m.x - g.startMid.x), y: g.startView.y + (m.y - g.startMid.y) }));
    } else if (pointers.current.size === 1 && view.s > 1) {
      if (Math.abs(dx) + Math.abs(dy) > 1) g.moved = true;
      setView(v => clamp({ ...v, x: v.x + dx, y: v.y + dy }));
    }
  }
  function up(event: PointerEvent<HTMLDivElement>) {
    const wasOne = pointers.current.size === 1;
    pointers.current.delete(event.pointerId);
    const g = gesture.current;
    if (!wasOne || g.moved) return;
    const now = Date.now();
    if (now - g.lastTap < 320 && Math.hypot(event.clientX - g.lastTapAt.x, event.clientY - g.lastTapAt.y) < 40) {
      setAnimate(!reduced());
      const box = stage.current?.getBoundingClientRect();
      if (view.s > 1 || !box) setView({ s: 1, x: 0, y: 0 });
      else {
        const s = 2.5;
        setView(clamp({ s, x: (box.left + box.width / 2 - event.clientX) * (s - 1), y: (box.top + box.height / 2 - event.clientY) * (s - 1) }));
      }
      g.lastTap = 0;
    } else { g.lastTap = now; g.lastTapAt = { x: event.clientX, y: event.clientY }; }
  }

  return (
    <>
      <button type="button" data-pdp="zoom" aria-label={t.product.zoomPhoto} onClick={() => { setView({ s: 1, x: 0, y: 0 }); setOpen(true); }}
        className="absolute inset-0 z-10 cursor-zoom-in rounded-[2rem] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-brand-600 lg:hidden lg:pointer-coarse:block">
        {/* 9px on the left: the magnifier carries its own 3px of space, so the ink sits centred. */}
        <span className="pdp-zoom-label absolute right-3 bottom-3 inline-flex h-8 items-center gap-1.5 rounded-full bg-[#eef3f9] pr-3 pl-[9px] text-sm leading-none font-semibold text-[#0a1b3d]">
          <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-[18px] shrink-0">
            <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4M11 8v6M8 11h6" />
          </svg>
          {t.product.zoomPhoto}
        </span>
      </button>
      {open && typeof document !== "undefined" && createPortal(
        <div ref={dialog} role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-60 bg-white" style={{ touchAction: "none" }}>
          <div ref={stage} className="absolute inset-0 overflow-hidden" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
            onWheel={event => { setAnimate(false); setView(v => clamp({ ...v, s: Math.max(1, Math.min(MAX_SCALE, v.s * (event.deltaY < 0 ? 1.12 : 0.89))) })); }}>
            <div className={`absolute inset-0 ${animate ? "transition-transform duration-200 ease-out" : ""}`} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`, transformOrigin: "center" }}>
              <Image src={image.src} alt={alt} fill sizes="100vw" quality={90} priority draggable={false} className="pointer-events-none object-contain p-4 select-none" />
            </div>
          </div>
          <button ref={closeButton} type="button" onClick={close} aria-label={t.product.closePhoto}
            className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-3 flex size-12 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>,
        document.body,
      )}
    </>
  );
}
