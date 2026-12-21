import { z } from "zod";
import { pageRange, type PageRequest, type PageResult } from "@/components/admin/toolbar/model";

export const count = z.int().nonnegative();
export const listHeaders = { "Cache-Control": "private, no-store" };

/**
 * Accept only what was asked for: one List page, or the first page of every Board
 * column, or one page of one column. Anything else is a partial or mixed response.
 */
export function parsePaged<Row>(raw: unknown, request: PageRequest, row: z.ZodType<Row>, lanes: readonly string[]): PageResult<Row> {
  const rows = z.array(row);
  const result = z.object({ total: count, page: z.int().positive(), rows,
    columns: z.record(z.string(), z.object({ total: count, rows })) }).parse(raw);
  const { view, per, page, column } = request;
  const board = view === "board";
  const expected = board ? column ? [column] : lanes : [];
  const limit = column ? result.columns[column]?.total ?? -1 : result.total;
  const bounds = pageRange(Math.max(0, limit), board && !column ? 1 : page, per);
  if (limit < 0 || result.page !== bounds.page
      || result.rows.length !== (board ? 0 : Math.min(per, limit - (bounds.page - 1) * per))
      || Object.keys(result.columns).length !== expected.length) throw Error("Incomplete page");
  let sum = 0;
  for (const id of expected) {
    const group = result.columns[id];
    if (!group || group.rows.length !== Math.min(per, group.total - (bounds.page - 1) * per)) throw Error("Incomplete column");
    sum += group.total;
  }
  if (board && !column && sum !== result.total) throw Error("Inconsistent totals");
  return result;
}
