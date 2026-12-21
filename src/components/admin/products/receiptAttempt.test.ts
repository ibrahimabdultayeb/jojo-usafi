import { expect, it } from "vitest";
import { receiptAttempt } from "./receiptAttempt";

it("keeps the form key through repeated lost replies, then rotates it on reset", () => {
  const first = receiptAttempt(null, "open");
  expect(first.key).toMatch(/^[0-9a-f-]{36}$/);
  const lost = receiptAttempt(first, "uncertain");
  const retry = receiptAttempt(lost, "open");
  expect(retry).toEqual({ key: first.key, uncertain: true });
  expect(receiptAttempt(retry, "uncertain").key).toBe(first.key);

  const reset = receiptAttempt(retry, "reset");
  expect(reset.uncertain).toBe(false);
  expect(reset.key).not.toBe(first.key);
  expect(receiptAttempt(reset, "open").key).toBe(reset.key);
});
