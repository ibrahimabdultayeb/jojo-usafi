import { useRef, type TouchEvent } from "react";

export function useSwipeClose(close: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart(event: TouchEvent) {
      start.current = null;
      if (event.touches.length !== 1 || !matchMedia("(width < 1024px)").matches) return;
      // Scrolling a list back to the top must not dismiss its parent.
      for (let node = event.target as HTMLElement; node && node !== event.currentTarget; node = node.parentElement!) {
        if (node.scrollTop > 0) return;
      }
      const touch = event.touches[0];
      start.current = { x: touch.clientX, y: touch.clientY };
    },
    onTouchCancel() { start.current = null; },
    onTouchEnd(event: TouchEvent) {
      const from = start.current;
      start.current = null;
      if (!from || event.touches.length) return;
      const touch = event.changedTouches[0];
      const down = touch.clientY - from.y;
      if (down >= 80 && down > Math.abs(touch.clientX - from.x)) close();
    },
  };
}
