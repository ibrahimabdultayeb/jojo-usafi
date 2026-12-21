import vocabulary from "./generated/search-words.json";

/**
 * Search labels for analytics (slice S0d, docs/analytics/DEFINITIONS.md).
 *
 * Free-form search can contain contact details or even a person's name. A
 * search keeps its words only if EVERY word is a known shop word:
 *   - a word on the reviewed list, search-words.txt (English and Kiswahili),
 *   - a word from the product catalogue, added at build by
 *     scripts/build-search-words.mjs (brands, categories, product names, scents, packs),
 *   - or a pack size (below).
 * Anything else returns null: the search is still counted, as unlabelled, and
 * what was typed is never stored.
 *
 * Numbers never come from a list. A pack size is a number of 1 to 4 digits,
 * not starting with 0, written with a unit ("5lt", "750ml") or next to one
 * ("750 ml", "lita 5"). At most two per search and at most 8 digits in all,
 * so no Tanzanian phone number (9 digits even without its leading 0) can pass
 * as sizes. Decimals ("1.5l") stay unlabelled: the database accepts only
 * letters, digits and spaces, and the catalogue writes 1500ML.
 */

const NEVER = new Set<string>(vocabulary.never);
const WORDS = new Set<string>([...vocabulary.reviewed, ...vocabulary.catalogue].filter(word => !NEVER.has(word)));

const UNITS = new Set([
  "ml", "mls", "l", "lt", "lts", "ltr", "ltrs", "litre", "litres", "liter", "liters", "lita",
  "kg", "kgs", "kilo", "kilos", "g", "gm", "gms", "gr", "gram", "grams", "gramu",
]);
const NUMBER = /^[1-9]\d{0,3}$/;
const SIZE = /^([1-9]\d{0,3})([a-z]+)$/;
const MAX_SIZES = 2;
const MAX_DIGITS = 8;
const MAX_LENGTH = 100;

/** Must match scripts/lib/search-words.mjs normaliseWords: the lists are written this way. */
export function normaliseSearchText(value: string): string {
  return value
    .normalize("NFKD").replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['‘’ʼ`]/g, "")
    .replace(/&/g, " and ")
    .replace(/[-_‐-―]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** A listed word, or a plain English plural of one ("mops", "brushes"). */
function isShopWord(token: string): boolean {
  if (NEVER.has(token)) return false;
  if (WORDS.has(token)) return true;
  if (token.length > 4 && token.endsWith("es") && WORDS.has(token.slice(0, -2))) return true;
  return token.length > 3 && token.endsWith("s") && WORDS.has(token.slice(0, -1));
}

function isSize(token: string): boolean {
  const match = SIZE.exec(token);
  return !!match && UNITS.has(match[2]);
}

export function searchLabel(value: string): string | null {
  const clean = normaliseSearchText(value);
  // Mirrors the database check on web_events.search_query: letters, digits and spaces only.
  if (!clean || !/^[a-z0-9 ]+$/.test(clean)) return null;
  const tokens = clean.split(" ");
  let sizes = 0;
  let digits = 0;
  const known = tokens.every((token, index) => {
    if (UNITS.has(token) || isShopWord(token)) return true;
    const isNumber = NUMBER.test(token);
    const beside = isNumber && (UNITS.has(tokens[index - 1] ?? "") || UNITS.has(tokens[index + 1] ?? ""));
    if (!beside && !isSize(token)) return false;
    sizes += 1;
    digits += token.replace(/\D/g, "").length;
    return true;
  });
  if (!known || sizes > MAX_SIZES || digits > MAX_DIGITS) return null;
  return cut(tokens) || null;
}

/** Up to 100 characters, ending on a whole word. */
function cut(tokens: string[]): string {
  let label = "";
  for (const token of tokens) {
    const next = label ? `${label} ${token}` : token;
    if (next.length > MAX_LENGTH) break;
    label = next;
  }
  return label;
}
