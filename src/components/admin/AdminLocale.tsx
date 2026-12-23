"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { localeTag, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n";
import { LocaleProvider, useLocale } from "@/lib/i18n/client";
import { readAdminLocale } from "@/lib/admin/locale-cookie";

/**
 * The admin's language for client components (ADMIN-I18N).
 *
 * It feeds the storefront's own `LocaleProvider`, so `useLocale()` (and
 * `useAdminCopy()` below) answer in the admin's language everywhere inside the
 * workspace. The server's choice (the cookie) arrives as `locale`; a `?lang=` in
 * the address wins and is remembered, because the layout is not re-rendered on
 * in-app navigation and would otherwise keep the language it first had.
 * `<html lang>` follows too.
 */
export function AdminLocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const asked = readAdminLocale(useSearchParams()?.get("lang"));
  const [remembered, setRemembered] = useState<Locale>(locale);
  if (asked && asked !== remembered) setRemembered(asked);
  const active = asked ?? remembered;
  useEffect(() => { document.documentElement.lang = localeTag[active]; }, [active]);
  return <LocaleProvider locale={active} words={getDictionary(active)}>{children}</LocaleProvider>;
}

/** The admin's language. */
export function useAdminLocale(): Locale {
  return useLocale().locale;
}

/** The dictionary in the admin's language. */
export function useAdminCopy() {
  return getDictionary(useAdminLocale());
}

/** Staff-only consumers can also read the workspace sections of the dictionary. */
export function useAdminLocaleValue() {
  const value = useLocale();
  return { ...value, t: getDictionary(value.locale) };
}
