import type { Locale } from "@/lib/i18n/config";

/**
 * The staff admin's language (ADMIN-I18N).
 *
 * The admin lives outside the storefront's `/sw` route tree, so its language is a
 * choice the staff member makes, not part of the address. `?lang=sw` or `?lang=en`
 * on any admin page picks it; `src/middleware.ts` then remembers it in this cookie,
 * so every later page, server action and toast follows without the parameter.
 *
 * No `next/headers` here: the middleware imports this file too.
 */
export const ADMIN_LOCALE_COOKIE = "jojo_admin_lang";

/** A year: the choice belongs to the person on this device, not to the session. */
export const ADMIN_LOCALE_MAX_AGE = 60 * 60 * 24 * 365;

/** `sw` or `en` from a query value or cookie value; anything else is no choice. */
export function readAdminLocale(value: string | null | undefined): Locale | null {
  return value === "sw" || value === "en" ? value : null;
}
