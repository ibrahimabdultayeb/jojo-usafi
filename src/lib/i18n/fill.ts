/**
 * Fills `{name}` placeholders in a dictionary string.
 *
 *   fill(t.hero.body, { area: site.serviceArea })
 *
 * A placeholder with no matching value is left alone rather than blanked, so a
 * mistake shows up loudly in QA instead of silently deleting copy.
 */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
