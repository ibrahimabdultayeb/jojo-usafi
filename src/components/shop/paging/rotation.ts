import { useLayoutEffect, useRef, type RefObject } from "react";
import { keepOnRotation } from "@/lib/a11y/rotation";
import { afterPageUnlock, isPageLocked } from "@/lib/a11y/scroll-lock";
import { shopLayout } from "./layout";
import { shopViewport } from "./viewport";

type Anchor = { id: string; index: number };

/** A resize event already has the new column count. Sample while reading,
 * before rotation, and retain the family across a server page boundary. */
export function useReadingPlace(top: RefObject<HTMLElement | null>, from: number, perPage: number) {
  const anchor = useRef<Anchor | null>(null);
  useLayoutEffect(() => {
    const root = top.current?.parentElement;
    if (!root) return;
    const defaultSize = root.dataset.default;
    const cards = () => Array.from(root.querySelectorAll<HTMLElement>("[data-shop-grid]:not([inert] *) > [data-family]"));
    function read() {
      // A second turn can land between the incoming grid's mount and its
      // first placement. Keep the original family until placement or input.
      if (anchor.current) return anchor.current;
      if (!scrollY) return null;
      const items = cards();
      const mid = innerHeight / 2;
      const index = items.findIndex(el => {
        const rect = el.getBoundingClientRect();
        return rect.top <= mid + 16 && rect.bottom >= mid - 16;
      });
      return index < 0 ? null : { id: items[index].dataset.family!, index: from - 1 + index };
    }
    function place(saved: Anchor) {
      const item = cards().find(el => el.dataset.family === saved.id);
      if (!item || !item.offsetWidth || anchor.current?.id !== saved.id) return;
      // Use the active slice for automatic paging. With reduced motion WebKit
      // can still report the old hidden visibility for several frames after
      // the new 12/24 grid has its final geometry (and vice versa).
      if (defaultSize) {
        if (defaultSize !== (shopLayout.current() === "laptop" ? "24" : "12")) return;
      } else if (getComputedStyle(item).visibility === "hidden") return;
      const { top, height } = item.getBoundingClientRect();
      const y = Math.max(shopViewport().top + 8, (innerHeight - height) / 2);
      window.scrollBy({ top: top - y, behavior: "instant" });
      anchor.current = null;
    }
    const cancel = () => { if (!isPageLocked() && !history.state?.jojoPanel) anchor.current = null; };
    const inputs = ["pointerdown", "touchstart", "touchmove", "wheel", "keydown"];
    inputs.forEach(type => window.addEventListener(type, cancel, { capture: true, passive: true }));
    const stop = keepOnRotation(read, place, saved => { anchor.current = saved; }, [], shopLayout);
    let frame = 0;
    let live = true;
    // A new server slice replaces the original observer. Allow the new
    // grid to paint before placing the saved family, respecting new input.
    const saved = anchor.current;
    if (saved) afterPageUnlock(() => {
      if (live) frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => place(saved));
      });
    });
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      stop?.();
      inputs.forEach(type => window.removeEventListener(type, cancel, true));
    };
  }, [top, from, perPage]);
  return anchor;
}
