/**
 * One document lock shared by all modal surfaces. Keep the document in
 * normal flow so sticky sections and scroll observers retain their position.
 */
type Lock = { surface: HTMLElement };
const locks: Lock[] = [];
let restore: (() => void) | undefined;
let pendingAnchor: { value: string; frame: number } | undefined;
const pending = new Set<() => void>();

/** A navigation can request a scroll while a sheet is still sliding out. */
export function afterPageUnlock(action: () => void) {
  if (restore) pending.add(action);
  else action();
}

export function isTopModal(surface: HTMLElement) {
  return locks.at(-1)?.surface === surface;
}

// A listbox can be portalled outside its owning dialog (e.g. Glide Select).
// It may consume input, but never acquires a page lock of its own.
function boundary(target: Element) {
  const modal = locks.at(-1)?.surface;
  if (!modal || modal.contains(target)) return modal;
  const list = target.closest('[role="listbox"][id]');
  if (list && modal.querySelector(`[aria-controls="${CSS.escape(list.id)}"]`)) return list;
  return null;
}

function canScroll(target: EventTarget | null, dx: number, dy: number) {
  if (!(target instanceof Element)) return false;
  const limit = boundary(target);
  if (!limit) return false;
  const vertical = Math.abs(dy) >= Math.abs(dx);
  const delta = vertical ? dy : dx;
  for (let node: Element | null = target; node; node = node.parentElement) {
    const range = vertical ? node.scrollHeight - node.clientHeight : node.scrollWidth - node.clientWidth;
    if (range > 0) {
      const style = getComputedStyle(node);
      const overflow = vertical ? style.overflowY : style.overflowX;
      if (overflow === "auto" || overflow === "scroll") {
        const position = vertical ? node.scrollTop : node.scrollLeft;
        // Scroll offsets can be fractional even though the range is rounded.
        if (delta < 0 ? position > 0 : position < range - 0.5) return true;
      }
    }
    if (node === limit) break;
  }
  return false;
}

function onWheel(event: WheelEvent) {
  if (event.ctrlKey || !event.cancelable) return; // Trackpad pinch.
  if (!canScroll(event.target, event.deltaX, event.deltaY)) event.preventDefault();
}

const directions: Record<string, [number, number]> = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  PageUp: [0, -1], PageDown: [0, 1], Home: [0, -1], End: [0, 1], " ": [0, 1],
};

function onKey(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
  const direction = directions[event.key];
  if (!direction) return;
  const target = event.target;
  if (target instanceof Element && boundary(target)) {
    if (target.closest('input, textarea, select, [contenteditable="true"], [role="combobox"]')) return;
    if (event.key === " " && target.closest('button, [role="button"], summary')) return;
  }
  const [dx, dy] = direction;
  if (!canScroll(target, dx, event.key === " " && event.shiftKey ? -1 : dy)) event.preventDefault();
}

