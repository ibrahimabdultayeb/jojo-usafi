import { expect, it, vi } from "vitest";
import { allRows } from "./pagination";

it.each([1000, 137, 1])("reads beyond 1000 with a server cap of %s", async cap => {
  const rows = Array.from({ length: 1203 }, (_, id) => ({ id }));
  const read = vi.fn(async (from: number, to: number) => ({
    data: rows.slice(from, Math.min(to + 1, from + cap)), error: null, count: rows.length,
  }));
  expect((await allRows(read)).data).toEqual(rows);
  expect(read.mock.calls.at(-1)![0]).toBeLessThan(rows.length);
});
it("does not expose a partial total after a later page error", async () => {
  const result = await allRows(async from => from === 0
    ? { data: [1, 2], error: null, count: 4 }
    : { data: null, error: { message: "offline" }, count: null });
  expect(result).toEqual({ data: null, error: { message: "offline" } });
});
it("refuses changing counts and unexpectedly missing rows", async () => {
  for (const next of [{ data: [3], count: 5 }, { data: [], count: 4 }]) {
    const result = await allRows(async from => ({ ...(from === 0 ? { data: [1, 2], count: 4 } : next), error: null }));
    expect(result.data).toBeNull(); expect(result.error).not.toBeNull();
  }
});
it("supports intentionally limited previews without claiming a full total", async () => {
  const read = vi.fn(async (from: number, to: number) => ({ data: [1,2,3,4].slice(from,to+1), count: 4, error: null }));
  expect((await allRows(read, 2)).data).toEqual([1,2]);
  expect(read).toHaveBeenCalledTimes(1);
});
it("keeps reading short pages when a transport omits the total", async () => {
  const result = await allRows(async from => ({ data: from < 3 ? [from] : [], error: null }));
  expect(result.data).toEqual([0,1,2]);
});
