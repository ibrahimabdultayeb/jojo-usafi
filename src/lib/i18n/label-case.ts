/**
 * Storefront label casing (SF-LABELS): capitalise the first letter of EVERY word.
 * Same rule as `src/lib/admin/page-title.ts`, plus "(" as a word start, and two
 * proper-noun exceptions. Acronyms, units, identifiers and brand casing already
 * in a string (5L, TSh, EcoPlus, M-Pesa, WhatsApp) are kept: only a lowercase
 * letter at the start of a word is changed.
 * Not for sentences, descriptions, hints, placeholders, errors or product data.
 */
export function labelCase(value: string): string {
  return value
    .replace(/(^|[\s/(-])(\p{Ll})/gu, (_, boundary: string, letter: string) => boundary + letter.toUpperCase())
    .replace(/Dar Es Salaam/g, "Dar es Salaam");
}
