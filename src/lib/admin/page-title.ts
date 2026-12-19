/** Preserve acronyms, identifiers and punctuation inside words in both locales. */
export function adminTitle(value: string) {
  return value.replace(/(^|[\s/-])(\p{Ll})/gu, (_, boundary, letter) => boundary + letter.toUpperCase());
}
