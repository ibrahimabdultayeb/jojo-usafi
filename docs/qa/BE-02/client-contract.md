# BE-02 — Frontend checkout attempt contract

Status: backend source ready for review; migrations unapplied; browser persistence and authenticated verification PENDING. Frontend owns the client implementation. Do not deploy the new server action without its keyed client.

## What the client persists

Before the first placement submission, mint one `crypto.randomUUID()`. Persist it **before** sending the request, with a versioned snapshot of the submitted customer intent. A suitable scope is per-tab `sessionStorage`: it survives refresh without silently joining unrelated tabs' orders. Use one record for one in-flight attempt, for example `jojo.checkout-attempt.v1`. Store the cart SKUs/quantities, delivery/contact fields, payment preference and original locale beside the key so refresh can resend the original intent.

Do not store prices as the attempt's identity, and do not send a client-generated fingerprint. Do not mint keys inside render, an ordinary rerendering effect, the server action or every retry click. If the browser cannot persist the attempt, keep submission disabled and explain recovery is unavailable; silently submitting an unpersisted attempt defeats the guarantee.

Before the first submission, editing a draft does not create an order. Once submitted, retain the exact submitted snapshot separately from any newly edited draft until the outcome is known. While the attempt is unresolved, the recovery button submits the saved intent and key. It must not read a changed cart/form and call that a retry.

## When to reuse or clear

| Outcome | Client action |
| --- | --- |
| Pending, timeout, fetch rejection, refresh after submission, CHECKOUT_UNCERTAIN | Keep key and submitted payload; retry them unchanged |
| VALIDATION_ERROR or CHECKOUT_REJECTED | Keep key; correct input and retry. These responses mean this request did not place an order. Do not automatically mint a new key |
| ATTEMPT_CONFLICT | Do not retry changed details under this key or auto-create another order. Offer recovery of the saved original intent, or an explicit intentional new order |
| ATTEMPT_KEY_INVALID | Preserve any existing persisted attempt. Restore a valid stored key if present; do not erase an unresolved attempt just because a request omitted its key |
| Success (placed non-null, code null), including replayed=true | Render/persist the returned confirmation first; clear the completed active attempt and cart as the existing success flow does |
| Explicit new order chosen by the user | End the old active attempt, mint/persist a fresh key before submitting the new order. An unresolved old attempt may already have committed; do not disguise this as an automatic retry |

A retry must always reuse the key even if the first HTTP response never arrived. No timeout/age-based key expiry is implemented. Never silently rotate a key because stock, prices, delivery availability, locale selection or cart state changed after submission. Changing locale is a changed intent; recovery uses the original submitted locale.

## Exact server action request

Existing entry point stays `placeOrderAction(previous: CheckoutState, formData: FormData): Promise<CheckoutState>`. Previous state is not trusted for key ownership. Send these FormData fields:

| Field | Value |
| --- | --- |
| attemptKey | Required UUID string; server normalizes hexadecimal letters to lowercase |
| cart | JSON array of { sku: string, quantity: integer }; 1–100 entries, quantities 1–999 |
| fullName | Trimmed delivery name, 2–120 characters |
| phone | Valid Tanzanian mobile number; server normalizes to E.164 |
| email | Optional valid email or empty string, max 160 |
| zoneSlug | Required nonempty delivery-zone slug |
| address | Trimmed delivery address, 4–400 |
| landmark | Optional trimmed text, max 200 |
| instructions | Optional trimmed text, max 400 |
| note | Optional trimmed text, max 400 |
| paymentPreference | cash_on_delivery or digital_on_delivery |
| locale | en or sw; defaults to en if omitted |

Canonicalization uppercases/trims SKU, combines duplicate SKU quantities (combined maximum 999), sorts by ASCII SKU, normalizes phone, trims text and treats absent optional text as empty. SKU identity is not changed in the catalogue. Different substantive customer intent under an already committed key returns conflict. Prices, fees, stock, display names, phone display formatting and a caller-supplied fingerprint are not fingerprint inputs.

## Exact response

The authoritative TypeScript definitions are in `src/lib/commerce/state.ts`.

