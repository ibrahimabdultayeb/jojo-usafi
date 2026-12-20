import { expect, it, vi } from "vitest";
import { getAdminCustomers } from "./orders";
import { getReports } from "./reports";
import { getServerSupabase } from "@/lib/supabase/server";
vi.mock("./authorize", () => ({ authorize: async () => ({ ok: true, staff: { role: "owner" } }) }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
it("keeps customer and report totals beyond the API cap", async () => {
  const orders = Array.from({length: 1251}, (_, id) => ({ id, customer_id: "last", state: "completed", total_tzs: 2000, payment_method: "cash", paid_at: new Date().toISOString(), placed_at: new Date().toISOString(), payment_status: "paid" }));
  const customers = Array.from({length: 1002}, (_, id) => ({id: id===1001?"last":String(id), full_name:"Fixture", phone_e164:"+255700000000"}));
  const tables: Record<string, unknown[]> = {
    orders, customers,
    order_items: orders.map(() => ({sku:"FIXTURE",product_name:"Fixture",quantity:1,line_total_tzs:2000,orders:{state:"completed"}})),
    product_shelf: [],
  };
  vi.mocked(getServerSupabase).mockResolvedValue({from:(table:string) => {
    const rows = tables[table] ?? [];
    const q = {select:()=>q,order:()=>q,or:()=>q,eq:()=>q,
      range:async(from:number,to:number)=>({data:rows.slice(from,Math.min(to+1,from+137)),count:rows.length,error:null})};
    return q;
  }} as never);
  const people = await getAdminCustomers();
  expect(people).toHaveLength(1002);
  expect(people.at(-1)).toMatchObject({orders:1251,spendTzs:2502000});
  const report = await getReports();
  // Period totals now come from aggregate RPCs. The all-time lists still paginate.
  expect(report.endings.completed).toBe(1251);
  expect(report.topProducts[0]).toMatchObject({quantity:1251,salesTzs:2502000});
});
