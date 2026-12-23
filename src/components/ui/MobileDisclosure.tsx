"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

const PHONE = "(max-width: 1023.98px)";

/**
 * Below 1024 px the content sits behind a 56 px header button (a fold, as in the approved
 * mobile redesign); at 1024 px and wider the button is hidden and the content is always
 * shown, exactly as before.
 *
 * It opens by itself, EVERY time, when a link or the address points inside it
 * (`/contact#report`, `#returns`, `#delivery-areas`):
 * - on arrival, including a client-side navigation that sets the address a frame late;
 * - on `hashchange` and back/forward (`popstate`);
 * - on a tap on any same-page link with that hash. This is the case the address alone
 *   misses: tapping `#report` again after closing the fold changes nothing in the address,
 *   and a Next link changes it with `pushState`, which fires no `hashchange`.
 * Then it brings the fold to the top of the screen (clear of the header) and moves focus to
 * its button, so the form is reached by touch, keyboard and screen reader alike.
 */
export function MobileDisclosure({ title, id, hashIds = [], className, defaultOpen = false, children }: {
  title: string;
  id?: string;
  hashIds?: string[];
  className?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const body = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const names = [...hashIds, ...(id ? [id] : [])];
    const phone = () => window.matchMedia(PHONE).matches;
    const reveal = (hash: string) => {
      // Laptops always show the content; the browser's own jump to the hash is right there.
      if (!names.includes(hash) || !phone()) return;
      setOpen(true);
      // Two frames: the body renders, then it is measured where it now is.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        root.current?.scrollIntoView({ block: "start", behavior: reduced ? "instant" : "smooth" });
        button.current?.focus({ preventScroll: true });
      }));
    };
    const fromAddress = () => reveal(decodeURIComponent(window.location.hash.slice(1)));
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement)) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || !url.hash) return;
      const hash = decodeURIComponent(url.hash.slice(1));
      // After the browser (or the router) has handled the tap and moved the address.
      if (names.includes(hash)) window.setTimeout(() => reveal(hash), 0);
    };
    fromAddress();
    const late = requestAnimationFrame(fromAddress);
    window.addEventListener("hashchange", fromAddress);
    window.addEventListener("popstate", fromAddress);
    document.addEventListener("click", onClick);
    return () => {
      cancelAnimationFrame(late);
      window.removeEventListener("hashchange", fromAddress);
      window.removeEventListener("popstate", fromAddress);
      document.removeEventListener("click", onClick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div id={id} ref={root} className={`sp-fold scroll-target ${className ?? ""}`}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={body}
        onClick={() => setOpen((v) => !v)}
        className={`flex min-h-14 w-full items-center justify-between gap-3 text-left text-base leading-snug font-semibold text-(--shop-ink) focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--shop-ink) lg:hidden ${open ? "border-b border-(--shop-line)" : ""}`}
      >
        <span>{title}</span>
        <Icon name="chevronDown" className={`size-5 shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </button>
      <div id={body} className={open ? "sp-fold-body sp-enter max-lg:pt-3 max-lg:pb-4" : "max-lg:hidden"}>{children}</div>
    </div>
  );
}