```ts
type CheckoutState = {
  error: string | null;
  code: "VALIDATION_ERROR" | "ATTEMPT_KEY_INVALID" | "ATTEMPT_CONFLICT"
      | "CHECKOUT_REJECTED" | "CHECKOUT_UNCERTAIN" | null;
  attemptKey: string | null;
  replayed: boolean;
  problems: { kind: string; message: string }[];
  placed: {
    orderNumber: string;
    totalTzs: number;
    subtotalTzs: number;
    deliveryFeeTzs: number;
    zoneName: string;
    address: string;
    paymentPreference: string;
    items: { sku: string; name: string; packSize: string | null;
             quantity: number; lineTotal: number }[];
  } | null;
};
```

Success: `error: null, code: null, attemptKey: normalizedKey, replayed: false, problems: [], placed: savedSummary`.

Replay success has the **identical savedSummary**, with `replayed: true`. It is a success, not a second order. Render the returned item names, prices, address and zone; do not rebuild them from today's quote. The saved confirmation is the original placement snapshot, not a live order-status response; order tracking remains separate.

Conflict: `code: "ATTEMPT_CONFLICT", error: userSafeMessage, attemptKey: normalizedKey, replayed: false, problems: [], placed: null`. The underlying SQLSTATE is JC001. No original order contents are returned on conflict.

Uncertain: same error shape with `code: "CHECKOUT_UNCERTAIN"`. This covers transport failure, unknown database/gateway errors and malformed/missing success responses. It does **not** assert the transaction rolled back.

Other rejected responses have placed=null and replayed=false. Missing/invalid key has attemptKey=null. Valid keys are echoed on subsequent validation/rejection responses. All money remains integer TZS. Error codes are stable for localized EN/SW rendering; backend fallback messages remain English like the existing checkout errors. No dictionary files changed.

## Exact Frontend integration points

The current form actually lives in `src/views/CheckoutView.tsx` (not src/app). Add the hidden attemptKey field beside cart/locale near lines 157–158, persist/restore intent before dispatching its action, and use the response above. Coordinate that path with Lead; Backend did not edit it.

The existing `canOrder` condition near line 124 requires a fresh successful quote; the submit handler near line 153 and button near line 341 enforce it. Keep quote checks for a new order, but add a separate recovery route/button for a previously submitted attempt that sends the saved payload even when a fresh quote fails or stock is now zero. Otherwise the browser can still prevent replay despite the backend fix. The server action itself no longer pre-quotes placement.

Do not create a new order or clear the persisted attempt on a conflict automatically. Keep loading/error/retry/confirmation states and keyboard announcements appropriate. Frontend acceptance must include refresh, network loss after commit, two clicks, same-key changed form, success replay with zero available stock, and EN/SW handling. No browser checks have run here.

## Migration and deployment order

1. Apply **20261209121000_checkout_attempts.sql** in the authorized development workflow. It moves the existing placement body to jojo_private, keeps a service-only compatibility wrapper named jojo_place_order, creates the private attempt store, and exposes exactly one service-only `jojo_place_order_attempt(uuid,jsonb)` signature.
2. Deploy the keyed frontend and server together. The server's `placeOrder(lines,input,attemptKey)` never falls back to the legacy RPC, including on network/schema failure.
3. Migrate ALL other service callers; drain old app deployments and in-flight requests. Known remaining legacy users: tests/db/07-commerce, 08-order-lifecycle, 09-admin-operations, 10-sheet-sync, 13-operations, 17-lifecycle-bypass; scripts/seed-dev-orders.mjs and scripts/verify-deployed-commerce.mjs. These are outside BE-02 ownership. Lead assigns them before cutover. Regenerate database types in the later authorized workflow and retire the local forward-type overlay.
4. Only then promote **supabase/deferred/checkout_attempt_cutover.sql** into supabase/migrations with a NEW timestamp later than every applied migration and every currently queued migration, then apply it through the authorized workflow. See supabase/deferred/README.md; no tool applies the deferred file. It drops the legacy public function without CASCADE. The private body stays inaccessible directly to anon/authenticated/service_role and is used only by the keyed definer function. Refresh the PostgREST schema cache through the normal migration workflow before runtime tests.
5. Run the new DB suite only after QA-01 under the project lease. Scenario 10 is explicitly skipped with a BLOCKED reason until cutover promotion/application and schema-cache refresh; enable its preserved assertions in the promotion change. A skip is not a pass. Existing legacy DB tests must be migrated before running the entire suite.

Only the expansion remains in automatic migration discovery. The old cutover timestamp is retired; never reuse it for promotion. No production deployment is included in BE-02.
