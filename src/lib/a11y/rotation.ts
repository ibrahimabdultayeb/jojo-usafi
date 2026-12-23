import { afterPageUnlock } from "./scroll-lock";

/**
 * Keep the pre-turn item across intermediate layouts and an immediate return
 * through a wider row. Only touch layouts need this, including WebKit where
 * a coarse pointer can be reported with zero maxTouchPoints.
 */
export function keepOnRotation<T>(
  read: () => T | null,
  place: (anchor: T) => void,
  prepare?: (anchor: T) => void,
  rails: (Element | null)[] = [],
) {
  if (!navigator.maxTouchPoints && !matchMedia("(any-pointer: coarse)").matches) return;
  const viewport = document.documentElement;
  let width = viewport.clientWidth;
  let anchor = read();
  let frame = 0;
  let pending = false;
  let restoredY: number | undefined;
  let layoutHeight = 0;
  let restoredLeft: (number | undefined)[] = [];
  const observer = new ResizeObserver(() => {
    // A breakpoint commit or a late font can change the grid after resize.
    if (restoredY !== undefined && document.body.offsetHeight !== layoutHeight) schedule();
  });

  function release() {
    cancelAnimationFrame(frame);
    frame = 0;
    pending = false;
    restoredY = undefined;
    observer.disconnect();
  }

  function remember() {
    // WebKit can deliver a rail scroll in landscape and coalesce two
    // resizes into a single portrait event. Observe both width changes.
    if (width !== viewport.clientWidth) return rotate();
    if (pending) return;
    if (restoredY !== undefined) {
      // Ignore snap events from the rails and scroll anchoring from reflow.
      if (scrollY === restoredY || document.body.offsetHeight !== layoutHeight) return;
      release();
    }
    // Scroll is already coalesced per frame. Deferring this read can drop
    // the last painted swipe position when resize cancels the queued frame.
    anchor = read();
  }

  function onRailScroll() {
    // Native snap can finish later than the resize and move another card
    // into view. The first input releases this protection before a new drag.
    if (width !== viewport.clientWidth) return rotate();
    if (restoredY === scrollY && rails.some((rail, i) => rail?.scrollLeft !== restoredLeft[i])) {
      schedule();
    } else {
      remember();
    }
  }

  function resume() {
    if (viewport.style.overflow === "hidden") return;
    // Input can arrive after layout changed but before resize was dispatched.
    if (width !== viewport.clientWidth || pending || restoredY !== undefined) {
      release();
      width = viewport.clientWidth;
      anchor = read();
    }
  }

  function align() {
    if (!pending || frame || anchor === null) return;
    // Let the media-query listeners and React commit. Watch actual layout
    // changes instead of guessing how many milliseconds a slow device needs.
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (width !== viewport.clientWidth) return rotate();
        if (viewport.style.overflow === "hidden") return afterPageUnlock(align);
        if (anchor === null) return;
        place(anchor);
        restoredY = scrollY;
        restoredLeft = rails.map(rail => rail?.scrollLeft);
        layoutHeight = document.body.offsetHeight;
        pending = false;
        observer.observe(document.body);
      });
    });
  }

  function schedule() {
    if (pending || anchor === null) return;
    pending = true;
    afterPageUnlock(align);
  }

  function rotate() {
    if (width === viewport.clientWidth) return;
    width = viewport.clientWidth;
    release();
    if (anchor === null) return;
    prepare?.(anchor);
    schedule();
  }

  window.addEventListener("scroll", remember, { passive: true });
  rails.forEach(rail => rail?.addEventListener("scroll", onRailScroll, { passive: true }));
  window.addEventListener("resize", rotate);
  const inputs = ["pointerdown", "wheel", "keydown", "touchstart", "touchmove"];
  inputs.forEach(type => window.addEventListener(type, resume, { capture: true, passive: true }));
  return () => {
    release();
    window.removeEventListener("scroll", remember);
    rails.forEach(rail => rail?.removeEventListener("scroll", onRailScroll));
    window.removeEventListener("resize", rotate);
    inputs.forEach(type => window.removeEventListener(type, resume, true));
  };
}
