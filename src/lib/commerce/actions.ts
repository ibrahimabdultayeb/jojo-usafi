"use server";

import { checkoutLinesSchema, checkoutSchema, placeOrder, quoteCart, type CartLine, type Quote } from "./checkout";
import { getServiceRoleSupabase } from "@/lib/supabase/admin";
import { getPublicSupabase } from "@/lib/supabase/public";
import type { CheckoutState, TrackState, TrackedOrder } from "./state";
import { emptyCheckoutState } from "./state";
import { fieldIssues, phoneIssue } from "./checkout-fields";
import { attemptKeySchema } from "./attempt";
import { getDictionary } from "@/lib/i18n";
import { parseTanzanianPhone } from "@/lib/domain/phone";

/**
 * The only doors between a browser and the shop's money.
 *
 * A server action is the right shape for this: the cart lives in the browser
 * (it is the shopper's, and localStorage is the honest place for it), but every
 * decision about what that cart COSTS has to be made on this side. So the
 * browser posts SKUs and quantities and gets back figures it had no hand in.
 */


/** Read the cart the browser posted. Shape only - never its opinion of price. */
function readLines(formData: FormData) {
  try {
    const raw = JSON.parse(String(formData.get("cart") ?? "[]")) as unknown;
    if (Array.isArray(raw) && raw.length === 0) return { status: "empty" } as const;

    const parsed = checkoutLinesSchema.safeParse(raw);
    if (parsed.success) return { status: "valid", lines: parsed.data } as const;
  } catch {
    return { status: "invalid" } as const;
  }
  return { status: "invalid" } as const;
}

/** What the basket costs, for the summary beside the form. */
export async function quoteAction(lines: CartLine[], zoneSlug: string | null): Promise<Quote> {
  return quoteCart(lines, zoneSlug);
}

// Neither RPC includes the brand or variant. Read only the saved labels for
// the unique order number returned by a successful placement or verified
// phone + order lookup. Never accept a browser-supplied number or use today's
// catalogue as a substitute for the order snapshot.
async function withItemLabels<T extends { sku: string }>(order: { order_number: string; items: T[] }) {
  try {
    const { data, error } = await getServiceRoleSupabase()
      .from("orders")
      .select("order_items(sku, brand_name, variant_label)")
      .eq("order_number", order.order_number)
      .abortSignal(AbortSignal.timeout(2500))
      .single();
    if (error) throw error;
    const labels = new Map(data.order_items.map(line => [line.sku, line]));
    return order.items.map(item => {
      const line = labels.get(item.sku);
      return { ...item, brandName: line?.brand_name, variant: line?.variant_label };
    });
  } catch {
    // A label read must never turn an already committed order into a retry.
    console.warn("Could not read the saved order item labels.");
    return order.items;
  }
}

export async function placeOrderAction(
  _previous: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const key = attemptKeySchema.safeParse(formData.get("attemptKey"));
  if (!key.success) {
    return { ...emptyCheckoutState, code: "ATTEMPT_KEY_INVALID",
      error: "A valid checkout attempt is required. Please reload checkout." };
  }
  const initial = { ...emptyCheckoutState, attemptKey: key.data, code: "VALIDATION_ERROR" as const };
  const cart = readLines(formData);
  if (cart.status === "empty") {
    return { ...initial, error: "Your basket is empty." };
  }
  if (cart.status === "invalid") {
    return { ...initial, error: "Review the items and quantities in your basket before trying again." };
  }
  const { lines } = cart;

  const parsed = checkoutSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    email: formData.get("email") ?? "",
    zoneSlug: formData.get("zoneSlug"),
    address: formData.get("address"),
    landmark: formData.get("landmark") ?? "",
    instructions: formData.get("instructions") ?? "",
    note: formData.get("note") ?? "",
    paymentPreference: formData.get("paymentPreference"),
    locale: formData.get("locale") ?? "en",
  });

  if (!parsed.success) {
    return {
      ...initial,
      fieldErrors: fieldIssues(parsed.error.issues),
      error: parsed.error.issues[0]?.message ?? "Please check the form and try again.",
    };
  }

  const phone = parseTanzanianPhone(parsed.data.phone);
  if (!phone.ok) return { ...initial, error: phone.reason, fieldErrors: { phone: phoneIssue(phone.reason) } };

  // The placement transaction checks a new basket under lock. Do not re-quote
  // here: current availability must never prevent recovery of a committed order.
  const result = await placeOrder(lines, parsed.data, key.data);
  if (!result.ok) {
    return { ...emptyCheckoutState, attemptKey: key.data, code: result.code, error: result.message };
  }

  return {
    error: null,
    code: null,
    attemptKey: key.data,
    replayed: result.order.replayed,
    problems: [],
    placed: {
      orderId: result.order.order_id,
      orderNumber: result.order.order_number,
      totalTzs: result.order.total_tzs,
      subtotalTzs: result.order.subtotal_tzs,
      deliveryFeeTzs: result.order.delivery_fee_tzs,
      zoneName: result.order.zone_name,
      address: result.order.address,
      paymentPreference: result.order.payment_preference,
      items: await withItemLabels(result.order),
    },
  };
}

/* ------------------------------------------------------------ track order */


/**
 * Both the order number AND the phone that placed it are required, and a
 * mismatch is indistinguishable from a wrong number - otherwise knowing that
 * JU-000128 exists would be enough to read it, and every order could be read
 * by counting upward.
 *
 * NOT YET HARDENED: there is no rate limit here. Guessing a six-digit number
 * and a nine-digit phone together is not a realistic attack, but a determined
 * script should still be slowed down. That belongs with the deployment that
 * gives us a shared store to count attempts in - recorded in
 * docs/TESTING_REQUIREMENTS.md.
 */
export async function trackOrderAction(
  _previous: TrackState,
  formData: FormData,
): Promise<TrackState> {
  const t = getDictionary(formData.get("locale") === "sw" ? "sw" : "en");
  const orderNumber = String(formData.get("orderNumber") ?? "").trim().toUpperCase();
  const rawPhone = String(formData.get("phone") ?? "").trim();

  if (!orderNumber || !rawPhone) {
    return { error: t.track.subtitle, order: null };
  }

  const phone = parseTanzanianPhone(rawPhone);
  if (!phone.ok) {
    return { error: t.track.invalidPhone, order: null };
  }

  try {
    const { data, error } = await getPublicSupabase().rpc("jojo_track_order", {
      p_order_number: orderNumber,
      p_phone_e164: phone.value.e164,
    });
    if (error) return { error: t.track.unavailable, order: null };
    // Deliberately identical for an unknown order and a mismatched phone.
    if (!data) return { error: t.track.notFound, order: null };
    const order = data as unknown as TrackedOrder;
    return { error: null, order: { ...order, items: await withItemLabels(order) } };
  } catch {
    return { error: t.track.unavailable, order: null };
  }
}
