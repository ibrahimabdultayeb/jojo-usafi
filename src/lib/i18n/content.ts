import type { Locale } from "./config";

/**
 * WHICH LANGUAGE'S TEXT TO SHOW — the one rule for catalogue text that exists
 * per language (today: `product_content.description`; tomorrow anything else
 * stored as `{ en, sw }`). Owner: Content & Localisation. SEO reviews every
 * change, because JSON-LD and page metadata use the same rule.
 * Agreed in docs/qa/CONTENT-04/response.md §1, documented in docs/I18N.md.
 *
 *   Kiswahili page:  approved SW  →  approved EN  →  nothing
 *   English page:    approved EN  →  nothing        (Kiswahili is never shown)
 *
 * Blank, empty or whitespace-only text counts as absent. Nothing is generated,
 * composed or machine-translated here, ever — an empty slot stays empty.
 *
 * The four conditions that come with the rule:
 *   1. MARK THE FALLBACK. The result carries the `locale` the text is really
 *      in. When it differs from the page (English shown on a Kiswahili page),
 *      the element must carry `lang="en"` so screen readers and search engines
 *      read it as English. No visible "in English" label is added.
 *   2. WHOLE FIELD, PER FIELD. A field comes entirely from one language — never
 *      sentences mixed from two, never a partial Kiswahili text topped up with
 *      English. Each field (description, name, …) is resolved on its own.
 *   3. NO KISWAHILI WITHOUT ENGLISH. Kiswahili text is only written as the
 *      counterpart of approved English that says the same facts. (A process
 *      rule; this function enforces its visible half: SW never on EN pages.)
 *   4. STALENESS IS A PROCESS RULE. If the English is corrected after the
 *      Kiswahili was approved, the Kiswahili is re-checked or cleared. This
 *      function does not compare dates; it trusts that what it is given is
 *      approved.
 *
 * Pure: no database, no React, no `server-only` — safe in server pages, client
 * views and the SEO builder alike.
 */

/** Text per language, present only once a person approved it. */
export type LocalisedText = { readonly en?: string | null; readonly sw?: string | null };

/** The text to show, and the language it is actually written in. */
export type ResolvedText = { text: string; locale: Locale };

const clean = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

/**
 * Resolve one field for one page language. Returns `null` when nothing
 * approved exists — render nothing, never a placeholder.
 */
export function resolveLocalised(text: LocalisedText, locale: Locale): ResolvedText | null {
  const own = clean(text[locale]);
  if (own) return { text: own, locale };
  const english = clean(text.en);
  return english ? { text: english, locale: "en" } : null;
}
