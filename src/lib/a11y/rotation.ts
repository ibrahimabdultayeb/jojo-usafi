import { afterPageUnlock } from "./scroll-lock";

/**
 * A resize event already sees the new layout. Remember the reading position
 * while scrolling, then make one instant correction after the breakpoint and
 * React have both settled. Height-only browser chrome changes are irrelevant.
 */
export function keepOnRotation<T>(
  read: () => T | null,
  place: (anchor: T) => void,
  prepare?: (anchor: T) => void,
  rail?: Element | null,
) {
  if (!navigator.maxTouchPoints) return;
  const viewport = document.documentElement;
  let width = viewport.clientWidth;
  let anchor = read();
  let frame = 0;
  let timer = 0;
  let pending = false;
  let restoredY: number | undefined;

  const remember = () => {
    if (pending || width !== viewport.clientWidth || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (width === viewport.clientWidth) anchor = read();
    });
  };
  const onScroll = () => {
    // Keep the original item on an immediate round trip through a wider row.
    if (scrollY !== restoredY) remember();
  };
  const cancel = () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    timer = frame = 0;
    pending = false;
  };
  const resume = () => {
    if (document.documentElement.style.overflow === "hidden") return;
    restoredY = undefined;
    if (pending) cancel();
  };
  const rotate = () => {
    if (width === viewport.clientWidth) return;
    width = viewport.clientWidth;
    cancel();
    if (!anchor) return remember();
    pending = true;
    prepare?.(anchor);
    afterPageUnlock(() => {
      if (!pending || timer) return;
      // A mobile browser can report an intermediate width and old column
      // heights for several frames while recalculating its viewport.
      timer = window.setTimeout(() => {
        frame = requestAnimationFrame(() => {
          width = viewport.clientWidth;
          if (anchor) place(anchor);
          restoredY = scrollY;
          cancel();
        });
      }, 120);
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  rail?.addEventListener("scroll", remember, { passive: true });
  window.addEventListener("resize", rotate);
  const inputs = ["pointerdown", "wheel", "keydown", "touchmove"];
  inputs.forEach(type => window.addEventListener(type, resume, { capture: true, passive: true }));
  return () => {
    cancel();
    window.removeEventListener("scroll", onScroll);
    rail?.removeEventListener("scroll", remember);
    window.removeEventListener("resize", rotate);
    inputs.forEach(type => window.removeEventListener(type, resume, true));
  };
}
