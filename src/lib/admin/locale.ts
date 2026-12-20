import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { defaultLocale, getDictionary, type Dictionary, type Locale } from "@/lib/i18n";
import { ADMIN_LOCALE_COOKIE, readAdminLocale } from "./locale-cookie";

/**
 * The admin's language on the server: pages, layouts and server actions.
 *
 * `src/middleware.ts` writes `?lang=` into the cookie on the same request, so a
 * page opened with `?lang=sw` and a page reached later without it agree.
 *
 * Outside a request (unit tests calling a server action directly) there is no
 * cookie to read, so the answer is English, exactly as before. Next's own
 * signals (dynamic rendering, redirects) are passed through untouched.
 */
export async function adminLocale(): Promise<Locale> {
  try {
    return readAdminLocale((await cookies()).get(ADMIN_LOCALE_COOKIE)?.value) ?? defaultLocale;
  } catch (error) {
    unstable_rethrow(error);
    return defaultLocale;
  }
}

/** The dictionary in the admin's language. */
export async function adminCopy(): Promise<Dictionary> {
  return getDictionary(await adminLocale());
}
