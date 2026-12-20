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
 * KISWAHILI — REVIEWED IN CONTENT-08, at the Owner's request, as a TEAM review
 * in place of an external native speaker (not a native sign-off). All five
 * kept unchanged, including in their new places (filter tabs, breadcrumbs,
 * shop heading):
 *   laundry-care              "Kufulia"          same as showroom-copy (footer, tile)
 *   washroom-and-surface-care "Bafuni"           same as showroom-copy (footer, tile)
 *   housekeeping              "Usafi wa nyumba"  same as showroom-copy (footer, tile)
 *   personal-care             "Kujitunza"        same as showroom-copy (footer, tile)
 *   vehicle-care              "Usafi wa magari"  added in CONTENT-07. Mirrors
 *                             "Usafi wa nyumba"; chosen over "Utunzaji wa magari",
 *                             which can read as mechanical servicing. The only
 *                             product line is Car Wash Shampoo.
 * Glossary and reasons: docs/qa/CONTENT-08/kiswahili-review.md.
 * Change wording here only; `npm run i18n:check` covers this module, and a test
 * keeps it equal to the showroom footer/tile words until those read from here.
 */

const en = {
  "laundry-care": "Laundry Care",
  "washroom-and-surface-care": "Washroom",
  housekeeping: "Housekeeping",
  "personal-care": "Personal Care",
  "vehicle-care": "Vehicle Care",
};

const sw: typeof en = {
  "laundry-care": "Kufulia",
  "washroom-and-surface-care": "Bafuni",
  housekeeping: "Usafi Wa Nyumba",
  "personal-care": "Kujitunza",
  "vehicle-care": "Usafi Wa Magari",
};

/**
 * One-line category subtitles shown under the shop heading (AUDIT2 item 4).
 * The Product Master's own English `blurb` stays the fallback for unknown slugs.
 */
const blurbEn: typeof en = {
  "laundry-care": "Liquid detergents and fabric softeners for machine and hand wash.",
  "washroom-and-surface-care": "Toilet cleaners, tile cleaners and surface care.",
  housekeeping: "Multipurpose detergents, dishwashing and floor care.",
  "personal-care": "Shower gels, handwash and everyday body care.",
  "vehicle-care": "Shampoo for washing cars and bikes.",
};

const blurbSw: typeof en = {
  "laundry-care": "Sabuni za maji na vilainisha nguo kwa kufua kwa mashine na kwa mkono.",
  "washroom-and-surface-care": "Visafishaji vya choo, vigae na sehemu mbalimbali.",
  housekeeping: "Sabuni za matumizi mengi, za kuosha vyombo na za kusafisha sakafu.",
  "personal-care": "Jeli za kuoga, sabuni za kunawa mikono na bidhaa za kila siku za mwili.",
  "vehicle-care": "Shampoo ya kuosha magari na pikipiki.",
};

/** Subtitle for the category on this page's language (falls back to the data's `blurb`). */
export function categoryBlurb(category: { readonly slug: string; readonly blurb: string }, locale: Locale): string {
  if (!isKnownCategorySlug(category.slug)) return category.blurb;
  return (locale === "sw" ? blurbSw : blurbEn)[category.slug];
}

/**
 * Brand taglines in the catalogue are category names in English ("Personal Care").
 * Show them in the page's language; anything unrecognised is shown as given.
 */
const TAGLINE_SLUGS: Readonly<Record<string, CategorySlug>> = {
  "Laundry Care": "laundry-care",
  "Washroom & Surface Care": "washroom-and-surface-care",
  Housekeeping: "housekeeping",
  "Personal Care": "personal-care",
  "Vehicle Care": "vehicle-care",
};

export function brandTaglineLabel(tagline: string, locale: Locale): string {
  const slug = TAGLINE_SLUGS[tagline];
  return slug ? CATEGORY_LABELS[locale][slug] : tagline;
}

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
