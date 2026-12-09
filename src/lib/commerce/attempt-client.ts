import { z } from "zod";
import { emptyCheckoutState, type CheckoutState } from "./state";

export const ATTEMPT_STORAGE_KEY = "jojo.checkout-attempt.v1";
const fields = ["fullName", "phone", "email", "zoneSlug", "address", "landmark", "instructions", "note", "paymentPreference", "locale"] as const;
const intentSchema = z.object({
  cart: z.array(z.object({ sku: z.string(), quantity: z.number().int() }).strict()),
  fullName: z.string(), phone: z.string(), email: z.string(), zoneSlug: z.string(),
  address: z.string(), landmark: z.string(), instructions: z.string(), note: z.string(),
  paymentPreference: z.string(), locale: z.enum(["en", "sw"]),
}).strict();
const attemptSchema = z.object({
  version: z.literal(1), key: z.string().uuid(),
  intent: intentSchema, original: intentSchema,
  status: z.enum(["unresolved", "correctable", "conflict"]),
}).strict();
export type CheckoutIntent = z.infer<typeof intentSchema>;
export type CheckoutAttempt = z.infer<typeof attemptSchema>;
export type AttemptStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function readIntent(data: FormData): CheckoutIntent {
  return intentSchema.parse({
    ...Object.fromEntries(fields.map(field => [field, String(data.get(field) ?? "")])),
    cart: JSON.parse(String(data.get("cart") ?? "[]")),
  });
}

export function loadAttempt(storage: AttemptStorage): CheckoutAttempt | null {
  const raw = storage.getItem(ATTEMPT_STORAGE_KEY);
  // A corrupt record must block new orders, never be silently replaced.
  return raw === null ? null : attemptSchema.parse(JSON.parse(raw));
}

export function probeStorage(storage: AttemptStorage): void {
  const probe = ATTEMPT_STORAGE_KEY + ".probe";
  storage.setItem(probe, "1");
  if (storage.getItem(probe) !== "1") throw new Error("Storage unavailable");
  storage.removeItem(probe);
}

export function saveAttempt(storage: AttemptStorage, attempt: CheckoutAttempt): void {
  const raw = JSON.stringify(attemptSchema.parse(attempt));
  storage.setItem(ATTEMPT_STORAGE_KEY, raw);
  if (storage.getItem(ATTEMPT_STORAGE_KEY) !== raw) throw new Error("Attempt was not persisted");
}

/** Called only by a submit handler; retries never invoke mint. */
export function prepareAttempt(storage: AttemptStorage, draft: CheckoutIntent, mint: () => string): CheckoutAttempt {
  const saved = loadAttempt(storage);
  const attempt = saved ?? { version: 1 as const, key: mint(), intent: draft, original: draft, status: "unresolved" as const };
  saveAttempt(storage, attempt);
  return attempt;
}

export function attemptFormData(attempt: CheckoutAttempt): FormData {
  const data = new FormData();
  data.set("attemptKey", attempt.key);
  data.set("cart", JSON.stringify(attempt.intent.cart));
  for (const field of fields) data.set(field, attempt.intent[field]);
  return data;
}

export function clearAttempt(storage: AttemptStorage, key: string): void {
  if (loadAttempt(storage)?.key === key) storage.removeItem(ATTEMPT_STORAGE_KEY);
}

/** A deadline is uncertainty, not cancellation or proof of rollback. */
export async function dispatchAttempt(
  dispatch: (previous: CheckoutState, data: FormData) => Promise<CheckoutState>,
  attempt: CheckoutAttempt,
  timeoutMs = 20000,
): Promise<CheckoutState> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const uncertain: CheckoutState = { ...emptyCheckoutState, attemptKey: attempt.key, code: "CHECKOUT_UNCERTAIN", error: "Uncertain" };
  try {
    return await Promise.race([
      dispatch(emptyCheckoutState, attemptFormData(attempt)),
      new Promise<CheckoutState>(resolve => { timer = setTimeout(() => resolve(uncertain), timeoutMs); }),
    ]);
  } catch {
    return uncertain;
  } finally {
    clearTimeout(timer);
  }
}
