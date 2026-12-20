import type { CheckoutErrorCode } from "./state";

/** Only these two outcomes confirm that the request did not place an order. */
export function checkoutAttemptFeedback(code: CheckoutErrorCode | null, copy: {
  basketProblem: string;
  attempt: { needsCheckingTitle: string };
}) {
  const rejected = code === "VALIDATION_ERROR" || code === "CHECKOUT_REJECTED";
  return {
    title: rejected ? copy.basketProblem : copy.attempt.needsCheckingTitle,
    role: rejected ? "alert" as const : "status" as const,
    rejected,
  };
}