function freezePage() {
  const root = document.documentElement;
  const style = root.style;
  const overflowAnchor = pendingAnchor?.value ?? style.overflowAnchor;
  if (pendingAnchor) {
    cancelAnimationFrame(pendingAnchor.frame);
    pendingAnchor = undefined;
  }
  const { overflowX, overflowY, overscrollBehaviorX, overscrollBehaviorY, paddingRight, scrollbarGutter } = style;
  const { scrollX, scrollY } = window;
  const url = location.href;
  // Measure before changing overflow. A layout read between hiding a classic
  // scrollbar and replacing its space can reflow and re-anchor the page.
  const gutter = window.innerWidth - root.getBoundingClientRect().width;
  const padding = parseFloat(getComputedStyle(root).paddingRight);
  // WebKit sizes media queries without a classic scrollbar. Hiding it would
  // widen every breakpoint by the gutter (1016px becomes 1024px), switching
  // the page behind the panel, and the header's search sheet, to the laptop
  // layout. There, keep the scrollbar and hold the position instead.
  const keepScrollbar = gutter > 0 && typeof matchMedia === "function"
    && matchMedia(`(max-width: ${window.innerWidth - gutter / 2}px)`).matches;

  // Ignore late layout changes behind the overlay (e.g. Shop's sticky toolbar).
  style.overflowAnchor = "none";
  style.overscrollBehavior = "none";
  if (!keepScrollbar) {
    style.overflow = "hidden";
    style.scrollbarGutter = "auto";
    if (gutter > 0) style.paddingRight = `${padding + gutter}px`;
  }
  // Cancel any smooth scroll at the original offset before the next paint.
  window.scrollTo({ left: scrollX, top: scrollY, behavior: "instant" });
  // With the scrollbar kept, wheel, touch and keys are still refused below.
  // A drag on the scrollbar itself snaps back before it paints, unless a
  // router has already moved to a new page or result.
  const hold = () => {
    if (location.href === url && (window.scrollX !== scrollX || window.scrollY !== scrollY)) {
      window.scrollTo({ left: scrollX, top: scrollY, behavior: "instant" });
    }
  };
  if (keepScrollbar) window.addEventListener("scroll", hold, { passive: true });

  // Older iOS can pan a locked viewport. Only let a single finger move a
  // scroller with room in that direction. Leave multi-touch to native zoom.
  let last: Touch | undefined;
  const start = (event: TouchEvent) => {
    last = event.touches.length === 1 ? event.touches[0] : undefined;
  };
  const move = (event: TouchEvent) => {
    const previous = last;
    start(event);
    if (!last || !event.cancelable || (window.visualViewport?.scale ?? 1) > 1) return;
    if (!previous || !canScroll(event.target, previous.clientX - last.clientX, previous.clientY - last.clientY)) {
      event.preventDefault();
    }
  };
  // Browsers also send a click after a mouse drag on the same backdrop.
  // Suppress just that click, never a tap or keyboard activation.
  let press: PointerEvent | undefined;
  const down = (event: PointerEvent) => { press = event; };
  const click = (event: MouseEvent) => {
    const from = press;
    press = undefined;
    if (!from || !event.detail || Math.hypot(from.clientX - event.clientX, from.clientY - event.clientY) < 6) return;
    const surface = locks.at(-1)?.surface;
    if (surface && event.target instanceof Element && (event.target === surface || !boundary(event.target))) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  document.addEventListener("pointerdown", down, true);
  document.addEventListener("click", click, true);
  document.addEventListener("touchstart", start, { capture: true, passive: true });
  document.addEventListener("touchmove", move, { capture: true, passive: false });
  document.addEventListener("wheel", onWheel, { capture: true, passive: false });
  document.addEventListener("keydown", onKey);

  return () => {
    document.removeEventListener("pointerdown", down, { capture: true });
    document.removeEventListener("click", click, { capture: true });
    document.removeEventListener("touchstart", start, { capture: true });
    document.removeEventListener("touchmove", move, { capture: true });
    document.removeEventListener("wheel", onWheel, { capture: true });
    document.removeEventListener("keydown", onKey);
    if (keepScrollbar) window.removeEventListener("scroll", hold);
    Object.assign(style, { overflowX, overflowY, overscrollBehaviorX, overscrollBehaviorY, paddingRight, scrollbarGutter });
    // WebKit can apply a late scroll anchor as the scrollbar returns. Restore
    // scrolling now, but wait for that layout before re-enabling anchoring.
    const frame = requestAnimationFrame(() => {
      style.overflowAnchor = overflowAnchor;
      pendingAnchor = undefined;
    });
    pendingAnchor = { value: overflowAnchor, frame };
    // A router may already have moved to a new page or applied a filter.
    if (location.href === url && (window.scrollX !== scrollX || window.scrollY !== scrollY)) {
      window.scrollTo({ left: scrollX, top: scrollY, behavior: "instant" });
    }
  };
}

/** Each owner gets an idempotent release, including out-of-order unmounts. */
export function lockPageScroll(surface: HTMLElement) {
  const lock = { surface };
  restore ??= freezePage();
  locks.push(lock);
  return () => {
    const index = locks.indexOf(lock);
    if (index < 0) return;
    locks.splice(index, 1);
    // React runs layout cleanups before mounting the replacement dialog.
    // Keep one uninterrupted lock across that commit (menu to search/cart).
    if (!locks.length) queueMicrotask(() => {
      if (locks.length) return;
      restore?.();
      restore = undefined;
      const actions = Array.from(pending);
      pending.clear();
      actions.forEach(action => action());
    });
  };
}
