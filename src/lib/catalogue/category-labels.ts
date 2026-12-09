import type { Locale } from "@/lib/i18n";

/**
 * Category names as shoppers see them, in both languages (CONTENT-07, UX-02 K-1).
 *
 * WHY THIS IS NOT IN THE DICTIONARIES. Same reason as badge labels
 * (`labels.ts`): the catalogue is read once and cached for every visitor in
 * both languages (`queries.ts`), so the data layer stays locale-free. It keeps
 * the Product Master's `category.name`; the page picks the wording for its own
 * locale at render time with `categoryLabel`, keyed by the category SLUG.
 *
 * ONE NAME PER CATEGORY PER LANGUAGE. The filter strip, breadcrumb, category
 * row, shop heading, footer and homepage tiles should all read this map, so a
 * shopper never sees one category under two names. The English matches the
 * footer and homepage tiles (sentence case, "Washroom"); the Product Master's
 * own spelling ("Laundry Care", "Washroom & Surface Care") stays in the data
 * and is the fallback. Reasons: docs/qa/CONTENT-07/answers.md, Q1.
 *
 * Slugs are the real ones (catalogue snapshot `generated/catalogue.json`, and
 * the slugs `Footer.tsx` / `Showroom.tsx` already key on). An unknown slug
 * shows the data's own `category.name` rather than a guess.
 *
 * KISWAHILI — FOR NATIVE REVIEW (CONTENT-07):
 *   laundry-care              "Kufulia"          reused from showroom-copy (footer, tile)
 *   washroom-and-surface-care "Bafuni"           reused from showroom-copy (footer, tile)
 *   housekeeping              "Usafi wa nyumba"  reused from showroom-copy (footer, tile)
 *   personal-care             "Kujitunza"        reused from showroom-copy (footer, tile)
 *   vehicle-care              "Usafi wa magari"  NEW — needs native review. Mirrors
 *                             "Usafi wa nyumba"; chosen over "Utunzaji wa magari",
 *                             which can read as mechanical servicing. The only
 *                             product line is Car Wash Shampoo.
 * The four reused words are now also shown as filter tabs, breadcrumbs and a
 * shop heading — the reviewer should confirm they read well there too.
 * Change wording here only; `npm run i18n:check` covers this module, and a test
 * keeps it equal to the showroom footer/tile words until those read from here.
 */

const en = {
  "laundry-care": "Laundry care",
  "washroom-and-surface-care": "Washroom",
  housekeeping: "Housekeeping",
  "personal-care": "Personal care",
  "vehicle-care": "Vehicle care",
};

const sw: typeof en = {
  "laundry-care": "Kufulia",
  "washroom-and-surface-care": "Bafuni",
  housekeeping: "Usafi wa nyumba",
  "personal-care": "Kujitunza",
  "vehicle-care": "Usafi wa magari",
};

export type CategorySlug = keyof typeof en;

export const CATEGORY_LABELS: Readonly<Record<Locale, typeof en>> = { en, sw };

/** True only for a slug this module names (never for inherited keys like "constructor"). */
export function isKnownCategorySlug(slug: string): slug is CategorySlug {
  return Object.prototype.hasOwnProperty.call(en, slug);
}

/**
 * The category's name for this page's language. A slug this module does not
 * know (a category added in the Sheet later) shows the data's own name.
 */
export function categoryLabel(category: { readonly slug: string; readonly name: string }, locale: Locale): string {
  return isKnownCategorySlug(category.slug) ? CATEGORY_LABELS[locale][category.slug] : category.name;
}
