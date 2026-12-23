import "server-only";
import { cookies, headers } from "next/headers";
import { readShopQuery, shopParams, type ShopParams } from "@/lib/catalogue/shop-address";
import { shopPreferences } from "./preferences";

/** Dynamic server component boundary. Only the public shelf read is cached. */
export async function shopRequest(params: ShopParams) {
  const [request, jar] = await Promise.all([headers(), cookies()]);
  const search = shopParams(params);
  const preferences = shopPreferences(
    request.get("sec-ch-viewport-width"), key => jar.get(key)?.value, search.get("per"),
  );
  return { preferences, query: readShopQuery(search, preferences.perPage) };
}
