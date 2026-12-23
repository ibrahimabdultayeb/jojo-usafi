export function pageRange(total: number, requested: number, per: number) {
  const pages = Math.max(1, Math.ceil(total / per));
  const page = Math.max(1, Math.min(pages, requested));
  return { total, pages, page, from: total ? (page - 1) * per + 1 : 0, to: Math.min(total, page * per) };
}

// Fixed slot count keeps Previous and Next still at both ends.
export function pageLinks(page: number, pages: number, compact = false) {
  const limit = compact ? 5 : 7;
  if (pages <= limit) return Array.from({ length: pages }, (_, i) => i + 1);
  const center = Math.max((limit + 1) / 2, Math.min(pages - (limit - 1) / 2, page));
  return Array.from({ length: limit }, (_, i) => {
    if (!i) return 1;
    if (i === limit - 1) return pages;
    const n = center + i - (limit - 1) / 2;
    if ((i === 1 && n > 2) || (i === limit - 2 && n < pages - 1)) return null;
    return n;
  });
}
