"use client";

import { useEffect, useState } from "react";
import { PendingContent } from "@/components/ui/Loader";
import { usePathname } from "next/navigation";
import { useLocale } from "@/lib/i18n/client";
import {
  LOCALE_STORAGE_KEY,
  localePath,
  localeShortName,
  locales,
  stripLocale,
  type Locale,
} from "@/lib/i18n/config";

/**
 * EN / SW switcher.
 *
 * Switching keeps the shopper on the page they were reading: the current path
 * is stripped of its language prefix and rebuilt in the other language, with the
 * query string (category, sort, search) carried across untouched. The cart is
 * stored against SKUs in `localStorage`, so it is language-independent and
 * survives the switch.
 */

const menuKey = "jojo-usafi.menu-locale";

export function consumeMenuReturn() {
  try {
    const destination = sessionStorage.getItem(menuKey);
    sessionStorage.removeItem(menuKey);
    return destination === location.pathname + location.search;
  } catch {
    return false;
  }
}

/** Remember the choice, then move to the same page in the chosen language. */
export function switchLocale(locale: Locale, pathname: string, fromMenu = false) {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // A blocked storage quota must never stop the shopper changing language.
  }
  const destination = localePath(locale, stripLocale(pathname)) + window.location.search;
  if (fromMenu) {
    try { sessionStorage.setItem(menuKey, destination); } catch { /* Storage is optional. */ }
  }
  // Each language has its own root layout, so this is a full navigation.
  if (stripLocale(pathname) === "/checkout") {
    // Changing language keeps the open step without adding a second Back stop.
    const step = /^#(step-[23]|received)$/.test(location.hash) ? location.hash : "";
    window.location.replace(destination + step);
  } else {
    window.location.assign(destination);
  }
}

/**
 * The control is the same size in both languages by construction: EN and SW are
 * both two characters, and each button is a fixed 44px minimum square. Nothing
 * needs reserving here — it is the labels *around* it that move it, which is
 * what `StableText` in the header prevents.
 */
export function LanguageSwitcher({
  className = "",
  anchor,
  fromMenu = false,
}: {
  className?: string;
  /** Names this control for the QA locale-stability comparison. */
  anchor?: string;
  fromMenu?: boolean;
}) {
  const { locale, t } = useLocale();
  const pathname = usePathname();
  const [changing, setChanging] = useState<Locale | null>(null);
  // A full locale navigation can restore this exact React tree from bfcache.
  useEffect(() => {
    const reset = () => setChanging(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  return (
    <div
      role="group"
      aria-label={t.language.switchLabel}
      data-qa-anchor={anchor}
      data-language-switch={fromMenu ? "menu" : "bar"}
      className={`items-center rounded-full bg-slate-100 p-1 ${className}`}
    >
      {locales.map((option) => {
        const active = option === locale;
        return (
          <button
            key={option}
            type="button"
            lang={option}
            onClick={() => { if (!active && !changing) { setChanging(option); try { switchLocale(option, pathname, fromMenu); } catch { setChanging(null); } } }}
            disabled={Boolean(changing)}
            aria-busy={changing === option}
            aria-label={localeShortName[option]}
            aria-pressed={active}
            // Phones/tablets restyle these (mobile-navigation.css) so the chosen
            // language looks selected while the other-language page loads.
            data-switching={changing === option || undefined}
            data-leaving={(changing && active) || undefined}
            className={`instant-action min-h-11 min-w-11 rounded-full px-3 text-xs font-black tracking-wide transition-colors ${
              active
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <PendingContent pending={changing === option}>{localeShortName[option]}</PendingContent>
          </button>
        );
      })}
    </div>
  );
}
