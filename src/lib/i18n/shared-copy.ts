import { shared as en } from "./dictionaries/shared-en";
import { shared as sw } from "./dictionaries/shared-sw";
import type { Locale } from "./config";

const labels = { en, sw };
export function sharedCopy(locale: Locale) { return labels[locale]; }

/** The two real translations reserve the exact width of a persistent control. */
export function localeVariants(pick: (copy: typeof en) => string): string[] {
  return [...new Set([pick(en), pick(sw)])];
}
