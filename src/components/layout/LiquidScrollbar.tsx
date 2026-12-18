"use client";

import { useLayoutEffect, useRef } from "react";
import { useLocale } from "@/lib/i18n/client";
import { useShowroomMotion } from "./ShowroomMotion";
import { inset, scrollProgress, stretchStep, trackOffset } from "./liquid-scroll";
import "./LiquidScrollbar.css";

function attach(bar: HTMLDivElement, reduced: boolean) {
  const root = document.documentElement;
  const fill = bar.querySelector<HTMLElement>(".liquid-fill")!;
  const thumb = bar.querySelector<HTMLElement>(".liquid-thumb")!;
  const drop = bar.querySelector<SVGElement>("svg")!;
  const pool = bar.querySelector<HTMLElement>(".liquid-pool")!;
  const events = new AbortController();
  const { signal } = events;
  const passive = { passive: true, signal };

  // Preserve the width reserved by classic scrollbars when switching to the drop.
  const gutter = window.innerWidth - root.getBoundingClientRect().width;
  root.style.setProperty("--liquid-gutter", Math.max(12, gutter) + "px");
  root.dataset.liquidScroll = "true";

  let height = 0, range = 0, frame = 0, idle = 0;
  let dirty = true, near = false, bottom = false, landed = 0;
  let lastTime = 0, lastY = window.scrollY, progress = 0;
  let spring = { stretch: 0, velocity: 0 };
  let drag: { id: number; grab: number } | null = null;

  function wake() {
    if (reduced) return;
    bar.dataset.awake = "true";
    clearTimeout(idle);
    if (!near && !drag) idle = window.setTimeout(() => delete bar.dataset.awake, 1500);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function paint(time: number) {
    frame = 0;
    // Geometry is read only when the page or viewport changes size.
    if (dirty) {
      height = window.innerHeight;
      range = Math.max(0, root.scrollHeight - height);
      bar.hidden = range === 0;
      dirty = false;
    }
    const y = window.scrollY;
    progress = scrollProgress(y, range);
    const end = range > 0 && range - y <= 1;
    if (!reduced) {
      spring = stretchStep(spring.stretch, spring.velocity, y - lastY, time - lastTime);
      if (end && !bottom) landed = time;
    }
    bottom = end;
    lastTime = time;
    lastY = y;

    const fall = !reduced && bottom ? Math.min(1, (time - landed) / 350) : 0;
    const splash = Math.sin(fall * Math.PI);
    const stretch = spring.stretch - 0.4 * fall - 0.12 * splash;
    const travel = Math.max(0, height - 2 * inset);
    thumb.style.transform = `translate3d(0,${progress * travel + 6 * fall}px,0)`;
    fill.style.transform = `scaleY(${progress})`;
    drop.style.transform = `scale(${1 - stretch * 0.42},${1 + stretch})`;
    pool.style.transform = `scale(${fall + 0.32 * splash},${fall})`;
    bar.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
    if (spring.stretch || spring.velocity || (fall < 1 && bottom && !reduced)) schedule();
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
    near = false;
    wake();
  }

  bar.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || bar.closest("[inert]")) return;
    event.preventDefault();
    const centre = inset + progress * (height - 2 * inset);
    const grab = Math.abs(event.clientY - centre) <= inset ? event.clientY - centre : 0;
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
    root.style.removeProperty("--liquid-gutter");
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
      detach = media.matches ? attach(bar, reduced) : undefined;
    };
    update();
    media.addEventListener("change", update);
    return () => {
      media.removeEventListener("change", update);
      detach?.();
    };
  }, [reduced]);

  return (
    <div ref={ref} hidden className="liquid-scroll" data-reduced={reduced || undefined}
      role="scrollbar" aria-label={t.a11y.pageScroll} aria-controls="main"
      aria-orientation="vertical" aria-valuenow={0} tabIndex={0}>
      <span className="liquid-tube"><span className="liquid-fill" /></span>
      <span className="liquid-pool" />
      <span className="liquid-thumb">
        <svg aria-hidden="true" viewBox="0 0 12 20" width="12" height="20">
          <defs>
            <radialGradient id="jojo-liquid" cx="32%" cy="38%" r="70%">
              <stop stopColor="#78dcff" />
              <stop offset=".52" stopColor="#267eff" />
              <stop offset=".88" stopColor="#154cc4" />
              <stop offset="1" stopColor="#092e84" />
            </radialGradient>
          </defs>
          <path fill="url(#jojo-liquid)" stroke="#123b99" strokeWidth=".55"
            d="M6 .6 C5.4 5  .5 8.7 .5 13.1 A5.5 6.15 0 1 0 11.5 13.1 C11.5 8.7 6.6 5 6 .6Z" />
          <path d="M2.4 13 Q2.4 10.7 4.6 8" fill="none" stroke="white" strokeOpacity=".86" strokeWidth="1.25" strokeLinecap="round" />
          <path d="M5 17.6 Q9.6 17.9 10 12.9 Q8.3 16.4 5 17.6" fill="#adf66a" />
        </svg>
      </span>
    </div>
  );
}
