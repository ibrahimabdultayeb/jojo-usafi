"use client";

import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";

/**
 * A scrollbar for one horizontal scroller, drawn the same in every browser.
 *
 * The scroller keeps doing all the real scrolling (wheel, shift-wheel, trackpad,
 * touch, arrow keys); this bar only mirrors it and lets the mouse drag or jump.
 * It is decorative for assistive technology (aria-hidden): the scroller itself is
 * focusable and keyboard scrollable, so nothing is lost by hiding the bar.
 *
 *   thumb width = visible share of the content (never narrower than 48 px)
 *   drag the thumb, or click the track to jump there
 *   hidden entirely when everything already fits
 *
 * Writes go straight to the DOM (no React render per scroll frame).
 */
const MIN_THUMB = 48;

export function ShelfScrollbar({ target, reduced }: { target: RefObject<HTMLElement | null>; reduced: boolean }) {
  const bar = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startX: number; startLeft: number; scale: number } | null>(null);

  useEffect(() => {
    const scroller = target.current;
    const barEl = bar.current;
    const thumbEl = thumb.current;
    if (!scroller || !barEl || !thumbEl) return;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const overflow = scroller.scrollWidth - scroller.clientWidth;
      barEl.hidden = overflow <= 1;
      if (barEl.hidden) return;
      const trackWidth = barEl.clientWidth;
      const thumbWidth = Math.min(trackWidth, Math.max(MIN_THUMB, (scroller.clientWidth / scroller.scrollWidth) * trackWidth));
      const travel = trackWidth - thumbWidth;
      thumbEl.style.width = `${thumbWidth}px`;
      thumbEl.style.transform = `translateX(${(scroller.scrollLeft / overflow) * travel}px)`;
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(paint); };
    paint();
    const observer = new ResizeObserver(schedule);
    observer.observe(scroller);
    observer.observe(barEl);
    scroller.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      scroller.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [target]);

  function metrics() {
    const scroller = target.current;
    const barEl = bar.current;
    const thumbEl = thumb.current;
    if (!scroller || !barEl || !thumbEl) return null;
    const overflow = scroller.scrollWidth - scroller.clientWidth;
    const travel = Math.max(1, barEl.clientWidth - thumbEl.offsetWidth);
    return { scroller, barEl, thumbEl, overflow, travel };
  }

  function onThumbDown(event: ReactPointerEvent<HTMLDivElement>) {
    const m = metrics();
    if (!m) return;
    event.preventDefault();
    event.stopPropagation();
    m.thumbEl.setPointerCapture(event.pointerId);
    drag.current = { startX: event.clientX, startLeft: m.scroller.scrollLeft, scale: m.overflow / m.travel };
    m.barEl.setAttribute("data-dragging", "");
    m.scroller.style.scrollSnapType = "none"; // snapping would fight the drag
  }

  function onThumbMove(event: ReactPointerEvent<HTMLDivElement>) {
    const state = drag.current;
    const scroller = target.current;
    if (!state || !scroller) return;
    scroller.scrollLeft = state.startLeft + (event.clientX - state.startX) * state.scale;
  }

  function endDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    drag.current = null;
    bar.current?.removeAttribute("data-dragging");
    if (target.current) target.current.style.scrollSnapType = "";
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  // Click on the empty track: centre the thumb on the click.
  function onTrackDown(event: ReactPointerEvent<HTMLDivElement>) {
    const m = metrics();
    if (!m) return;
    const rect = m.barEl.getBoundingClientRect();
    const wanted = (event.clientX - rect.left - m.thumbEl.offsetWidth / 2) / m.travel;
    m.scroller.scrollTo({ left: Math.min(1, Math.max(0, wanted)) * m.overflow, behavior: reduced ? "instant" : "smooth" });
  }

  return (
    <div className="showroom-shelf-bar" ref={bar} aria-hidden="true" hidden onPointerDown={onTrackDown}>
      <div className="showroom-shelf-track" />
      <div className="showroom-shelf-thumb" ref={thumb} onPointerDown={onThumbDown} onPointerMove={onThumbMove} onPointerUp={endDrag} onPointerCancel={endDrag} />
    </div>
  );
}
