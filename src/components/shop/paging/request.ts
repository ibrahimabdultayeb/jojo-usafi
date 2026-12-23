import "server-only";
import { cookies, headers } from "next/headers";
import { pageKeepingFirst, readShopQuery, shopParams, type ShopParams } from "@/lib/catalogue/shop-address";
import { shopPreferences } from "./preferences";

/** Dynamic server component boundary. Only the public shelf read is cached. */
export async function shopRequest(params: ShopParams) {
  const [request, jar] = await Promise.all([headers(), cookies()]);
  const search = shopParams(params);
  const preferences = shopPreferences(
    request.get("sec-ch-viewport-width"), key => jar.get(key)?.value, search.get("per"),
  );
  const query = readShopQuery(search, preferences.perPage);
  // A shared five-column link can open on a smaller screen and vice versa.
  query.page = pageKeepingFirst(query, preferences.perPage);
  query.perPage = preferences.perPage;
  return { preferences, query };
}
