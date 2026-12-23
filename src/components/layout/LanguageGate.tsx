"use client";

import { useModalScrollLock } from "@/lib/a11y/use-modal-scroll-lock";
import Image from "next/image";
import { createPortal } from "react-dom";
import { containModal, focusContent } from "@/lib/a11y/modal-focus";
import { Icon } from "@/components/ui/Icon";
import { InlineLoader } from "@/components/ui/Loader";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { switchLocale } from "@/components/layout/LanguageSwitcher";
import { useLocale } from "@/lib/i18n/client";
import {
  LOCALE_STORAGE_KEY,
  sharedCopy,
  isLocale,
  localeName,
  locales,
  type Locale,
} from "@/lib/i18n";
import styles from "./LanguageGate.module.css";

/**
 * First-visit language chooser, and the remembered preference.
 *
 * Rules:
 *   - No stored preference → ask once, on the first page of the visit.
 *   - Stored preference that differs from the page being viewed → honour it
 *     once per session, then get out of the way. Navigating inside the site
 *     never redirects, so a shopper who switches language mid-visit stays put.
 *   - A shared link always wins over a stored preference after that first hop,
 *     because the URL is an explicit request for a language.
 *
 * Nothing renders on the server: the choice lives in `localStorage`, so the
 * dialog only appears after mount and cannot cause a hydration mismatch.
 */

const SESSION_APPLIED_KEY = "jojo-usafi.locale.applied.v1";

export function LanguageGate() {
  const { locale } = useLocale();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let stored: string | null = null;
    let applied: string | null = null;
    try {
      stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      applied = window.sessionStorage.getItem(SESSION_APPLIED_KEY);
    } catch {
      // Storage blocked: fall through and simply show the page as requested.
      return;
    }

    if (stored && isLocale(stored)) {
      if (stored !== locale && !applied) {
        try {
          // Set the guard BEFORE navigating so this can never loop.
          window.sessionStorage.setItem(SESSION_APPLIED_KEY, "1");
        } catch {
          return;
        }
        switchLocale(stored, pathname);
        return;
      }
      try {
        window.sessionStorage.setItem(SESSION_APPLIED_KEY, "1");
      } catch {
        // Nothing to do — the preference simply is not remembered this session.
      }
      if (document.activeElement === document.body) focusContent();
      return;
    }

    setOpen(true);
  }, [locale, pathname]);

  return <LanguageChooser open={open} onClose={() => setOpen(false)} />;
}

type ChooserProps = { onClose: () => void; fromMenu?: boolean };

export function LanguageChooser({ open, ...props }: ChooserProps & { open: boolean }) {
  return open ? <OpenChooser {...props} /> : null;
}

function OpenChooser({ onClose, fromMenu = false }: ChooserProps) {
  const { locale, t } = useLocale();
  const pathname = usePathname();
  const [changing, setChanging] = useState<Locale | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  useModalScrollLock(dialog, true, onClose);
  useLayoutEffect(() => {
    const card = dialog.current;
    const layer = card?.parentElement;
    if (!card || !layer) return;

    const viewport = window.visualViewport;
    function fitViewport() {
      if (!viewport || !layer) return;
      layer.style.width = `${viewport.width}px`;
      layer.style.height = `${viewport.height}px`;
      layer.style.left = `${viewport.offsetLeft}px`;
      layer.style.top = `${viewport.offsetTop}px`;
    }
    fitViewport();
    viewport?.addEventListener("resize", fitViewport);
    viewport?.addEventListener("scroll", fitViewport);

    // Start at the bilingual prompt, with neither language preselected.
    const restoreFocus = containModal(card, card);
    const enter = animateChooser(layer, card, false);
    return () => {
      enter.cancel();
      viewport?.removeEventListener("resize", fitViewport);
      viewport?.removeEventListener("scroll", fitViewport);
      restoreFocus();
    };
  }, []);

  // A full locale navigation can restore this exact React tree from bfcache.
  useEffect(() => {
    const reset = () => setChanging(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  function choose(chosen: Locale) {
    const card = dialog.current;
    if (changing || !card?.parentElement) return;
    setChanging(chosen);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, chosen);
      window.sessionStorage.setItem(SESSION_APPLIED_KEY, "1");
    } catch {
      // Carry on: the shopper still gets the language they asked for.
    }
    if (chosen === locale) {
      const exit = animateChooser(card.parentElement, card, true);
      exit.onfinish = () => {
        onClose();
        setChanging(null);
      };
      return;
    }
    // A different locale replaces the document. Keep progress visible
    // until it arrives, without delaying navigation for an animation.
    try { switchLocale(chosen, pathname, fromMenu ? true : undefined); } catch { setChanging(null); }
  }


  const other = locale === "en" ? "sw" : "en";
  const secondary = sharedCopy(other).language;
  return createPortal(
    <div className={styles.layer}>
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="language-chooser-title"
        className={styles.card}
        onKeyDown={(event) => {
          if (event.key === "Escape") choose(locale);
        }}
        onFocus={(event) => {
          // The shared trap wraps focus with preventScroll. Reveal the
          // focused row within a short card, including on Shift+Tab.
          if (event.target !== event.currentTarget) {
            event.target.scrollIntoView({ block: "nearest", behavior: "instant" });
          }
        }}
      >
        <Image src="/showroom/jojo-usafi.webp" alt="Jojo Usafi" width={60} height={60} className={styles.logo} />
        <h2 id="language-chooser-title" lang={locale} className={styles.title}>
          {t.language.chooserTitle}
        </h2>
        <p lang={other} className={styles.subtitle}>{secondary.chooserTitle}</p>

        <div className={styles.choices} data-language-switch={fromMenu ? "chooser" : undefined}>
          {locales.map((option) => {
            const pending = changing === option && option !== locale;
            return (
              <button
                key={option}
                type="button"
                lang={option}
                aria-pressed={fromMenu ? option === locale : undefined}
                onClick={() => choose(option)}
                disabled={changing !== null}
                aria-busy={pending}
                className={`instant-action ${styles.choice}`}
              >
                <span>
                  <span className={styles.name}>{localeName[option]}</span>
                  {option === "en" ? t.language.continueEnglish : t.language.continueSwahili}
                </span>
                <span className={styles.cue}>
                  {pending ? <InlineLoader /> : <Icon name="arrowRight" width={20} height={20} />}
                </span>
              </button>
            );
          })}
        </div>

        <p className={styles.note}>
          <span lang={locale}>{t.language.chooserNote}</span>
          <span lang={other}>{secondary.chooserNote}</span>
        </p>
      </div>
    </div>,
    document.body,
  );
}

function animateChooser(layer: HTMLElement, card: HTMLElement, closing: boolean) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
    || document.documentElement.hasAttribute("data-showroom-reduced");
  const timing: KeyframeAnimationOptions = {
    duration: 200,
    easing: closing ? "ease-in" : "ease-out",
    fill: closing ? "forwards" : "none",
  };
  if (!reduced) {
    card.animate({ scale: closing ? [1, 0.975] : [0.975, 1] }, timing);
  }
  return layer.animate({ opacity: closing ? [1, 0] : [0, 1] }, timing);
}
