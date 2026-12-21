import { beforeEach, expect, it, vi } from "vitest";
import { getDictionary } from "@/lib/i18n";
import { catalogueRecords } from "./catalogue-page";

const { authorize, rpc } = vi.hoisted(() => ({ authorize: vi.fn(), rpc: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("./authorize", () => ({ authorize }));
vi.mock("./locale", () => ({ adminCopy: async () => getDictionary("en") }));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: async () => ({ rpc }) }));
vi.mock("@/lib/supabase/public", () => ({ publicStorageUrl: () => "local.webp" }));

const empty = {
  total: 0, context: 0, page: 1, size: 0, records: [], brands: [], categories: [], statuses: {},
  counts: { active: 0, hidden: 0, archived: 0 },
};
const request = (query = "") => new Request("http://localhost/records?" + query);
beforeEach(() => {
  vi.resetAllMocks();
  authorize.mockResolvedValue({ ok: true, staff: { role: "owner" } });
  rpc.mockResolvedValue({ data: empty });
});

for (const kind of ["products", "inventory"] as const) {
  it(kind + " refuses before querying and forbids caching", async () => {
    for (const reason of ["forbidden", "signed_out"]) {
      authorize.mockResolvedValue({ ok: false, reason });
      const r = await catalogueRecords(request("view=board&filter=no-cost"), kind);
      expect(authorize).toHaveBeenCalledWith("products.view");
      expect(r.status).toBe(reason === "forbidden" ? 403 : 401);
      expect(r.headers.get("cache-control")).toBe("private, no-store");
      expect(await r.text()).toBe("");
    }
    expect(rpc).not.toHaveBeenCalled();
  });

  it(kind + " rejects invalid columns and incomplete data", async () => {
    for (const query of ["column=hidden", "view=board&column=unknown"]) {
      expect((await catalogueRecords(request(query), kind)).status).toBe(400);
    }
    expect(rpc).not.toHaveBeenCalled();
    for (const reply of [{ error: Error("outage") }, { data: null }, { data: { ...empty, total: 1 } },
      { data: { ...empty, total: 1, size: 1, context: 1, counts: kind === "products" ?
        { active: 1, hidden: 0, archived: 0 } : { out: 1, low: 0, healthy: 0 } } }]) {
      rpc.mockResolvedValue(reply);
      expect((await catalogueRecords(request(), kind)).status).toBe(503);
    }
  });
}

it("keeps repeated facets, whitespace matching, dashboard alias and the selected lane", async () => {
  const res = await catalogueRecords(request("brand=A%2CB&brand=C&category=D&filter=missing-cost&filter=hidden&sort=price&view=board&column=active&q=A+B&per=10"), "products");
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ columns: { active: { total: 0, rows: [] } } });
  expect(rpc).toHaveBeenCalledWith("jojo_catalogue_page", expect.objectContaining({
    p_brands: ["A,B", "C"], p_categories: ["D"], p_filters: ["hidden", "no-cost"],
    p_sort: "price", p_q: "ab", p_column: "active", p_per: 10,
  }));
});

it("drops unsupported inventory filters, cost markers and extra response fields", async () => {
  rpc.mockResolvedValue({ data: { ...empty, statuses: { "no-cost": 42 }, unit_cost_tzs: 12345,
    counts: { out: 0, low: 0, healthy: 0 } } });
  const res = await catalogueRecords(request("filter=no-cost&filter=low&sort=price&per=500"), "inventory");
  expect(res.status).toBe(200);
  expect(rpc).toHaveBeenCalledWith("jojo_catalogue_page", expect.objectContaining({
    p_filters: ["low"], p_sort: "name", p_per: 25,
  }));
  expect(await res.text()).not.toMatch(/cost|12345/i);
});
