import { afterPageUnlock, isPageLocked } from "./scroll-lock";

// The screen can turn even when a split view stays narrow. The window can
// also resize (zoom, keyboard, browser chrome) without the screen turning.
function landscape() {
  const { screen } = window;
  if (screen.orientation?.type) return screen.orientation.type.startsWith("landscape");
  // Older iOS Safari can report portrait screen dimensions in both positions.
  if (typeof window.orientation === "number") return Math.abs(window.orientation) === 90;
  return screen.width > screen.height;
}

/**
 * Keep the pre-turn item across intermediate layouts and an immediate return
 * through a wider row. A responsive grid can also opt into restoration
 * when a window resize changes its layout without turning the screen.
 */
export function keepOnRotation<T>(
  read: () => T | null,
  place: (anchor: T) => void,
  prepare?: (anchor: T) => void,
  rails: (Element | null)[] = [],
  layout?: { current: () => string; subscribe: (changed: () => void) => () => void },
) {
  if (!layout && !navigator.maxTouchPoints && !matchMedia("(any-pointer: coarse)").matches) return;
  const { screen } = window;
  let wide = landscape();
  let band = layout?.current();
  let inputWidth: number | undefined;
  let { width, height } = screen;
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

  function changed() {
    // WebKit can report the new orientation, then a swipe, then the grid
    // breakpoint. Accept that last update at the shopper's chosen width
    // without starting a second correction. Still detect a real turn below.
    const current = layout?.current();
    if (inputWidth !== undefined) {
      if (window.innerWidth === inputWidth) band = current;
      else inputWidth = undefined;
    }
    // A staged turn can cross the grid breakpoint before the orientation
    // label flips. Look for opposing changes to the two screen dimensions.
    // A browser resize changes the window, zoom scales both axes together.
    return band !== current || wide !== landscape() ||
      (screen.width > width && screen.height < height) ||
      (screen.width < width && screen.height > height);
  }

  function sampleScreen() {
    band = layout?.current();
    wide = landscape();
    width = screen.width;
    height = screen.height;
  }

  function release() {
    cancelAnimationFrame(frame);
    frame = 0;
    pending = false;
    restoredY = undefined;
    observer.disconnect();
  }

  function remember() {
    // WebKit can deliver a rail scroll in landscape and coalesce two
    // resizes into a single portrait event. Observe both turns.
    if (changed()) return rotate();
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
    if (changed()) return rotate();
    if (restoredY === scrollY && rails.some((rail, i) => rail?.scrollLeft !== restoredLeft[i])) {
      schedule();
    } else {
      remember();
    }
  }

  function resume() {
    if (isPageLocked()) return;
    // Input can arrive after layout changed but before resize was dispatched.
    if (changed() || pending || restoredY !== undefined) {
      release();
      sampleScreen();
      anchor = read();
    }
    if (layout) inputWidth = window.innerWidth;
  }

  function align() {
    if (!pending || frame || anchor === null) return;
    // Let the media-query listeners and React commit. Watch actual layout
    // changes instead of guessing how many milliseconds a slow device needs.
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (changed()) return rotate();
        if (isPageLocked()) return afterPageUnlock(align);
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
    if (!changed()) return;
    sampleScreen();
    inputWidth = undefined;
    release();
    if (anchor === null) return;
    prepare?.(anchor);
    schedule();
  }

  window.addEventListener("scroll", remember, { passive: true });
  rails.forEach(rail => rail?.addEventListener("scroll", onRailScroll, { passive: true }));
  // WebKit can dispatch resize before existing media queries report their new values.
  const unsubscribe = layout?.subscribe(rotate);
  window.addEventListener("resize", rotate);
  screen.orientation?.addEventListener("change", rotate);
  window.addEventListener("orientationchange", rotate);
  const inputs = ["pointerdown", "wheel", "keydown", "touchstart", "touchmove"];
  inputs.forEach(type => window.addEventListener(type, resume, { capture: true, passive: true }));
  return () => {
    release();
    window.removeEventListener("scroll", remember);
    rails.forEach(rail => rail?.removeEventListener("scroll", onRailScroll));
    unsubscribe?.();
    window.removeEventListener("resize", rotate);
    screen.orientation?.removeEventListener("change", rotate);
    window.removeEventListener("orientationchange", rotate);
    inputs.forEach(type => window.removeEventListener(type, resume, true));
  };
}
