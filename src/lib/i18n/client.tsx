"use client";

import { createContext, use, useContext, useMemo, type ReactNode } from "react";
import { defaultLocale, localePath, type Locale } from "./config";
import type { StorefrontDictionary } from "./dictionaries/storefront-en";

type Words = StorefrontDictionary;
type LocaleValue = { locale: Locale; t: Words; path: (pathname: string) => string };
const LocaleContext = createContext<LocaleValue | null>(null);
const standalones: Partial<Record<Locale, Promise<Words>>> = {};

// Isolated cards may explicitly request a different language. Normal routes
// get their synchronous copy from their own locale's root entry.
function standalone(locale: Locale) {
  return standalones[locale] ??= (locale === "sw"
    ? import("./dictionaries/storefront-sw")
    : import("./dictionaries/storefront-en")).then(module => module.words);
}

export function LocaleProvider({ locale, words: provided, children }: {
  locale: Locale; words?: Words; children: ReactNode;
}) {
  const words = provided ?? use(standalone(locale));
  const value = useMemo(() => ({ locale, t: words, path: (p: string) => localePath(locale, p) }), [locale, words]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(requested?: Locale): LocaleValue {
  const current = useContext(LocaleContext);
  if (current && (!requested || current.locale === requested)) return current;
  const locale = requested ?? defaultLocale;
  return { locale, t: use(standalone(locale)), path: p => localePath(locale, p) };
}
