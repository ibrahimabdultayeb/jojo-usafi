import { useLayoutEffect } from "react";

// Move only the sticky surface. Its space in the document stays reserved.
export function useHeaderScroll(pathname: string, checkout: boolean) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const phone = matchMedia("(width < 600px)");
    const preview = document.querySelector<HTMLElement>("[data-website-preview]");
    const measure = () => root.style.setProperty("--nav-preview", (preview?.offsetHeight ?? 0) + "px");
    const observer = preview && new ResizeObserver(measure);
    if (preview && observer) {
      measure();
      observer.observe(preview);
    }

    let last = window.scrollY;
    const show = () => {
      root.removeAttribute("data-nav-away");
      last = window.scrollY;
    };
    const frozen = () => document.querySelector('dialog[open], [aria-modal="true"]') ||
      document.activeElement?.matches("input, textarea, select, [contenteditable=true]");
    const scroll = () => {
      if (checkout || !phone.matches) return;
      const y = Math.max(0, Math.min(scrollY, root.scrollHeight - innerHeight));
      if (frozen()) {
        last = y;
        return;
      }
      if (y >= 80 && Math.abs(y - last) < 7) return;
      root.toggleAttribute("data-nav-away", y >= 80 && y > last);
      last = y;
    };
    const focus = (event: FocusEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.closest(".showroom-header") &&
          !target.closest('[aria-modal="true"]')) show();
    };
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("focusin", focus);
    phone.addEventListener("change", show);
    return () => {
      observer?.disconnect();
      root.style.removeProperty("--nav-preview");
      phone.removeEventListener("change", show);
      document.removeEventListener("focusin", focus);
      window.removeEventListener("scroll", scroll);
      show();
    };
  }, [pathname, checkout]);
}
