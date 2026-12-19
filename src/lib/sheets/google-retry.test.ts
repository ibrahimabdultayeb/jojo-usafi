import { afterEach, expect, it, vi } from "vitest";
import { fetchWithTimeout } from "./google";
vi.mock("server-only", () => ({}));

function fakeGateway() {
  const send = vi.fn();
  vi.stubGlobal("fetch", send);
  vi.useFakeTimers();
  return { send, readGrid: () => fetchWithTimeout("https://example.invalid/grid", {}).then(r => r.json()) };
}
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it("bounds a stalled read and backs off before exactly one retry", async () => {
  const gateway = fakeGateway();
  gateway.send.mockImplementation((_, { signal }) => new Promise((_, reject) =>
    signal.addEventListener("abort", () => reject(signal.reason))));
  const result = expect(gateway.readGrid()).rejects.toThrow(/timed out/);
  await vi.advanceTimersByTimeAsync(12599);
  expect(gateway.send).toHaveBeenCalledTimes(1);
  await vi.runAllTimersAsync();
  await result;
  expect(gateway.send).toHaveBeenCalledTimes(2);
});

it.each([[401, "denied"], [403, "denied"], [404, "not found"]] as const)("classifies %i without retry", async (status, text) => {
  const gateway = fakeGateway();
  gateway.send.mockResolvedValue(new Response("", { status }));
  await expect(gateway.readGrid()).rejects.toThrow(text);
  expect(gateway.send).toHaveBeenCalledTimes(1);
});

it("recovers after a temporary gateway failure", async () => {
  const gateway = fakeGateway();
  gateway.send.mockResolvedValueOnce(new Response("", { status: 503 })).mockResolvedValueOnce(new Response("[[1]]"));
  const result = gateway.readGrid();
  await vi.runAllTimersAsync();
  expect(await result).toEqual([[1]]);
});
it("does not retry an ambiguous write", async () => {
  const gateway = fakeGateway();
  gateway.send.mockRejectedValue(new Error("offline"));
  await expect(fetchWithTimeout("https://example.invalid/write", { method: "POST" })).rejects.toThrow("reached");
  expect(gateway.send).toHaveBeenCalledTimes(1);
});
