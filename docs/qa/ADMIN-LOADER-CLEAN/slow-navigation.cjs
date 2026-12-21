// Load only with local Next. Hold a real detail/report read after the route
// starts streaming. The browser test separately controls the link-pending wait.
require("../ADMIN-NO-JUMP/slow-local.cjs");
const origin = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin;
const fetchLocal = globalThis.fetch;
globalThis.fetch = async function (input, options) {
  const url = new URL(input.url ?? input);
  if (url.origin === origin && (
    (url.pathname === "/rest/v1/orders" && (url.searchParams.has("id") || url.searchParams.has("customer_id"))) ||
    url.pathname === "/rest/v1/order_items"
  )) {
    await new Promise(resolve => setTimeout(resolve, 1600));
  }
  return fetchLocal(input, options);
};
