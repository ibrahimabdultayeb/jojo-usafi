/** Read a complete ordered result, or return an error; never expose partial totals. */
export async function allRows<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null; count?: number | null }>,
  limit = Infinity,
): Promise<{ data: T[] | null; error: { message: string } | null }> {
  if (limit <= 0) return { data: [], error: null };
  const rows: T[] = [];
  let total: number | undefined;
  for (let attempt = 0; attempt < 2000; attempt++) {
    const result = await page(rows.length, rows.length + Math.min(500, limit - rows.length) - 1);
    if (result.error) return { data: null, error: result.error };
    if (!result.data) return { data: null, error: { message: "Could not verify a complete result. Please reload." } };
    if (typeof result.count === "number") {
      if (total !== undefined && total !== result.count) return { data: null, error: { message: "Data changed while loading. Reload for complete totals." } };
      total = result.count;
    }
    if (!result.data.length) {
      if (total !== undefined && rows.length < Math.min(total, limit)) return { data: null, error: { message: "Partial data received. Please reload." } };
      return { data: rows, error: null };
    }
    rows.push(...result.data);
    if (rows.length >= limit || (total !== undefined && rows.length >= total)) return { data: rows.slice(0, limit), error: null };
    // Advance by ACTUAL rows received: a server may cap below the requested 500.
    // Without an exact count, continue even after a short page until an empty page.
  }
  return { data: null, error: { message: "Too much data to load safely. Ask the Owner for an aggregated report." } };
}
