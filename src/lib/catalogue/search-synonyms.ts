const synonyms = new Map<string, string[]>([
  ["sabuni ya maji", ["liquid detergent", "liquid soap", "washing liquid"]],
  ["dawa ya choo", ["toilet cleaner"]],
  ["kulainisha nguo", ["fabric softener"]],
  ["sabuni", ["detergent", "soap", "washing liquid", "dishwashing liquid"]],
  ["vyombo", ["dishwashing"]],
  ["nguo", ["laundry", "fabric"]],
  ["mikono", ["handwash", "hand wash"]],
  ["mwili", ["shower gel", "body"]],
  ["kuoga", ["shower gel", "body"]],
  ["gari", ["car wash"]],
  ["sakafu", ["floor"]],
  ["vigae", ["tile"]],
  ["madoa", ["stain"]],
  ["poda", ["powder"]],
]);

export function normalizeSearch(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

const longest = Math.max(...Array.from(synonyms.keys(), key => key.split(" ").length));

// Keep each phrase's literal words as an option. A translation replaces only
// that phrase, so e.g. "dawa ya choo 750" still requires the pack size.
export function searchGroups(query: string) {
  const words = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const groups: string[][][] = [];
  for (let i = 0; i < words.length;) {
    let size = Math.min(longest, words.length - i);
    while (size > 1 && !synonyms.has(words.slice(i, i + size).join(" "))) size--;
    const literal = words.slice(i, i + size);
    const alternatives = synonyms.get(literal.join(" ")) ?? [];
    groups.push([literal, ...alternatives.map(term => term.split(" "))]);
    i += size;
  }
  return groups;
}
