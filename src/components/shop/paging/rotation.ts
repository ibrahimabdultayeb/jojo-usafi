import { useLayoutEffect, useRef, type RefObject } from "react";
import { keepOnRotation } from "@/lib/a11y/rotation";
import { afterPageUnlock } from "@/lib/a11y/scroll-lock";
import { shopViewport } from "./viewport";

type Anchor = { id: string; index: number };

/** A resize event already has the new column count. Sample while reading,
 * before rotation, and retain the family across a server page boundary. */
export function useReadingPlace(top: RefObject<HTMLElement | null>, from: number, perPage: number) {
  const anchor = useRef<Anchor | null>(null);
  useLayoutEffect(() => {
    const root = top.current?.parentElement;
    if (!root) return;
    const cards = () => Array.from(root.querySelectorAll<HTMLElement>("[data-shop-grid]:not([inert] *) > [data-family]"));
    function read() {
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
      // A slow 24-to-12 (or 12-to-24) request leaves the old grid in
      // layout but hidden. Keep the anchor for the incoming server page.
      if (getComputedStyle(item).visibility === "hidden") return;
      const { top, height } = item.getBoundingClientRect();
      const y = Math.max(shopViewport().top + 8, (innerHeight - height) / 2);
      window.scrollBy({ top: top - y, behavior: "instant" });
      anchor.current = null;
    }
    const cancel = () => { if (!history.state?.jojoPanel) anchor.current = null; };
    const inputs = ["pointerdown", "touchmove", "wheel", "keydown"];
    inputs.forEach(type => window.addEventListener(type, cancel, { capture: true, passive: true }));
    const stop = keepOnRotation(read, place, saved => { anchor.current = saved; });
    let timer = 0;
    let live = true;
    // The original slice may unmount before keepOnRotation's timer fires.
    const saved = anchor.current;
    if (saved) afterPageUnlock(() => {
      if (live) timer = window.setTimeout(() => place(saved), 120);
    });
    return () => {
      live = false;
      clearTimeout(timer);
      stop?.();
      inputs.forEach(type => window.removeEventListener(type, cancel, true));
    };
  }, [top, from, perPage]);
  return anchor;
}
