"use client";

import { useLayoutEffect, useRef } from "react";
import { useLocale } from "@/lib/i18n/client";
import { useShowroomMotion } from "./ShowroomMotion";
import { inset, scrollProgress, pageDelta, trackOffset } from "./liquid-scroll";
import "./LiquidScrollbar.css";

function attach(bar: HTMLDivElement) {
  const root = document.documentElement;
  const thumb = bar.querySelector<HTMLElement>(".liquid-thumb")!;
  const events = new AbortController();
  const { signal } = events;
  const passive = { passive: true, signal };

  const footer = document.querySelector(".showroom-footer");
  root.dataset.liquidScroll = "true";

  let height = 0, range = 0, frame = 0, idle = 0;
  let dirty = true, near = false, progress = 0;
  let drag: { id: number; grab: number } | null = null;

  function wake() {
    bar.dataset.awake = "true";
    clearTimeout(idle);
    if (!near && !drag) idle = window.setTimeout(() => delete bar.dataset.awake, 1200);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function paint() {
    frame = 0;
    // Geometry is read only when the page or viewport changes size.
    if (dirty) {
      height = window.innerHeight;
      range = Math.max(0, root.scrollHeight - height);
      bar.hidden = range === 0;
      dirty = false;
    }
    progress = scrollProgress(window.scrollY, range);
    const offset = progress * Math.max(0, height - 2 * inset);
    const bounds = footer?.getBoundingClientRect();
    bar.toggleAttribute("data-dark", !!bounds && bounds.top <= inset + offset && bounds.bottom >= inset + offset);
    thumb.style.transform = `translate3d(0,${offset}px,0)`;
    bar.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
  }

  function resize() {
    dirty = true;
    schedule();
  }
  function scroll() {
    wake();
    schedule();
  }
  function jump(y: number) {
    window.scrollTo({ top: y, behavior: "instant" });
  }
  function move(event: PointerEvent) {
    if (drag && event.pointerId === drag.id) {
      jump(trackOffset(event.clientY - drag.grab, height, range));
    }
    const next = event.clientX >= window.innerWidth - 36;
    if (near !== next) {
      near = next;
      wake();
    }
  }
  function release() {
    drag = null;
    wake();
  }

  bar.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || bar.closest("[inert]")) return;
    event.preventDefault();
    const centre = inset + progress * (height - 2 * inset);
    const grab = event.clientY - centre;
    const delta = pageDelta(grab, height);
    if (delta) {
      jump(window.scrollY + delta);
      return;
    }
    drag = { id: event.pointerId, grab };
    bar.setPointerCapture(event.pointerId);
    bar.focus({ preventScroll: true });
    wake();
    move(event);
  }, { signal });
  bar.addEventListener("lostpointercapture", release, passive);
  bar.addEventListener("keydown", event => {
    const steps: Record<string, number> = {
      ArrowUp: -40, ArrowDown: 40, PageUp: -height * 0.9, PageDown: height * 0.9,
      Home: -range, End: range, " ": height * (event.shiftKey ? -0.9 : 0.9),
    };
    if (!Object.hasOwn(steps, event.key) || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    jump(window.scrollY + steps[event.key]);
  }, { signal });
  window.addEventListener("pointermove", move, passive);
  root.addEventListener("pointerleave", () => { near = false; wake(); }, passive);
  window.addEventListener("scroll", scroll, passive);
  window.addEventListener("resize", resize, passive);
  window.addEventListener("pageshow", resize, passive);
  const observer = new ResizeObserver(resize);
  observer.observe(document.body);
  observer.observe(root);
  wake();
  schedule();

  return () => {
    events.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(idle);
    delete root.dataset.liquidScroll;
    delete bar.dataset.awake;
    bar.hidden = true;
  };
}

export function LiquidScrollbar() {
  const ref = useRef<HTMLDivElement>(null);
  const { t } = useLocale();
  const motion = useShowroomMotion();
  const reduced = motion.reduced || motion.systemReduced;
  useLayoutEffect(() => {
    // A first-load fragment can miss its target while the streamed page is
    // mounting. Only complete a fresh navigation, never history restoration.
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const hash = location.hash;
    if (!hash || navigation?.type !== "navigate") return;
    // Streamed content can replace a hidden target. Resolve the current
    // element when main gains its content, without following a stale node.
    const main = document.getElementById("main");
    if (!main) return;
    const observer = new ResizeObserver(() => {
      const target = document.getElementById(hash.slice(1));
      if (window.scrollY || hash !== location.hash) {
        observer.disconnect();
        return;
      }
      if (target && !target.getClientRects().length) return;
      observer.disconnect();
      target?.scrollIntoView({ behavior: "instant" });
    });
    observer.observe(main);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    const media = matchMedia("(hover: hover) and (pointer: fine) and (forced-colors: none)");
    let detach: (() => void) | undefined;
    const update = () => {
      detach?.();
      detach = media.matches ? attach(bar) : undefined;
    };
    update();
    media.addEventListener("change", update);
    return () => {
      media.removeEventListener("change", update);
      detach?.();
    };
  }, []);

  return (
    <div ref={ref} hidden className="liquid-scroll" data-reduced={reduced || undefined}
      role="scrollbar" aria-label={t.a11y.pageScroll} aria-controls="main"
      aria-orientation="vertical" aria-valuenow={0} tabIndex={0}>
      <span className="liquid-thumb" aria-hidden="true" />
    </div>
  );
}
