import type { AttemptStorage, CheckoutAttempt } from "./attempt-client";

// Only an explicit Place Order writes this tab-local display snapshot. It is
// separate from the request: no displayed price is ever submitted to the server.
export const SUBMITTED_KEY = "jojo.checkout-submitted.v1";

export function rememberSubmission(storage: AttemptStorage, key: string, totalTzs: number) {
  storage.setItem(SUBMITTED_KEY, JSON.stringify({ key, totalTzs }));
}

export function submittedTotal(storage: AttemptStorage, attempt: CheckoutAttempt) {
  if (attempt.status !== "unresolved") return null;
  try {
    const raw = storage.getItem(SUBMITTED_KEY);
    const data = raw && JSON.parse(raw);
    return data?.key === attempt.key && Number.isSafeInteger(data.totalTzs) && data.totalTzs >= 0
      ? data.totalTzs as number : null;
  } catch {
    return null;
  }
}

// An online event must never mint a key, revive a rejected request, or
// dispatch a different order left in storage by a later navigation.
export function canRecover(
  storage: AttemptStorage,
  displayed: CheckoutAttempt | null,
  stored: CheckoutAttempt | null,
  automatic: boolean,
) {
  if (!displayed || !stored || displayed.status !== stored.status || displayed.key !== stored.key ||
    JSON.stringify(displayed.intent) !== JSON.stringify(stored.intent)) return false;
  if (stored.status === "conflict") return !automatic;
  return stored.status === "unresolved" && (!automatic || submittedTotal(storage, stored) !== null);
}
