"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { lockPageScroll } from "./scroll-lock";

/** Pass the actual visible lifetime, including any exit transition. */
export function useModalScrollLock(
  ref: RefObject<HTMLElement | null>,
  present: boolean,
  dismiss: () => void,
) {
  const pathname = usePathname();
  const previous = useRef(pathname);
  const close = useRef(dismiss);
  useLayoutEffect(() => {
    close.current = dismiss;
    if (present && previous.current !== pathname) close.current();
    previous.current = pathname;
  }, [dismiss, pathname, present]);

  useLayoutEffect(() => {
    const surface = ref.current;
    if (!present || !surface) return;
    let release = lockPageScroll(surface);
    const back = () => close.current();
    const hide = () => release();
    const show = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      // The browser may have frozen an open React tree. Keep it protected
      // until its close commits, even if the page never unmounted.
      release();
      release = lockPageScroll(surface);
      close.current();
    };
    window.addEventListener("popstate", back);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    return () => {
      window.removeEventListener("popstate", back);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
      release();
    };
  }, [present, ref]);
}
