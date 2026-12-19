import type { Locale } from "@/lib/i18n";
import type { ProductBadge } from "./types";

/**
 * Presentation labels the catalogue attaches to products, in both languages.
 *
 * WHY THIS IS NOT IN THE DICTIONARIES. The catalogue is read once and cached
 * for every visitor in both languages (`queries.ts`), so the data layer must
 * stay locale-free. It stores the English label as a stable identifier; the
 * page picks the wording for its own locale at render time with `badgeLabel`.
 *
 * Product names are NOT here and are never translated: they are Product Master
 * data, shown as written (docs/I18N.md).
 *
 * KISWAHILI WORDING — REVIEWED IN CONTENT-08, at the Owner's request, as a
 * TEAM review in place of an external native speaker (not a native sign-off).
 * Both kept unchanged. They are singular forms, because a badge sits on ONE
 * product, and match the site's other wording for the same concept:
 *   bestSeller  "Inayouzwa zaidi" ← plural "Zinazouzwa zaidi" (home.bestSellers,
 *                                   and since CONTENT-08 the sort shop.sortFeatured)
 *   featured    "Imechaguliwa"    ← "Bidhaa zilizochaguliwa" (showroom-copy featured)
 * Glossary and reasons: docs/qa/CONTENT-08/kiswahili-review.md.
 * Change them here only; `npm run i18n:check` covers this module.
 */

const en = {
  bestSeller: "Best Seller",
  featured: "Featured",
};

const sw: typeof en = {
  bestSeller: "Inayouzwa Zaidi",
  featured: "Imechaguliwa",
};

export type BadgeLabelKey = keyof typeof en;

export const BADGE_LABELS: Readonly<Record<Locale, typeof en>> = { en, sw };

/**
 * The badge's wording for this page's language.
 *
 * A label this module does not know (for example "New" from the offline
 * catalogue build) is shown as given rather than guessed at.
 */
export function badgeLabel(badge: Pick<ProductBadge, "label">, locale: Locale): string {
  const key = (Object.keys(en) as BadgeLabelKey[]).find((candidate) => en[candidate] === badge.label);
  return key ? BADGE_LABELS[locale][key] : badge.label;
}
