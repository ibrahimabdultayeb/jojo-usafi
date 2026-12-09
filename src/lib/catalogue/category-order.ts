/** Shared public navigation order. All-products stays outside this list, first. */
export const DEFAULT_CATEGORY_ORDER = [
  "laundry-care", "kitchen", "washroom-and-surface-care",
  "housekeeping", "personal-care", "vehicle-care",
] as const;

/** Owner choices first, omitted categories in default order, unknowns stable last. */
export function orderCategories<T>(
  items: readonly T[],
  key: (item: T) => string,
  ownerOrder?: readonly string[] | null,
): T[] {
  const positions = new Map<string, number>();
  for (const slug of [...(ownerOrder ?? []), ...DEFAULT_CATEGORY_ORDER]) {
    if (!positions.has(slug)) positions.set(slug, positions.size);
  }
  const rank = (item: T) => positions.get(key(item)) ?? positions.size;
  return [...items].sort((a, b) => rank(a) - rank(b));
}
