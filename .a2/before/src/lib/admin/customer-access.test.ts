import { expect, it, vi } from "vitest";
import { getServerSupabase } from "@/lib/supabase/server";
import { authorize } from "./authorize";
import { getAdminCustomer, getAdminCustomers } from "./orders";

vi.mock("server-only", () => ({}));
vi.mock("./authorize", () => ({ authorize: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));

it.each(["order_staff", "manager", "owner"])("limits customer aggregates on both reads for %s", async role => {
  vi.mocked(authorize).mockResolvedValue({ ok: true, staff: { role } } as never);
  const projections: string[] = [];
  const records = [
    { customer_id: "c", state: "completed", total_tzs: 42000, delivery_zone_name: "Upanga" },
    { customer_id: "c", state: "cancelled", total_tzs: 18000 },
  ];
  vi.mocked(getServerSupabase).mockResolvedValue({ from(table: string) {
    let columns = "";
    let filter: string[] = [];
    const q = {
      select(value: string) { columns = value; return q; },
      order: () => q,
      eq(...args: string[]) { filter = args; return q; },
      async range() {
        if (table === "customers") {
          return { data: [{ id: "c", full_name: "Fixture", phone_e164: "+255700000000" }], count: 1 };
        }
        if (columns.includes("order_items")) expect(filter).toEqual(["customer_id", "c"]);
        else projections.push(columns);
        // Even a response containing extra columns must not introduce a staff total.
        return { data: records, count: records.length };
      },
    };
    return q;
  } } as never);

  const list = await getAdminCustomers();
  const detail = await getAdminCustomer("c");
  expect(authorize).toHaveBeenCalledWith("customers.view");
  for (const customer of [list[0], detail?.customer]) {
    expect(customer).toMatchObject({ orders: 2, phone: "+255700000000" });
    if (role === "order_staff") expect(customer).not.toHaveProperty("spendTzs");
    else expect(customer?.spendTzs).toBe(42000);
  }
  const expected = role === "order_staff" ? "customer_id" : "customer_id, total_tzs, state";
  expect(projections).toEqual([expected, expected]);
  expect(detail?.orders[0]).toMatchObject({ totals: { total: 42000 }, delivery: { zone: "Upanga" } });
});

it("stops before reading customers if the session is denied", async () => {
  vi.mocked(getServerSupabase).mockClear();
  vi.mocked(authorize).mockResolvedValue({ ok: false, reason: "not_staff", message: "Denied" });
  await expect(getAdminCustomer("c")).rejects.toThrow("Denied");
  expect(getServerSupabase).not.toHaveBeenCalled();
});
