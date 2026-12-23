import { defaultLocale, type Locale } from "./config";
import { en, type Dictionary } from "./dictionaries/en";
import { sw } from "./dictionaries/sw";

export type { Dictionary };

const dictionaries: Record<Locale, Dictionary> = { en, sw };

/**
 * The copy for one language. Server components take the locale from their route
 * segment; client components take it from `useLocale()`.
 */
export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries[defaultLocale];
}
